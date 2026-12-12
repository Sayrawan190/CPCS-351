"""Build AI4I partitions by original row position and write their label counts."""

from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split

from src.preprocessing import extract_target, load_dataset, validate_binary_labels


BLOCK_SIZE = 2_000
DEVELOPMENT_SIZE = 8_000
DATASET_SIZE = 10_000
GAPS = (0, 100, 500)
RANDOM_STATE = 42
SUMMARY = Path(__file__).resolve().parents[1] / "results" / "metrics" / "split_summary.csv"


def _check_classes(target, indices, name):
    """Verify that the partition has examples of both outcomes."""
    if target.iloc[indices].nunique() != 2:
        raise ValueError(f"{name} must contain both target classes.")


def _development_indices(target):
    if len(target) not in (DEVELOPMENT_SIZE, DATASET_SIZE):
        raise ValueError(
            f"Expected {DEVELOPMENT_SIZE:,} development or {DATASET_SIZE:,} full labels in CSV order."
        )
    development = np.arange(DEVELOPMENT_SIZE)
    validate_binary_labels(target.iloc[development])
    _check_classes(target, development, "Development")
    return development


def development_holdout_indices(target):
    """Return zero-based row positions and verify class counts in both partitions."""
    if len(target) != DATASET_SIZE:
        raise ValueError(f"Expected {DATASET_SIZE:,} labels to verify the holdout.")
    development = _development_indices(target)
    holdout = np.arange(DEVELOPMENT_SIZE, DATASET_SIZE)
    validate_binary_labels(target.iloc[holdout])
    _check_classes(target, holdout, "Internal holdout")
    return development, holdout


def contiguous_folds(target, *, gap=0):
    """Return four (training, validation) position pairs for use with .iloc."""
    if gap not in GAPS:
        raise ValueError(f"Choose a gap of {GAPS} rows.")
    development = _development_indices(target)
    folds = []
    for start in range(0, DEVELOPMENT_SIZE, BLOCK_SIZE):
        stop = start + BLOCK_SIZE
        validation = development[start:stop]
        # Positions within the gap are omitted from training on either boundary.
        training = development[(development < start - gap) | (development >= stop + gap)]
        fold = len(folds) + 1
        _check_classes(target, training, f"Fold {fold} training")
        _check_classes(target, validation, f"Fold {fold} validation")
        folds.append((training, validation))
    return folds


def stratified_development_split(target):
    """Return a seeded 75/25 stratified split within development only."""
    development = _development_indices(target)
    training, validation = train_test_split(
        development, test_size=0.25, random_state=RANDOM_STATE,
        stratify=target.iloc[development],
    )
    _check_classes(target, training, "Stratified training")
    _check_classes(target, validation, "Stratified validation")
    return training, validation


def split_summary(target):
    """Compute sizes, counts, and prevalence from labels in each real partition."""
    records = []

    def record(strategy, partition, indices, *, fold=None, gap=None):
        failures = int(target.iloc[indices].eq(1).sum())
        records.append({
            "strategy": strategy, "gap_rows": gap, "fold": fold, "partition": partition,
            "records": len(indices), "normal": len(indices) - failures,
            "failures": failures, "failure_prevalence": failures / len(indices),
        })

    development, holdout = development_holdout_indices(target)
    record("reservation", "development", development)
    record("reservation", "holdout", holdout)
    for gap in GAPS:
        for fold, (training, validation) in enumerate(contiguous_folds(target, gap=gap), start=1):
            record("contiguous", "training", training, fold=fold, gap=gap)
            record("contiguous", "validation", validation, fold=fold, gap=gap)
    training, validation = stratified_development_split(target)
    record("stratified", "training", training)
    record("stratified", "validation", validation)
    return pd.DataFrame(records).astype({"gap_rows": "Int64", "fold": "Int64"})


def main():
    summary = split_summary(extract_target(load_dataset()))
    SUMMARY.parent.mkdir(parents=True, exist_ok=True)
    summary.to_csv(SUMMARY, index=False)
    print(f"Wrote {len(summary)} partition summaries to {SUMMARY}")


if __name__ == "__main__":
    main()
