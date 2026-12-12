"""Verify the Phase 6 factories and training-fold weighting."""

import pandas as pd
import pytest
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import SVC
from xgboost import XGBClassifier

from src.models import make_model


@pytest.fixture
def labels():
    return pd.Series([0, 0, 0, 1])


def test_default_model_parameters(labels):
    dummy = make_model("dummy", labels)
    forest = make_model("random_forest", labels)
    svm = make_model("svm", labels)
    boost = make_model("xgboost", labels)
    assert isinstance(dummy, DummyClassifier) and dummy.strategy == "most_frequent"
    assert isinstance(forest, RandomForestClassifier)
    assert (forest.n_estimators, forest.random_state) == (200, 42)
    assert isinstance(svm, SVC)
    assert (svm.kernel, svm.C, svm.gamma) == ("rbf", 1.0, "scale")
    assert not hasattr(svm, "predict_proba")
    assert isinstance(boost, XGBClassifier)
    params = boost.get_params()
    assert {name: params[name] for name in (
        "n_estimators", "max_depth", "learning_rate", "subsample", "colsample_bytree",
        "eval_metric", "tree_method", "random_state",
    )} == {
        "n_estimators": 200, "max_depth": 4, "learning_rate": 0.05, "subsample": 0.8,
        "colsample_bytree": 0.8, "eval_metric": "logloss", "tree_method": "hist",
        "random_state": 42,
    }


@pytest.mark.parametrize("model", ["random_forest", "svm"])
def test_balanced_weight_options(labels, model):
    assert make_model(model, labels).class_weight is None
    assert make_model(model, labels, weighted=True).class_weight == "balanced"


def test_xgboost_uses_current_training_ratio(labels):
    assert make_model("xgboost", labels).scale_pos_weight == 1.0
    assert make_model("xgboost", labels, weighted=True).scale_pos_weight == 3.0
    other_fold = pd.Series([0, 1, 1])
    assert make_model("xgboost", other_fold, weighted=True).scale_pos_weight == 0.5
