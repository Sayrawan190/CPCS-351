"""Verify the real API, scientific export adapters, and generated contract."""

import asyncio
from contextlib import asynccontextmanager, contextmanager
import json

import httpx
import pandas as pd
import pytest

from backend.main import app, create_app
from backend.services import METRIC_DIR
from frontend.scripts.model_parity import parity_cases
from src.predict import MODEL_PATH, Predictor, ROOT


EXAMPLE = dict(product_type="L", air_temperature=300.0, process_temperature=310.0,
               rotational_speed=1500, torque=40.0, tool_wear=120)
PREFIX = "/api/v1/"


@contextmanager
def api_client(application):
    # HTTPX ASGITransport uses the existing HTTPX dependency. Enter lifespan explicitly.
    @asynccontextmanager
    async def running():
        async with application.router.lifespan_context(application):
            transport = httpx.ASGITransport(app=application, raise_app_exceptions=False)
            async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
                yield client

    with asyncio.Runner() as runner:
        context = running()
        client = runner.run(context.__aenter__())
        try:
            yield lambda method, path, **options: runner.run(client.request(method, PREFIX + path, **options))
        finally:
            runner.run(context.__aexit__(None, None, None))


@pytest.fixture(scope="module")
def client():
    with api_client(app) as call:
        yield call


def test_health_and_metadata_use_loaded_model(client):
    assert client("GET", "health").json() == {"status": "ok", "model_available": True}
    response = client("GET", "model/info")
    assert response.status_code == 200
    info = response.json()
    assert info["model"] == "random_forest" and info["decision_threshold"] == .22
    assert info["parameters"]["n_estimators"] == 200
    assert info["parameters"]["max_depth"] == 10
    assert info["parameters"]["min_samples_leaf"] == 3
    assert [field["field"] for field in info["input_features"]] == list(EXAMPLE)
    assert [field["unit"] for field in info["input_features"]] == ["category", "K", "K", "rpm", "Nm", "min"]
    assert "dataset_sha256" not in info


@pytest.mark.parametrize("example", [
    EXAMPLE, dict(product_type="M", air_temperature=298.1, process_temperature=308.6,
                  rotational_speed=1551, torque=70, tool_wear=230),
])
def test_prediction_agrees_with_direct_inference(client, example):
    direct = Predictor.load().predict(*example.values())
    response = client("POST", "predict", json=example)
    assert response.status_code == 200
    prediction = response.json()
    assert prediction["failure_score"] == direct.failure_score
    assert prediction["predicted_class"] == int(prediction["failure_score"] >= .22)
    assert prediction["decision_threshold"] == direct.decision_threshold == .22
    assert prediction["temperature_difference_k"] == pytest.approx(round(
        example["process_temperature"] - example["air_temperature"], 1))
    assert prediction["mechanical_power_w"] == pytest.approx(
        example["torque"] * 2 * 3.141592653589793 * example["rotational_speed"] / 60)
    assert prediction["input_range_warnings"] == direct.input_range_warnings


@pytest.mark.parametrize("field,value", [
    ("product_type", "X"), ("air_temperature", 0), ("process_temperature", "310"),
    ("rotational_speed", -1), ("torque", True), ("tool_wear", None), ("UDI", 1),
])
def test_invalid_inputs_return_structured_errors(client, field, value):
    response = client("POST", "predict", json={**EXAMPLE, field: value})
    assert response.status_code == 422
    error = response.json()
    assert set(error) == {"code", "message", "issues"}
    assert error["code"] == "validation_error"
    assert any(issue["field"] == field for issue in error["issues"])


def test_missing_and_nonfinite_inputs_are_rejected(client):
    payload = {key: value for key, value in EXAMPLE.items() if key != "torque"}
    missing = client("POST", "predict", json=payload)
    assert missing.status_code == 422
    assert {"field": "torque", "code": "missing"} in missing.json()["issues"]
    for number in ("1e309", "-1e309", "NaN", "Infinity", "1e200"):
        body = json.dumps({**EXAMPLE, "torque": "number"}).replace('"number"', number)
        response = client("POST", "predict", content=body, headers={"Content-Type": "application/json"})
        assert response.status_code == 422
        assert response.json()["code"] == "validation_error"


