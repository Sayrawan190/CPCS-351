"""Check the schema and observed properties of the original UCI release."""

from pathlib import Path

import pandas as pd
import pytest
from pandas.api.types import is_float_dtype, is_integer_dtype, is_string_dtype


RAW_CSV = Path(__file__).resolve().parents[1] / "data" / "raw" / "ai4i2020.csv"
NUMERIC_RANGES = {
    "Air temperature [K]": (295.3, 304.5),
    "Process temperature [K]": (305.7, 313.8),
    "Rotational speed [rpm]": (1168, 2886),
    "Torque [Nm]": (3.8, 76.6),
    "Tool wear [min]": (0, 253),
}
FAILURE_FLAGS = ["TWF", "HDF", "PWF", "OSF", "RNF"]


@pytest.fixture(scope="module")
def dataset():
    assert RAW_CSV.is_file(), "Run src/download_data.py to download the official CSV."
    return pd.read_csv(RAW_CSV)


def test_shape_and_column_order(dataset):
    assert dataset.shape == (10_000, 14)
    assert dataset.columns.tolist() == [
        "UDI", "Product ID", "Type", *NUMERIC_RANGES, "Machine failure", *FAILURE_FLAGS
    ]


def test_inferred_data_types(dataset):
    string_columns = ["Product ID", "Type"]
    float_columns = ["Air temperature [K]", "Process temperature [K]", "Torque [Nm]"]
    for column in string_columns:
        assert is_string_dtype(dataset[column]), column
    for column in float_columns:
        assert is_float_dtype(dataset[column]), column
    for column in dataset.columns.drop(string_columns + float_columns):
        assert is_integer_dtype(dataset[column]), column


def test_completeness_and_uniqueness(dataset):
    assert not dataset.isna().any().any()
    assert not dataset.duplicated().any()
    assert not dataset[["Type", *NUMERIC_RANGES]].duplicated().any()
    assert dataset["UDI"].is_unique
    assert dataset["Product ID"].is_unique


def test_target_and_type_distributions(dataset):
    assert dataset["Machine failure"].value_counts().to_dict() == {0: 9661, 1: 339}
    assert dataset["Type"].value_counts().to_dict() == {"L": 6000, "M": 2997, "H": 1003}


def test_failure_flags_are_binary(dataset):
    assert dataset[FAILURE_FLAGS].isin([0, 1]).all().all()


@pytest.mark.parametrize("column,limits", NUMERIC_RANGES.items())
def test_numeric_range(dataset, column, limits):
    assert (dataset[column].min(), dataset[column].max()) == pytest.approx(limits)
