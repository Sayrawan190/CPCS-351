"""Run reproducible Phase 6 experiments on development rows only."""

import argparse
from dataclasses import dataclass, field
import hashlib
import json
from time import perf_counter

import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score, average_precision_score, balanced_accuracy_score,
    confusion_matrix, f1_score, precision_score, recall_score, roc_auc_score,
)
from sklearn.model_selection import ParameterGrid
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import FunctionTransformer
from threadpoolctl import threadpool_limits

from src.data_split import DEVELOPMENT_SIZE, contiguous_folds, stratified_development_split
from src.models import EXPERIMENT, ROOT, make_model
from src.preprocessing import (
    MODEL_NAMES, RAW_CSV, extract_target, load_dataset, make_preprocessor, select_features,
)


LEARNED_MODELS = MODEL_NAMES[1:]
METRICS = (
    "accuracy", "balanced_accuracy", "failure_precision", "failure_recall",
    "failure_f1", "average_precision", "roc_auc",
)
SUMMARY_VALUES = (*METRICS, "training_seconds", "inference_seconds")


@dataclass(frozen=True)
class Configuration:
    config_id: str
    model: str
    engineered: bool = False
    weighted: bool = False
    overrides: dict = field(default_factory=dict)

    def metadata(self):
        parameters = {**EXPERIMENT["models"][self.model], **self.overrides}
        if self.model in ("random_forest", "xgboost"):
            parameters["random_state"] = EXPERIMENT["random_seeds"]["estimators"]
        return {
            "config_id": self.config_id,
            "model": self.model,
            "features": "engineered" if self.engineered else "original",
            "weighted": self.weighted,
            "hyperparameters": json.dumps(parameters, sort_keys=True),
        }


def baseline_configurations():
    yield Configuration("dummy-original-unweighted", "dummy")
    for model in LEARNED_MODELS:
        for features in ("original", "engineered"):
            for weighting in EXPERIMENT["weighting_options"]:
                yield Configuration(
                    f"{model}-{features}-{weighting}", model,
                    features == "engineered", weighting == "weighted",
                )


def tuning_configurations(baseline):
    grid = ParameterGrid(EXPERIMENT["tuning"][baseline.model])
    for number, overrides in enumerate(grid, start=1):
        yield Configuration(
            f"{baseline.config_id}-tune-{number:02d}", baseline.model,
            baseline.engineered, baseline.weighted, overrides,
        )


def make_pipeline(configuration, training_target):
    """Select approved columns and fit preprocessing together with the estimator."""
    return Pipeline([
        ("features", FunctionTransformer(
            select_features, kw_args={"engineered": configuration.engineered},
        )),
        ("preprocessing", make_preprocessor(
            configuration.model, engineered=configuration.engineered,
        )),
        ("classifier", make_model(
            configuration.model, training_target, weighted=configuration.weighted,
            overrides=configuration.overrides,
        )),
    ])


def predict_with_scores(pipeline, inputs):
    """Use the default class decision and a separate positive-class ranking score."""
    predicted = pipeline.predict(inputs)
    if hasattr(pipeline, "decision_function"):
        return predicted, pipeline.decision_function(inputs), "decision_function"
    positive = np.flatnonzero(pipeline.classes_ == 1).item()
    return predicted, pipeline.predict_proba(inputs)[:, positive], "predict_proba"


def calculate_metrics(target, predicted, scores):
    """Calculate label metrics and ranking metrics from their respective inputs."""
    tn, fp, fn, tp = confusion_matrix(target, predicted, labels=[0, 1]).ravel()
    return {
        "accuracy": accuracy_score(target, predicted),
        "balanced_accuracy": balanced_accuracy_score(target, predicted),
        "failure_precision": precision_score(target, predicted, zero_division=0),
        "failure_recall": recall_score(target, predicted, zero_division=0),
        "failure_f1": f1_score(target, predicted, zero_division=0),
        "average_precision": average_precision_score(target, scores),
        "roc_auc": roc_auc_score(target, scores),
        "tp": tp, "tn": tn, "fp": fp, "fn": fn,
    }


