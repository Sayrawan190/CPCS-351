"""Audit Phase 6, freeze a development threshold, and score the reserved holdout."""

import argparse
import hashlib
from importlib.metadata import version
import json
import platform
from time import perf_counter

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import (
    average_precision_score, balanced_accuracy_score, confusion_matrix, fbeta_score,
    precision_recall_fscore_support, roc_auc_score,
)

from src.data_split import BLOCK_SIZE, DATASET_SIZE, DEVELOPMENT_SIZE, contiguous_folds
from src.models import EXPERIMENT
from src.predict import CONFIG_PATH, MODEL_PATH, ROOT, UNITS, classify_scores
from src.preprocessing import ORIGINAL_FEATURES, RAW_CSV, extract_target, load_dataset, select_features
from src.train import METRICS as CLASSIFIER_METRICS
from src.train import Configuration, calculate_metrics, make_pipeline


METRICS = ROOT / "results" / "metrics"
THRESHOLDS = np.arange(1, 100) / 100
PHASE6_COUNTS = {
    "baseline_fold_results": 52, "baseline_summary": 13, "tuning_results": 88,
    "selected_configurations": 4, "gap_sensitivity": 24, "random_split_comparison": 3,
    "training_times": 167, "development_oof_predictions": 32_000,
}


def _verify(condition, message):
    if not condition:
        raise ValueError(message)


