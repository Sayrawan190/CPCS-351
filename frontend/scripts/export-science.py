"""Publish only aggregate chart data from the verified scientific exports."""

import csv
import hashlib
import json
from pathlib import Path
from statistics import mean

from sklearn.metrics import precision_recall_curve, roc_curve

ROOT = Path(__file__).resolve().parents[2]
SOURCES = ROOT / "results/metrics"
HASHES = dict(
    line.split("  ", 1)[::-1]
    for line in (ROOT / "docs/scientific_checksums.sha256").read_text().splitlines()
)


def rows(name):
    path = SOURCES / f"{name}.csv"
    if hashlib.sha256(path.read_bytes()).hexdigest() != HASHES[path.relative_to(ROOT).as_posix()]:
        raise ValueError(f"Protected export does not match its checksum: {name}")
    with path.open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))


def render():
    predictions = rows("final_holdout_predictions")
    labels = [int(row["true_label"]) for row in predictions]
    scores = [float(row["score"]) for row in predictions]
    precision, recall, _ = precision_recall_curve(labels, scores)
    fpr, tpr, _ = roc_curve(labels, scores)

    gap_rows = rows("gap_sensitivity")
    stratified = rows("random_split_comparison")
    sensitivity = []
    for model in sorted({row["model"] for row in stratified}):
        split = next(row for row in stratified if row["model"] == model)
        sensitivity.append({
            "model": model,
            "gap100": mean(float(row["average_precision"]) for row in gap_rows
                           if row["model"] == model and row["gap_rows"] == "100"),
            "gap500": mean(float(row["average_precision"]) for row in gap_rows
                           if row["model"] == model and row["gap_rows"] == "500"),
            "stratified": float(split["average_precision"]),
        })

    output = {
        "pr": [{"x": float(x), "y": float(y)} for x, y in zip(recall[::-1], precision[::-1], strict=True)],
        "roc": [{"x": float(x), "y": float(y)} for x, y in zip(fpr, tpr, strict=True)],
        "importance": [{"feature": row["feature"], "value": float(row["impurity_importance"])}
                       for row in rows("final_feature_importance")],
        "sensitivity": sensitivity,
        "speedTorqueCorrelation": float(next(row["Torque [Nm]"] for row in rows("correlations")
                                             if row["measurement"] == "Rotational speed [rpm]")),
        "bands": [{"measurement": row["measurement"], "band": row["band"],
                   "records": int(row["records"]), "rate": float(row["failure_rate"])}
                  for row in rows("failure_by_measurement_band")
                  if row["measurement"] in {"Tool wear [min]", "Temperature difference [K]"}],
        "errors": [{"error": row["error"], "measurement": row["measurement"], "median": float(row["median"])}
                   for row in rows("holdout_error_summary") if row["decision"] == "deployment"
                   and row["measurement"] in {"Tool wear [min]", "Mechanical power [W]"} and row["median"]],
    }
    return json.dumps(output, separators=(",", ":"), allow_nan=False) + "\n"


def main():
    destination = ROOT / "frontend/src/features/science/holdout.generated.json"
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(render(), encoding="utf-8")


if __name__ == "__main__":
    main()
