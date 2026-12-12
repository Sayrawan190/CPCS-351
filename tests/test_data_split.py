"""Verify the original row partitions and their class distributions."""

import numpy as np
import pytest

from src.data_split import (
    contiguous_folds, development_holdout_indices, split_summary,
    stratified_development_split,
)
from src.preprocessing import extract_target, load_dataset


@pytest.fixture(scope="module")
def target():
    return extract_target(load_dataset())


def test_development_and_holdout_reservation(target):
    development, holdout = development_holdout_indices(target)
    np.testing.assert_array_equal(development, np.arange(8000))
    np.testing.assert_array_equal(holdout, np.arange(8000, 10_000))
    assert target.iloc[development].value_counts().to_dict() == {0: 7700, 1: 300}
    assert target.iloc[holdout].value_counts().to_dict() == {0: 1961, 1: 39}


@pytest.mark.parametrize("gap,sizes", [
    (0, [6000, 6000, 6000, 6000]),
    (100, [5900, 5800, 5800, 5900]),
    (500, [5500, 5000, 5000, 5500]),
])
def test_contiguous_folds_keep_exact_training_and_validation_rows(target, gap, sizes):
    _, holdout = development_holdout_indices(target)
    folds = contiguous_folds(target, gap=gap)
    assert len(folds) == 4
    for number, ((training, validation), size, failures) in enumerate(
        zip(folds, sizes, [52, 49, 154, 45])
    ):
        start = number * 2000
        stop = start + 2000
        np.testing.assert_array_equal(validation, np.arange(start, stop))
        expected = [*range(0, max(0, start - gap)), *range(min(8000, stop + gap), 8000)]
        np.testing.assert_array_equal(training, expected)
        assert len(training) == size
        assert np.intersect1d(training, validation).size == 0
        assert np.intersect1d(np.concatenate([training, validation]), holdout).size == 0
        assert set(target.iloc[training]) == {0, 1}
        assert target.iloc[validation].value_counts().to_dict() == {0: 2000 - failures, 1: failures}


def test_stratified_split_is_repeatable_and_development_only(target):
    training, validation = stratified_development_split(target)
    repeat = stratified_development_split(target)
    np.testing.assert_array_equal(training, repeat[0])
    np.testing.assert_array_equal(validation, repeat[1])
    assert np.intersect1d(training, validation).size == 0
    np.testing.assert_array_equal(np.sort(np.concatenate([training, validation])), np.arange(8000))
    assert target.iloc[training].value_counts().to_dict() == {0: 5775, 1: 225}
    assert target.iloc[validation].value_counts().to_dict() == {0: 1925, 1: 75}


def test_development_folds_do_not_depend_on_holdout_labels(target):
    modified = target.copy()
    modified.iloc[8000:] = 0
    for original, changed in zip(contiguous_folds(target), contiguous_folds(modified)):
        np.testing.assert_array_equal(original[0], changed[0])
        np.testing.assert_array_equal(original[1], changed[1])
    with pytest.raises(ValueError, match="Internal holdout must contain both"):
        development_holdout_indices(modified)


def test_single_class_validation_block_is_rejected(target):
    modified = target.copy()
    modified.iloc[:2000] = 0
    with pytest.raises(ValueError, match="Fold 1 validation must contain both"):
        contiguous_folds(modified)


def test_split_summary_matches_partition_sizes_and_prevalence(target):
    summary = split_summary(target)
    assert len(summary) == 28
    assert (summary["normal"] + summary["failures"]).equals(summary["records"])
    assert summary["normal"].gt(0).all() and summary["failures"].gt(0).all()
    np.testing.assert_allclose(summary["failure_prevalence"], summary["failures"] / summary["records"])
