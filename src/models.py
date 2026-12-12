"""Construct fresh Phase 6 estimators using the current training labels."""

import json
from pathlib import Path

from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import SVC
from xgboost import XGBClassifier

from src.preprocessing import class_weight_parameters


ROOT = Path(__file__).resolve().parents[1]
CONFIG_PATH = ROOT / "config" / "phase6.json"
EXPERIMENT = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
ESTIMATORS = {
    "dummy": DummyClassifier,
    "random_forest": RandomForestClassifier,
    "svm": SVC,
    "xgboost": XGBClassifier,
}


def make_model(model, training_target, *, weighted=False, overrides=None):
    """Build an unfitted classifier with fold-specific imbalance settings."""
    weights = class_weight_parameters(model, training_target, weighted=weighted)
    parameters = EXPERIMENT["models"][model].copy()
    if model in ("random_forest", "xgboost"):
        parameters["random_state"] = EXPERIMENT["random_seeds"]["estimators"]
    parameters.update(overrides or {})
    parameters.update(weights)
    return ESTIMATORS[model](**parameters)
