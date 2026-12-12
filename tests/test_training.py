"""Exercise metrics, split boundaries, and small end-to-end fits."""

import numpy as np
import pandas as pd
import pytest
from sklearn.metrics import average_precision_score, roc_auc_score

from src.data_split import DEVELOPMENT_SIZE, RANDOM_STATE, contiguous_folds
from src.models import EXPERIMENT, ROOT
from src.preprocessing import ENGINEERED_FEATURES, ORIGINAL_FEATURES, extract_target, load_dataset
from src.train import (
    Configuration, baseline_configurations, calculate_metrics, fit_fold, make_pipeline,
    run_experiments, tuning_configurations,
)


@pytest.fixture(scope="module")
def development():
    frame = load_dataset(nrows=DEVELOPMENT_SIZE)
    return frame, extract_target(frame)


def test_metrics_use_distinct_scores_and_handle_no_alerts():
    labels = [0, 1, 0, 1]
    scores = [0.1, 0.4, 0.2, 0.3]
    metrics = calculate_metrics(labels, [0, 0, 0, 0], scores)
    assert metrics == {
        "accuracy": 0.5, "balanced_accuracy": 0.5, "failure_precision": 0.0,
        "failure_recall": 0.0, "failure_f1": 0.0, "average_precision": 1.0,
        "roc_auc": 1.0, "tn": 2, "fp": 0, "fn": 2, "tp": 0,
    }
    metrics = calculate_metrics([0, 0, 0, 1], [0, 1, 1, 1], [0.07, 0.55, 0.70, 0.65])
    assert metrics["failure_precision"] == pytest.approx(1 / 3)
    assert metrics["failure_recall"] == 1
    assert metrics["failure_f1"] == 0.5
    assert metrics["balanced_accuracy"] == pytest.approx(2 / 3)


@pytest.mark.parametrize("model", ["dummy", "random_forest", "svm", "xgboost"])
def test_small_training_fit_with_auditable_scores(development, model):
    frame, target = development
    training, validation = contiguous_folds(target)[0]
    # Keep both labels in small, nonoverlapping subsets for fast tests.
    training, validation = (
        np.concatenate([indices[target.iloc[indices].to_numpy() == label][:30] for label in (0, 1)])
        for indices in (training, validation)
    )
    overrides = {"n_estimators": 5} if model in ("random_forest", "xgboost") else {}
    config = Configuration("test", model, engineered=model != "dummy",
                           weighted=model != "dummy", overrides=overrides)
    metrics, audit = fit_fold(config, frame, target, training, validation)
    assert len(audit) == 60
    np.testing.assert_array_equal(audit["original_row"], validation + 1)
    np.testing.assert_array_equal(audit["UDI"], frame.iloc[validation]["UDI"])
    assert set(audit["predicted_label"]).issubset({0, 1})
    assert np.isfinite(audit["score"]).all()
    assert metrics["average_precision"] == average_precision_score(audit["true_label"], audit["score"])
    assert metrics["roc_auc"] == roc_auc_score(audit["true_label"], audit["score"])
    assert metrics["score_method"] == ("decision_function" if model == "svm" else "predict_proba")
    pipeline = make_pipeline(config, target.iloc[training])
    names = tuple(pipeline.named_steps["features"].transform(frame.iloc[training]).columns)
    expected = (*ORIGINAL_FEATURES, *ENGINEERED_FEATURES) if config.engineered else ORIGINAL_FEATURES
    assert names == expected


def test_rejects_overlap_and_holdout_positions_before_fitting(development):
    frame, target = development
    config = Configuration("noop", "dummy")
    with pytest.raises(ValueError, match="overlap"):
        fit_fold(config, frame, target, np.array([0, 1]), np.array([1, 2]))
    with pytest.raises(ValueError, match="within the development"):
        fit_fold(config, frame, target, np.array([0, 1]), np.array([8000]))
    with pytest.raises(ValueError, match="only the development"):
        fit_fold(config, load_dataset(), target, np.array([0, 1]), np.array([2]))


def test_experiment_configuration_is_deterministic():
    configurations = list(baseline_configurations())
    assert configurations == list(baseline_configurations())
    assert len({item.config_id for item in configurations}) == 13
    assert EXPERIMENT["random_seeds"]["stratified_split"] == RANDOM_STATE
    assert tuple(EXPERIMENT["feature_configurations"]["original"]) == ORIGINAL_FEATURES
    assert tuple(EXPERIMENT["feature_configurations"]["engineered_additions"]) == ENGINEERED_FEATURES
    for model, expected in (("random_forest", 8), ("svm", 6), ("xgboost", 8)):
        base = next(config for config in configurations if config.model == model)
        settings = list(tuning_configurations(base))
        assert len(settings) == expected
        assert settings == list(tuning_configurations(base))


def test_runner_requests_only_development_rows(monkeypatch):
    def load_only_development(*, nrows):
        assert nrows == DEVELOPMENT_SIZE
        return load_dataset(nrows=nrows)

    monkeypatch.setattr("src.train.load_dataset", load_only_development)
    exports = {}

    def capture_csv(frame, path, **kwargs):
        exports[path.name] = frame.copy()

    monkeypatch.setattr(pd.DataFrame, "to_csv", capture_csv)
    assert run_experiments(ROOT, smoke=True) == 0
    assert len(exports["baseline_fold_results.csv"]) == 4
    assert "selected_configurations.csv" not in exports
