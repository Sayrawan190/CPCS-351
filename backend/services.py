"""Adapters for the frozen predictor and allowlisted scientific exports."""

from dataclasses import asdict
import json
from pathlib import Path

import numpy as np
import pandas as pd

from backend.schemas import (
    DataInsights, ExperimentResponse, MetricsResponse, ModelInfo, PredictionRequest,
    PredictionResponse, REQUEST_FIELDS,
)
from src.predict import Predictor, ROOT
from src.preprocessing import ENGINEERED_FEATURES, ORIGINAL_FEATURES, select_features


METRIC_DIR = ROOT / "results" / "metrics"


class InputMagnitudeError(ValueError):
    """A measurement exceeds the estimator's numerical representation."""


def predict(predictor: Predictor, request: PredictionRequest) -> PredictionResponse:
    values = tuple(getattr(request, name) for name in REQUEST_FIELDS)
    maximum = float(np.finfo(np.float32).max)
    if any(value > maximum for value in values[1:]):
        raise InputMagnitudeError
    row = pd.DataFrame([values], columns=ORIGINAL_FEATURES)
    engineered = select_features(row, engineered=True).iloc[0]
    if any(abs(engineered[name]) > maximum for name in ENGINEERED_FEATURES):
        raise InputMagnitudeError
    result = predictor.predict(*values)
    return PredictionResponse(
        **asdict(result), temperature_difference_k=engineered[ENGINEERED_FEATURES[0]],
        mechanical_power_w=engineered[ENGINEERED_FEATURES[1]],
    )


def model_info(predictor: Predictor) -> ModelInfo:
    config = predictor.configuration
    return ModelInfo(
        model=config["model"], parameters=config["hyperparameters"],
        input_features=[
            {**feature, "field": field, "development_range": config["development_ranges"].get(feature["name"])}
            for field, feature in zip(REQUEST_FIELDS, config["input_features"], strict=True)
        ],
        product_types=config["product_types"], engineered_features=config["engineered_features"],
        decision_threshold=config["threshold"],
        limitations=[
            "Educational classifier trained on synthetic AI4I observations.",
            "The failure score is uncalibrated and is not a verified real-world risk estimate.",
            "The model classifies the recorded operating state and does not estimate time to failure.",
        ],
    )


def holdout_metrics(directory: Path) -> MetricsResponse:
    rows = pd.read_csv(directory / "final_holdout_metrics.csv").to_dict("records")
    if len(rows) != 2 or {row["decision"] for row in rows} != {"default", "deployment"}:
        raise ValueError("Expected both holdout decision summaries.")
    return MetricsResponse(partition="internal_holdout", results=rows)


def development_experiments(directory: Path) -> ExperimentResponse:
    selected = pd.read_csv(directory / "selected_configurations.csv").sort_values("ap_rank")
    baseline = pd.read_csv(directory / "baseline_summary.csv")
    timing = pd.read_csv(directory / "training_times.csv")
    if selected.empty or baseline.empty or timing.empty or not timing["status"].isin(["success", "failed"]).all():
        raise ValueError("Incomplete development experiment exports.")

    for table in (selected, baseline):
        table["hyperparameters"] = table["hyperparameters"].map(json.loads)
    return ExperimentResponse(
        selection_metric="mean_fold_average_precision",
        selected=selected.to_dict("records"), baseline=baseline.to_dict("records"),
        successful_fits=int(timing["status"].eq("success").sum()),
        failed_fits=int(timing["status"].eq("failed").sum()),
    )


def data_insights(directory: Path) -> DataInsights:
    checks = pd.read_csv(directory / "dataset_checks.csv").set_index("check")["value"]
    target = pd.read_csv(directory / "target_distribution.csv").rename(columns={"Machine failure": "label"})
    by_type = pd.read_csv(directory / "failure_by_type.csv").rename(columns={"Type": "product_type"})
    if set(target["label"]) != {0, 1} or set(by_type["product_type"]) != {"H", "L", "M"}:
        raise ValueError("Incomplete data insight exports.")
    return DataInsights(
        checks={key.replace(" ", "_"): int(value) for key, value in checks.items()},
        target_distribution=target.to_dict("records"), failure_by_type=by_type.to_dict("records"),
    )