def fit_fold(configuration, frame, target, training, validation):
    """Fit and predict only on disjoint development positions."""
    if len(frame) != DEVELOPMENT_SIZE or len(target) != DEVELOPMENT_SIZE:
        raise ValueError("Pass only the development data and labels to fit_fold.")
    for positions in (training, validation):
        if len(positions) == 0 or np.any(positions < 0) or np.any(positions >= DEVELOPMENT_SIZE):
            raise ValueError("Positions must be within the development rows.")
    if np.intersect1d(training, validation).size:
        raise ValueError("Training and validation positions overlap.")

    training_inputs = frame.iloc[training]
    validation_inputs = frame.iloc[validation]
    training_target = target.iloc[training]
    validation_target = target.iloc[validation]
    pipeline = make_pipeline(configuration, training_target)
    start = perf_counter()
    pipeline.fit(training_inputs, training_target)
    training_seconds = perf_counter() - start
    start = perf_counter()
    predicted, scores, score_method = predict_with_scores(pipeline, validation_inputs)
    inference_seconds = perf_counter() - start
    classifier = pipeline.named_steps["classifier"]
    metrics = {
        "training_seconds": training_seconds, "inference_seconds": inference_seconds,
        "score_method": score_method,
        "class_weight": getattr(classifier, "class_weight", None),
        "scale_pos_weight": getattr(classifier, "scale_pos_weight", None),
        **calculate_metrics(validation_target, predicted, scores),
    }
    predictions = pd.DataFrame({
        "original_row": validation + 1, "UDI": validation_inputs["UDI"].to_numpy(),
        "true_label": validation_target.to_numpy(), "predicted_label": predicted,
        "score": scores, "score_method": score_method,
    })
    return metrics, predictions


def evaluate(configuration, frame, target, folds, stage, *, gap=None, keep_predictions=False):
    rows = []
    predictions = []
    for fold, (training, validation) in enumerate(folds, start=1):
        row = {
            **configuration.metadata(), "stage": stage, "gap_rows": gap, "fold": fold,
            "training_size": len(training), "training_failures": int(target.iloc[training].sum()),
            "validation_size": len(validation),
            "validation_failures": int(target.iloc[validation].sum()),
            "validation_prevalence": target.iloc[validation].mean(),
        }
        try:
            metrics, audit = fit_fold(configuration, frame, target, training, validation)
        except Exception as error:
            row.update(status="failed", error=f"{type(error).__name__}: {error}")
            print(f"FAILED {stage} {configuration.config_id} fold {fold}: {row['error']}", flush=True)
        else:
            row.update(status="success", error="", **metrics)
            if keep_predictions:
                predictions.append(audit.assign(
                    config_id=configuration.config_id, model=configuration.model, fold=fold,
                ))
        rows.append(row)
    return rows, predictions


def summarize(rows):
    """Aggregate a complete set of folds, with sample standard deviations."""
    summary = {key: rows[0][key] for key in (
        "config_id", "model", "features", "weighted", "hyperparameters", "stage",
    )}
    successful = [row for row in rows if row["status"] == "success"]
    summary.update(successful_folds=len(successful), failed_folds=len(rows) - len(successful))
    for metric in SUMMARY_VALUES:
        values = pd.Series([row[metric] for row in successful], dtype=float)
        summary[f"{metric}_mean"] = values.mean()
        summary[f"{metric}_std"] = values.std()
    return summary


def best_candidate(candidates):
    """Break ties with failure F1 and then a stable configuration identifier."""
    complete = [candidate for candidate in candidates if candidate[1]["failed_folds"] == 0]
    return min(complete, key=lambda item: (
        -item[1]["average_precision_mean"], -item[1]["failure_f1_mean"], item[0].config_id,
    ), default=None)