def _development_only(oof, *, complete=False):
    rows = oof["original_row"]
    _verify(rows.between(1, DEVELOPMENT_SIZE).all(), "Threshold inputs must be development rows.")
    if complete:
        _verify(np.array_equal(np.sort(rows), np.arange(1, DEVELOPMENT_SIZE + 1)),
                "Each development row must occur exactly once per configuration.")
    _verify((oof["fold"] == (rows - 1) // BLOCK_SIZE + 1).all(), "OOF fold and row disagree.")


def audit_phase6(development):
    tables = {name: pd.read_csv(METRICS / f"{name}.csv") for name in PHASE6_COUNTS}
    for name, count in PHASE6_COUNTS.items():
        _verify(len(tables[name]) == count, f"Unexpected row count in {name}.")
        if "status" in tables[name]:
            _verify(tables[name]["status"].eq("success").all(), f"Unsuccessful fits in {name}.")

    targets = extract_target(development)
    folds = contiguous_folds(targets)
    _verify(all(np.intersect1d(train, val).size == 0 and train.max() < DEVELOPMENT_SIZE
                and val.max() < DEVELOPMENT_SIZE for train, val in folds), "Invalid development folds.")
    fold_results = pd.concat([tables["baseline_fold_results"], tables["tuning_results"]])
    for fold, (train, val) in enumerate(folds, start=1):
        records = fold_results.loc[fold_results.fold.eq(fold)]
        _verify(records["training_size"].eq(len(train)).all()
                and records["validation_size"].eq(len(val)).all()
                and records["training_failures"].eq(targets.iloc[train].sum()).all()
                and records["validation_failures"].eq(targets.iloc[val].sum()).all(),
                "Phase 6 training or validation counts disagree with the development split.")
    winners = (fold_results.groupby(["model", "config_id"], as_index=False)
               .agg(ap=("average_precision", "mean"), f1=("failure_f1", "mean"))
               .sort_values(["ap", "f1", "config_id"], ascending=[False, False, True])
               .drop_duplicates("model"))
    selected = tables["selected_configurations"].sort_values("ap_rank")
    _verify(winners["config_id"].tolist() == selected["config_id"].tolist(), "Phase 6 ranking mismatch.")
    oof = tables["development_oof_predictions"]
    _verify(set(oof["config_id"]) == set(selected["config_id"]), "Unexpected OOF configurations.")
    development_metrics = []
    for row in selected.itertuples(index=False):
        model_predictions = oof.loc[oof["config_id"].eq(row.config_id)].sort_values("original_row")
        _development_only(model_predictions, complete=True)
        _verify(np.array_equal(model_predictions["UDI"], development["UDI"])
                and np.array_equal(model_predictions["true_label"], targets), "OOF audit labels disagree.")
        saved = fold_results.loc[fold_results["config_id"].eq(row.config_id)].set_index("fold")
        for field in ("model", "features", "weighted", "hyperparameters"):
            _verify(saved[field].eq(getattr(row, field)).all(), f"Selected {field} disagrees with fold CSV.")
        calculated = []
        for fold, block in model_predictions.groupby("fold"):
            metrics = calculate_metrics(block.true_label, block.predicted_label, block.score)
            _verify(all(np.isclose(value, saved.loc[fold, name]) for name, value in metrics.items()),
                    f"OOF metrics disagree for {row.config_id} fold {fold}.")
            calculated.append(metrics)
        per_fold = pd.DataFrame(calculated)
        for name in CLASSIFIER_METRICS:
            _verify(np.isclose(per_fold[name].mean(), getattr(row, f"{name}_mean"))
                    and np.isclose(per_fold[name].std(), getattr(row, f"{name}_std")),
                    f"Selected mean or standard deviation differs for {name}.")
        pooled = calculate_metrics(model_predictions.true_label, model_predictions.predicted_label,
                                   model_predictions.score)
        development_metrics.append({"config_id": row.config_id, "model": row.model,
                                    "scope": "pooled", **pooled})
        development_metrics.append({"config_id": row.config_id, "model": row.model,
                                    "scope": "fold_mean", **per_fold.mean().to_dict()})
    return selected, oof, pd.DataFrame(development_metrics)


def threshold_metrics(labels, scores, threshold):
    predicted = classify_scores(scores, threshold)
    tn, fp, fn, tp = confusion_matrix(labels, predicted, labels=[0, 1]).ravel()
    precision, recall, f1, _ = precision_recall_fscore_support(
        labels, predicted, average="binary", zero_division=0,
    )
    return {
        "threshold": threshold, "precision": precision, "recall": recall, "f1": f1,
        "f2": fbeta_score(labels, predicted, beta=2, zero_division=0),
        "balanced_accuracy": balanced_accuracy_score(labels, predicted),
        "tp": tp, "tn": tn, "fp": fp, "fn": fn, "predicted_positive_rate": predicted.mean(),
    }


def analyze_thresholds(oof):
    """Use only one selected Random Forest's development probabilities."""
    _development_only(oof, complete=True)
    _verify(oof["config_id"].nunique() == 1 and oof["model"].eq("random_forest").all()
            and oof["score"].between(0, 1).all(), "Expected one Random Forest probability series.")
    groups = [("pooled", oof), *((f"fold_{fold}", block) for fold, block in oof.groupby("fold"))]
    return pd.DataFrame([
        {"scope": scope, **threshold_metrics(block.true_label, block.score, threshold)}
        for scope, block in groups for threshold in THRESHOLDS
    ])


def compare_thresholds(analysis):
    pooled = analysis.loc[analysis["scope"].eq("pooled")]
    recall_target = pooled.loc[pooled.recall.ge(0.80)]
    options = {"default": 0.50}
    for label, metric, candidates in (
        ("max_f1", "f1", pooled), ("max_f2", "f2", pooled),
        ("precision_at_recall_80", "precision", recall_target),
    ):
        if not candidates.empty:
            keys = list(dict.fromkeys([metric, "recall", "precision", "threshold"]))
            options[label] = candidates.sort_values(keys, ascending=False).iloc[0].threshold
    return pd.concat([analysis.loc[analysis.threshold.eq(value)].assign(option=name)
                      for name, value in options.items()], ignore_index=True)


def freeze_configuration(development):
    selected, oof, audit = audit_phase6(development)
    winner = selected.iloc[0]
    _verify(winner.model == "random_forest" and winner.features == "engineered",
            "Unexpected winner in the verified Phase 6 ranking.")
    analysis = analyze_thresholds(oof.loc[oof.config_id.eq(winner.config_id)])
    comparison = compare_thresholds(analysis)
    threshold = float(comparison.loc[comparison.option.eq("max_f2"), "threshold"].iloc[0])
    candidate = Configuration(winner.config_id, winner.model, engineered=True,
                              weighted=bool(winner.weighted), overrides=json.loads(winner.hyperparameters))
    estimator = make_pipeline(candidate, extract_target(development)).named_steps["classifier"]
    inputs = select_features(development)
    configuration = {
        "schema_version": 1, "model": winner.model, "configuration_id": winner.config_id,
        "hyperparameters": estimator.get_params(), "weighted": bool(winner.weighted),
        "input_features": [{"name": name, "unit": unit} for name, unit in zip(ORIGINAL_FEATURES, UNITS)],
        "engineered_features": {
            "Temperature difference [K]": "round(Process temperature [K] - Air temperature [K], 1)",
            "Mechanical power [W]": "Torque [Nm] * (2 * pi * Rotational speed [rpm] / 60)",
        },
        "preprocessing": {"feature_selector": "src.preprocessing.select_features",
                          "type": "one-hot; unseen category ignored by encoder", "numeric": "passthrough"},
        "threshold": threshold,
        "criterion": "Maximum pooled development OOF F2; ties use recall, precision, higher threshold.",
        "decision_rule": "Positive when score >= threshold; score is uncalibrated.",
        "training_partition": {"first_row": 1, "last_row": DEVELOPMENT_SIZE, "rows": DEVELOPMENT_SIZE},
        "random_seed": EXPERIMENT["random_seeds"]["estimators"],
        "dataset_sha256": EXPERIMENT["dataset_sha256"],
        "package_versions": {"python": platform.python_version(), **{
            name: version(name) for name in ("numpy", "pandas", "scikit-learn", "joblib", "xgboost", "matplotlib")
        }},
        "product_types": sorted(inputs["Type"].unique().tolist()),
        "development_ranges": {column: [float(inputs[column].min()), float(inputs[column].max())]
                               for column in ORIGINAL_FEATURES[1:]},
    }
    with CONFIG_PATH.open("x", encoding="utf-8") as file:
        json.dump(configuration, file, indent=2)
        file.write("\n")
    analysis.to_csv(METRICS / "threshold_analysis.csv", index=False)
    comparison.to_csv(METRICS / "threshold_comparison.csv", index=False)
    audit.to_csv(METRICS / "development_metrics_audit.csv", index=False)
    print(f"Verified Phase 6 exports and froze Random Forest threshold {threshold:.2f}.")


def fit_and_export(development, configuration, path=MODEL_PATH):
    """Fit on the frozen development partition and verify joblib round-trip scores."""
    _verify(len(development) == configuration["training_partition"]["rows"],
            "Fit requires exactly the frozen training partition.")
    candidate = Configuration(configuration["configuration_id"], configuration["model"],
                              engineered=True, weighted=configuration["weighted"],
                              overrides=configuration["hyperparameters"])
    target = extract_target(development)
    pipeline = make_pipeline(candidate, target)
    start = perf_counter()
    pipeline.fit(development, target)
    fit_seconds = perf_counter() - start
    probe = select_features(development.iloc[:16])
    before = pipeline.predict_proba(probe)
    with path.open("xb") as file:
        joblib.dump(pipeline, file, compress=3)
    reloaded = joblib.load(path)
    np.testing.assert_array_equal(reloaded.predict_proba(probe), before)
    return reloaded, fit_seconds


def score_holdout(development, configuration):
    predictions_path = METRICS / "final_holdout_predictions.csv"
    metrics_path = METRICS / "final_holdout_metrics.csv"
    if MODEL_PATH.exists() or predictions_path.exists() or metrics_path.exists():
        raise FileExistsError("Final model or holdout outputs exist. Use the figures stage for charts.")
    pipeline, fit_seconds = fit_and_export(development, configuration)
    # This is the first stage that parses held-out observations.
    holdout = load_dataset().iloc[DEVELOPMENT_SIZE:DATASET_SIZE]
    labels = extract_target(holdout)
    _verify(labels.value_counts().to_dict() == {0: 1961, 1: 39}, "Unexpected holdout composition.")
    inputs = select_features(holdout)
    start = perf_counter()
    scores = pipeline.predict_proba(inputs)[:, 1]
    inference_seconds = perf_counter() - start

    audit = select_features(holdout, engineered=True).assign(
        original_row=np.arange(DEVELOPMENT_SIZE + 1, DATASET_SIZE + 1),
        UDI=holdout.UDI, true_label=labels, score=scores,
    )
    summary = []
    errors = []
    for name, threshold in (("default", 0.50), ("deployment", configuration["threshold"])):
        predicted = classify_scores(scores, threshold)
        metrics = threshold_metrics(labels, scores, threshold)
        tn, fp, fn, tp = (metrics[key] for key in ("tn", "fp", "fn", "tp"))
        summary.append({
            "decision": name, **metrics, "accuracy": (tn + tp) / len(labels),
            "average_precision": average_precision_score(labels, scores),
            "roc_auc": roc_auc_score(labels, scores),
            "specificity": tn / (tn + fp), "false_positive_rate": fp / (tn + fp),
            "false_negative_rate": fn / (fn + tp), "inference_seconds": inference_seconds,
            "fit_seconds": fit_seconds, "records": len(labels), "failures": int(labels.sum()),
        })
        audit[f"prediction_{name}"] = predicted
        for error, mask in (("false_positive", labels.eq(0) & (predicted == 1)),
                            ("false_negative", labels.eq(1) & (predicted == 0))):
            subset = audit.loc[mask]
            for column in select_features(holdout, engineered=True).columns[1:]:
                errors.append({"decision": name, "error": error, "measurement": column,
                               "count": len(subset), "mean": subset[column].mean(),
                               "median": subset[column].median(), "min": subset[column].min(),
                               "max": subset[column].max()})
    audit.to_csv(predictions_path, index=False)
    pd.DataFrame(summary).to_csv(metrics_path, index=False)
    pd.DataFrame(errors).to_csv(METRICS / "holdout_error_summary.csv", index=False)
    importance = pd.DataFrame({
        "feature": pipeline.named_steps["preprocessing"].get_feature_names_out(),
        "impurity_importance": pipeline.named_steps["classifier"].feature_importances_,
    }).sort_values("impurity_importance", ascending=False)
    importance.to_csv(METRICS / "final_feature_importance.csv", index=False)
    print(f"Exported {MODEL_PATH.name} and scored the reserved 2,000 rows.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", choices=("freeze", "score", "figures"))
    args = parser.parse_args()
    if args.stage == "figures":
        from src.evaluation_figures import make_figures
        make_figures()
        return
    checksum = hashlib.sha256(RAW_CSV.read_bytes()).hexdigest()
    _verify(checksum == EXPERIMENT["dataset_sha256"], "Raw CSV checksum mismatch.")
    development = load_dataset(nrows=DEVELOPMENT_SIZE)
    if args.stage == "freeze":
        freeze_configuration(development)
    else:
        configuration = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
        _verify(checksum == configuration["dataset_sha256"], "Frozen CSV checksum mismatch.")
        score_holdout(development, configuration)


if __name__ == "__main__":
    main()
