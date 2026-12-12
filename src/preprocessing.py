"""Prepare approved AI4I inputs without fitting any classifiers."""

from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


RAW_CSV = Path(__file__).resolve().parents[1] / "data" / "raw" / "ai4i2020.csv"
TARGET = "Machine failure"
CATEGORY = "Type"
AIR = "Air temperature [K]"
PROCESS = "Process temperature [K]"
SPEED = "Rotational speed [rpm]"
TORQUE = "Torque [Nm]"
NUMERIC = (AIR, PROCESS, SPEED, TORQUE, "Tool wear [min]")
ORIGINAL_FEATURES = (CATEGORY, *NUMERIC)
TEMPERATURE_DIFFERENCE = "Temperature difference [K]"
MECHANICAL_POWER = "Mechanical power [W]"
ENGINEERED_FEATURES = (TEMPERATURE_DIFFERENCE, MECHANICAL_POWER)
MODEL_NAMES = ("dummy", "random_forest", "svm", "xgboost")


def validate_required_columns(frame, columns=(*ORIGINAL_FEATURES, TARGET)):
    """Raise a clear error if the input is missing an expected CSV column."""
    missing = [column for column in columns if column not in frame.columns]
    if missing:
        raise ValueError(f"Missing required columns: {', '.join(missing)}")
    if not frame.columns.is_unique:
        raise ValueError("Column names must be unique.")


def load_dataset(path=RAW_CSV, *, nrows=None):
    """Read the original CSV in file order and check its required columns."""
    frame = pd.read_csv(path, nrows=nrows)
    validate_required_columns(frame)
    return frame


def validate_binary_labels(labels):
    """Accept only nonempty, nonmissing labels with values 0 and 1."""
    if len(labels) == 0 or not labels.isin([0, 1]).all():
        raise ValueError("Machine failure must contain only binary values 0 and 1.")


def extract_target(frame):
    """Return the original binary labels as an independent integer Series."""
    validate_required_columns(frame, (TARGET,))
    target = frame[TARGET]
    validate_binary_labels(target)
    return target.astype("int64").copy()


def select_features(frame, *, engineered=False):
    """Copy the six approved columns and optionally calculate two row-level features."""
    validate_required_columns(frame, ORIGINAL_FEATURES)
    features = frame.loc[:, list(ORIGINAL_FEATURES)].copy()
    if engineered:
        # Match the precision of the recorded temperatures, as in the EDA.
        features[TEMPERATURE_DIFFERENCE] = (features[PROCESS] - features[AIR]).round(1)
        # Convert revolutions per minute to radians per second before using torque.
        features[MECHANICAL_POWER] = features[TORQUE] * (2 * np.pi * features[SPEED] / 60)
    return features


def make_preprocessor(model, *, engineered=False):
    """Create a fresh, unfitted pipeline. Fit it on the caller's training rows only."""
    if model not in MODEL_NAMES:
        raise ValueError(f"Unknown model {model!r}. Choose one of {MODEL_NAMES}.")
    numeric_columns = [*NUMERIC, *ENGINEERED_FEATURES] if engineered else list(NUMERIC)
    numeric_transform = StandardScaler() if model == "svm" else "passthrough"
    columns = ColumnTransformer(
        [
            ("type", OneHotEncoder(handle_unknown="ignore", sparse_output=False), [CATEGORY]),
            ("numeric", numeric_transform, numeric_columns),
        ],
        remainder="drop",
        verbose_feature_names_out=False,
    )
    return Pipeline([("columns", columns)])


def class_weight_parameters(model, training_target, *, weighted=False):
    """Return future estimator parameters using only the caller's training labels."""
    if model not in MODEL_NAMES:
        raise ValueError(f"Unknown model {model!r}. Choose one of {MODEL_NAMES}.")
    validate_binary_labels(training_target)
    if training_target.nunique() != 2:
        raise ValueError("Training labels must contain both target classes.")

    if model in ("random_forest", "svm"):
        return {"class_weight": "balanced" if weighted else None}
    if model == "xgboost":
        failures = int(training_target.eq(1).sum())
        normal = len(training_target) - failures
        return {"scale_pos_weight": normal / failures if weighted else 1.0}
    if weighted:
        raise ValueError("The dummy baseline uses the unweighted training prior.")
    return {}


def demonstrate_training_preprocessing(training_frame):
    """Fit only the transforms on supplied training rows and report their output."""
    for engineered in (False, True):
        inputs = select_features(training_frame, engineered=engineered)
        for model in MODEL_NAMES:
            pipeline = make_preprocessor(model, engineered=engineered)
            transformed = pipeline.fit_transform(inputs)
            yield {
                "configuration": "B" if engineered else "A",
                "model": model,
                "shape": transformed.shape,
                "feature_names": tuple(pipeline.get_feature_names_out()),
            }


def main():
    """Demonstrate preprocessing on the first primary development training fold."""
    from src.data_split import contiguous_folds

    frame = load_dataset()
    training, _ = contiguous_folds(extract_target(frame))[0]
    print("Training-only demonstration using primary fold 1.")
    for result in demonstrate_training_preprocessing(frame.iloc[training]):
        print(f"{result['configuration']} | {result['model']} | {result['shape']}")
        print(", ".join(result["feature_names"]))


if __name__ == "__main__":
    main()