def run_experiments(output, *, smoke=False):
    checksum = hashlib.sha256(RAW_CSV.read_bytes()).hexdigest()
    if checksum != EXPERIMENT["dataset_sha256"]:
        raise ValueError("The raw CSV checksum differs from the experiment configuration.")
    # The checksum reads bytes for integrity. Dataset parsing stops at row 8,000.
    frame = load_dataset(nrows=DEVELOPMENT_SIZE)
    target = extract_target(frame)
    folds = contiguous_folds(target)
    configurations = list(baseline_configurations())
    if smoke:
        folds = folds[:EXPERIMENT["smoke"]["folds"]]
        configurations = [Configuration(
            f"smoke-{config.config_id}", config.model, config.engineered, config.weighted,
            {"n_estimators": EXPERIMENT["smoke"]["tree_estimators"]}
            if config.model in ("random_forest", "xgboost") else {},
        ) for config in configurations if not config.engineered and not config.weighted]

    output.mkdir(parents=True, exist_ok=True)
    all_rows = []

    def run(configuration, partitions, stage, *, gap=None, keep=False):
        rows, predictions = evaluate(
            configuration, frame, target, partitions, stage, gap=gap, keep_predictions=keep,
        )
        all_rows.extend(rows)
        summary = summarize(rows)
        print(f"{stage} {configuration.config_id}: {summary['successful_folds']}/{len(rows)} folds", flush=True)
        return configuration, summary, predictions

    baseline = [run(config, folds, "baseline", gap=0, keep=True) for config in configurations]
    pd.DataFrame(all_rows).to_csv(output / "baseline_fold_results.csv", index=False)
    pd.DataFrame([item[1] for item in baseline]).to_csv(output / "baseline_summary.csv", index=False)

    if not smoke:
        tuning_rows, gap_rows, random_rows = [], [], []
        selected = [item for item in baseline if item[0].model == "dummy" and not item[1]["failed_folds"]]
        for model in LEARNED_MODELS:
            incumbent = best_candidate([item for item in baseline if item[0].model == model])
            if incumbent is None:
                print(f"No complete baseline configuration for {model}.", flush=True)
                continue
            start = len(all_rows)
            tuned = [run(config, folds, "tuning", gap=0, keep=True)
                     for config in tuning_configurations(incumbent[0])]
            tuning_rows.extend(all_rows[start:])
            winner = best_candidate([incumbent, *tuned])
            selected.append(winner)

        pd.DataFrame(tuning_rows).to_csv(output / "tuning_results.csv", index=False)
        ranked = sorted(selected, key=lambda item: (
            -item[1]["average_precision_mean"], -item[1]["failure_f1_mean"], item[0].config_id,
        ))
        pd.DataFrame([{"ap_rank": rank, **item[1]} for rank, item in enumerate(ranked, 1)]).to_csv(
            output / "selected_configurations.csv", index=False,
        )
        if ranked:
            pd.concat([audit for item in ranked for audit in item[2]], ignore_index=True).to_csv(
                output / "development_oof_predictions.csv", index=False,
            )

        random_split = [stratified_development_split(target)]
        gap_folds = {gap: contiguous_folds(target, gap=gap) for gap in EXPERIMENT["evaluation"]["gap_rows"]}
        for config, _, _ in ranked:
            if config.model == "dummy":
                continue
            for gap, partitions in gap_folds.items():
                start = len(all_rows)
                run(config, partitions, "gap", gap=gap)
                gap_rows.extend(all_rows[start:])
            start = len(all_rows)
            run(config, random_split, "stratified")
            random_rows.extend(all_rows[start:])
        pd.DataFrame(gap_rows).to_csv(output / "gap_sensitivity.csv", index=False)
        pd.DataFrame(random_rows).to_csv(output / "random_split_comparison.csv", index=False)

    all_fits = pd.DataFrame(all_rows)
    all_fits.reindex(columns=[
        "stage", "config_id", "model", "features", "weighted", "hyperparameters",
        "fold", "gap_rows", "training_size", "validation_size", "status", "error",
        "training_seconds", "inference_seconds",
    ]).to_csv(output / "training_times.csv", index=False)
    failed = int(all_fits["status"].eq("failed").sum())
    print(f"{len(all_fits) - failed} successful, {failed} failed. Results: {output}", flush=True)
    return failed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--smoke", action="store_true", help="Run four quick checks in a separate folder.")
    args = parser.parse_args()
    output = ROOT / "results" / "metrics"
    if args.smoke:
        output /= "phase6_smoke"
    with threadpool_limits(limits=EXPERIMENT["cpu_threads"]):
        failed = run_experiments(output, smoke=args.smoke)
    return int(failed > 0)


if __name__ == "__main__":
    raise SystemExit(main())