def test_development_range_warning_is_preserved(client):
    response = client("POST", "predict", json={**EXAMPLE, "air_temperature": 350})
    assert response.status_code == 200
    assert "Air temperature [K]" in response.json()["input_range_warnings"][0]


def test_named_demonstrations_and_development_boundary_parity(client):
    cases = list(parity_cases())
    assert [case["expected"]["predicted_class"] for case in cases[:3]] == [0, 1, 1]
    assert len(cases[2]["expected"]["input_range_warnings"]) == 5
    assert 0.217 < cases[-2]["expected"]["failure_score"] < 0.22
    assert 0.22 < cases[-1]["expected"]["failure_score"] < 0.221
    for case in cases:
        response = client("POST", "predict", json=case["reading"])
        assert response.status_code == 200
        for key, value in case["expected"].items():
            assert response.json()[key] == (pytest.approx(value, rel=0, abs=1e-10)
                                            if isinstance(value, float) else value), case["name"]


def test_metrics_and_experiments_match_exports(client):
    response = client("GET", "metrics")
    assert response.status_code == 200
    expected = pd.read_csv(METRIC_DIR / "final_holdout_metrics.csv").to_dict("records")
    for actual, row in zip(response.json()["results"], expected, strict=True):
        for field, value in row.items():
            assert actual[field] == (pytest.approx(value) if isinstance(value, float) else value)
    response = client("GET", "experiments")
    assert response.status_code == 200
    data = response.json()
    assert data["successful_fits"] == 167 and data["failed_fits"] == 0
    assert len(data["baseline"]) == 13
    for actual, row in zip(data["selected"], pd.read_csv(METRIC_DIR / "selected_configurations.csv")
                           .to_dict("records"), strict=True):
        assert actual["config_id"] == row["config_id"]
        for field in ("accuracy_mean", "balanced_accuracy_mean", "average_precision_mean",
                      "average_precision_std", "failure_precision_mean", "failure_recall_mean",
                      "failure_f1_mean", "roc_auc_mean"):
            assert actual[field] == pytest.approx(row[field])
        assert actual["hyperparameters"] == json.loads(row["hyperparameters"])


def test_data_insights_are_aggregate(client):
    response = client("GET", "data-insights")
    assert response.status_code == 200
    data = response.json()
    assert data["checks"]["rows"] == 10_000
    assert [row["records"] for row in data["target_distribution"]] == [9661, 339]
    assert sum(row["failures"] for row in data["failure_by_type"]) == 339


def test_missing_artifacts_are_reported_without_paths():
    missing = MODEL_PATH.with_name("missing-test-artifact.joblib")
    with api_client(create_app(model_path=missing, metric_dir=missing.parent)) as call:
        health = call("GET", "health")
        assert health.status_code == 503
        assert health.json() == {"status": "degraded", "model_available": False}
        for method, route, options in [
            ("GET", "model/info", {}), ("POST", "predict", {"json": EXAMPLE}),
            ("GET", "metrics", {}), ("GET", "experiments", {}), ("GET", "data-insights", {}),
        ]:
            response = call(method, route, **options)
            assert response.status_code == 503
            assert response.json()["code"] == "artifact_unavailable"
            assert str(ROOT) not in response.text


def test_openapi_snapshot_matches_running_contract():
    snapshot = ROOT / "frontend" / "src" / "types" / "openapi.json"
    assert json.loads(snapshot.read_text(encoding="utf-8")) == app.openapi()


def test_cors_allows_configured_loopback_only(client):
    for origin, allowed in [("http://localhost:5173", True), ("https://example.com", False)]:
        response = client("OPTIONS", "predict", headers={
            "Origin": origin, "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        })
        assert (response.headers.get("access-control-allow-origin") == origin) is allowed
