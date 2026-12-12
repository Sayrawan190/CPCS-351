"""Check exported inference, measurement validation and the frozen decision."""

from io import BytesIO
import math

import joblib
import numpy as np
import pandas as pd
import pytest

from src.predict import MODEL_PATH, Predictor
from src.preprocessing import ORIGINAL_FEATURES


SAMPLE = ("M", 298.1, 308.6, 1551, 42.8, 0)


@pytest.fixture(scope="module")
def predictor():
    return Predictor.load()


def test_export_reload_preserves_score_and_configuration(predictor):
    assert MODEL_PATH.is_file()
    before = predictor.predict(*SAMPLE)
    artifact = BytesIO()
    joblib.dump(predictor.model, artifact)
    artifact.seek(0)
    restored = Predictor(joblib.load(artifact), predictor.configuration)
    assert restored.predict(*SAMPLE) == before
    assert before.decision_threshold == predictor.configuration["threshold"]
    assert before.predicted_class == int(before.failure_score >= before.decision_threshold)
    assert predictor.model.named_steps["classifier"].get_params() == predictor.configuration["hyperparameters"]


def test_pipeline_computes_engineered_measurements_from_six_inputs(predictor):
    row = pd.DataFrame([SAMPLE], columns=ORIGINAL_FEATURES)
    prepared = predictor.model.named_steps["features"].transform(row)
    assert tuple(prepared.columns[:6]) == ORIGINAL_FEATURES
    assert prepared["Temperature difference [K]"].iloc[0] == pytest.approx(10.5)
    assert prepared["Mechanical power [W]"].iloc[0] == pytest.approx(42.8 * 2 * math.pi * 1551 / 60)


def test_inference_supplies_feature_order_and_includes_threshold_equality(predictor):
    class Capture:
        classes_ = np.array([0, 1])

        def predict_proba(self, frame):
            assert tuple(frame.columns) == ORIGINAL_FEATURES
            assert tuple(frame.iloc[0]) == SAMPLE
            threshold = predictor.configuration["threshold"]
            return np.array([[1 - threshold, threshold]])

    result = Predictor(Capture(), predictor.configuration).predict(*SAMPLE)
    assert result.predicted_class == 1


@pytest.mark.parametrize("index,value", [(0, "X"), (1, 0), (2, float("nan")), (3, -1),
                                         (4, "42.8"), (5, True), (5, -1)])
def test_invalid_input_is_rejected(predictor, index, value):
    values = list(SAMPLE)
    values[index] = value
    with pytest.raises(ValueError):
        predictor.predict(*values)


def test_out_of_range_input_produces_warning(predictor):
    result = predictor.predict("M", 450., 460., 1551, 42.8, 0)
    assert len(result.input_range_warnings) == 2
    assert all("development range" in warning for warning in result.input_range_warnings)
