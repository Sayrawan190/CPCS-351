"""Check approved features and train-only preprocessing behavior."""

import hashlib
import math

import numpy as np
import pandas as pd
import pytest
from sklearn.exceptions import NotFittedError

from src.data_split import contiguous_folds
from src.preprocessing import (
    MODEL_NAMES, RAW_CSV, class_weight_parameters, extract_target, load_dataset,
    make_preprocessor, select_features,
)


@pytest.fixture(scope="module")
def raw():
    return load_dataset()


def test_original_features_exclude_identifiers_and_outcomes(raw):
    features = select_features(raw)
    assert features.columns.tolist() == [
        "Type", "Air temperature [K]", "Process temperature [K]",
        "Rotational speed [rpm]", "Torque [Nm]", "Tool wear [min]",
    ]
    assert features.shape == (10_000, 6)
    assert set(features).isdisjoint(
        {"UDI", "Product ID", "Machine failure", "TWF", "HDF", "PWF", "OSF", "RNF"}
    )
    pd.testing.assert_frame_equal(features, raw.loc[:, features.columns])


def test_missing_feature_reports_exact_name(raw):
    with pytest.raises(ValueError, match=r"Torque \[Nm\]"):
        select_features(raw.drop(columns="Torque [Nm]"))


def test_extract_target_preserves_binary_values_and_index(raw):
    target = extract_target(raw)
    pd.testing.assert_series_equal(target, raw["Machine failure"])
    assert target.value_counts().to_dict() == {0: 9661, 1: 339}


@pytest.mark.parametrize("invalid", [2, -1, None, "1"])
def test_invalid_target_is_rejected(invalid):
    with pytest.raises(ValueError, match="only binary values"):
        extract_target(pd.DataFrame({"Machine failure": [0, invalid]}))


def test_engineered_feature_formulas_and_original_frame():
    sample = pd.DataFrame({
        "Type": ["L"], "Air temperature [K]": [298.1],
        "Process temperature [K]": [308.6], "Rotational speed [rpm]": [1200],
        "Torque [Nm]": [40], "Tool wear [min]": [253], "Machine failure": [1],
    })
    original = sample.copy()
    inputs = select_features(sample, engineered=True)
    assert inputs.shape == (1, 8)
    assert inputs["Temperature difference [K]"].iloc[0] == pytest.approx(10.5)
    assert inputs["Mechanical power [W]"].iloc[0] == pytest.approx(1600 * math.pi)
    assert inputs["Tool wear [min]"].iloc[0] == 253
    pd.testing.assert_frame_equal(sample, original)


@pytest.mark.parametrize("model", MODEL_NAMES)
@pytest.mark.parametrize("engineered,width", [(False, 8), (True, 10)])
def test_dimensions_and_numeric_transforms(raw, model, engineered, width):
    training, _ = contiguous_folds(extract_target(raw))[0]
    inputs = select_features(raw.iloc[training], engineered=engineered)
    pipeline = make_preprocessor(model, engineered=engineered)
    output = pipeline.fit_transform(inputs)
    assert output.shape == (6000, width)
    assert pipeline.get_feature_names_out().tolist() == [
        "Type_H", "Type_L", "Type_M", *inputs.columns[1:],
    ]
    numeric = output[:, 3:]
    if model == "svm":
        np.testing.assert_allclose(numeric.mean(axis=0), 0, atol=1e-10)
        np.testing.assert_allclose(numeric.std(axis=0), 1, atol=1e-10)
    else:
        np.testing.assert_array_equal(numeric, inputs.iloc[:, 1:].to_numpy())


def test_training_only_fit_and_unknown_category(raw):
    training, validation = contiguous_folds(extract_target(raw))[0]
    train = select_features(raw.iloc[training])
    # Give validation a category and a temperature outside the training sample.
    probe = select_features(raw.iloc[validation[:1]]).assign(
        Type="new", **{"Air temperature [K]": 500.0}
    )
    pipeline = make_preprocessor("svm")
    with pytest.raises(NotFittedError):
        pipeline.transform(probe)
    pipeline.fit(train)
    output = pipeline.transform(probe)
    transforms = pipeline.named_steps["columns"].named_transformers_
    scaler = transforms["numeric"]
    assert scaler.n_samples_seen_ == len(training)
    np.testing.assert_allclose(scaler.mean_, train.iloc[:, 1:].mean())
    assert transforms["type"].categories_[0].tolist() == ["H", "L", "M"]
    np.testing.assert_array_equal(output[0, :3], [0, 0, 0])
    assert output[0, 3] == pytest.approx((500.0 - scaler.mean_[0]) / scaler.scale_[0])


def test_weight_settings_use_current_fold_labels(raw):
    target = extract_target(raw)
    for training, _ in contiguous_folds(target, gap=100):
        labels = target.iloc[training]
        counts = labels.value_counts()
        ratio = counts[0] / counts[1]
        assert class_weight_parameters("xgboost", labels, weighted=True) == {
            "scale_pos_weight": pytest.approx(ratio),
        }
        assert class_weight_parameters("xgboost", labels) == {"scale_pos_weight": 1.0}
        for model in ("random_forest", "svm"):
            assert class_weight_parameters(model, labels, weighted=True) == {
                "class_weight": "balanced",
            }
            assert class_weight_parameters(model, labels) == {"class_weight": None}
        assert class_weight_parameters("dummy", labels) == {}


def test_raw_csv_checksum():
    actual = hashlib.sha256(RAW_CSV.read_bytes()).hexdigest()
    assert actual == "dc6630cd9b1f0f853922fad78a1b6436570d3f1ec863f1dd5c4340ac56bc8a8e"
