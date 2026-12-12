"""Verify threshold selection, final result reconciliation, and raw integrity."""

import hashlib
import json

import numpy as np
import pandas as pd
import pytest
from sklearn.metrics import average_precision_score, roc_auc_score

from src.evaluate import METRICS, analyze_thresholds, compare_thresholds, threshold_metrics
from src.predict import CONFIG_PATH
from src.preprocessing import RAW_CSV


def test_threshold_metrics_and_confusion():
    result = threshold_metrics([0, 0, 1, 1, 1], [.1, .3, .2, .3, .8], .3)
    assert [result[key] for key in ("tn", "fp", "fn", "tp")] == [1, 1, 1, 2]
    assert result["precision"] == result["recall"] == pytest.approx(2 / 3)
    assert result["f2"] == pytest.approx(2 / 3)
    assert result["predicted_positive_rate"] == .6
    different = threshold_metrics([0, 0, 0, 1, 1], [.1, .4, .5, .3, .8], .3)
    assert different["f2"] == pytest.approx(5 * .5 * 1 / (4 * .5 + 1))


def test_threshold_ties_are_deterministic():
    analysis = pd.DataFrame({
        "scope": ["pooled"] * 4, "threshold": [.50, .10, .15, .20],
        "f1": [.40, .60, .60, .60], "f2": [.40, .70, .70, .70],
        "recall": [.45, .80, .90, .90], "precision": [.80, .30, .30, .30],
    })
    choice = compare_thresholds(analysis).set_index("option")
    assert choice.loc["max_f1", "threshold"] == .20
    assert choice.loc["max_f2", "threshold"] == .20
    assert choice.loc["precision_at_recall_80", "threshold"] == .20


def test_threshold_selection_rejects_holdout_rows():
    with pytest.raises(ValueError, match="development rows"):
        analyze_thresholds(pd.DataFrame({"original_row": [8001]}))


def test_frozen_threshold_matches_saved_development_sweep():
    analysis = pd.read_csv(METRICS / "threshold_analysis.csv")
    config = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    assert len(analysis) == 99 * 5
    comparison = compare_thresholds(analysis)
    eligible = comparison.query("scope == 'pooled' and option == 'max_f2'")
    assert config["threshold"] == eligible.threshold.item()
    assert config["training_partition"] == {"first_row": 1, "last_row": 8000, "rows": 8000}


def test_holdout_saved_metrics_reconcile():
    predictions = pd.read_csv(METRICS / "final_holdout_predictions.csv")
    metrics = pd.read_csv(METRICS / "final_holdout_metrics.csv")
    np.testing.assert_array_equal(predictions.original_row, np.arange(8001, 10001))
    assert predictions.true_label.value_counts().to_dict() == {0: 1961, 1: 39}
    for row in metrics.itertuples():
        result = threshold_metrics(predictions.true_label, predictions.score, row.threshold)
        for field, value in result.items():
            assert getattr(row, field) == pytest.approx(value)
        assert row.average_precision == pytest.approx(average_precision_score(predictions.true_label, predictions.score))
        assert row.roc_auc == pytest.approx(roc_auc_score(predictions.true_label, predictions.score))


def test_raw_dataset_matches_frozen_checksum():
    expected = "dc6630cd9b1f0f853922fad78a1b6436570d3f1ec863f1dd5c4340ac56bc8a8e"
    assert hashlib.sha256(RAW_CSV.read_bytes()).hexdigest() == expected
    assert json.loads(CONFIG_PATH.read_text(encoding="utf-8"))["dataset_sha256"] == expected
