"""Draw Phase 7 figures from saved development and holdout outputs."""

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.metrics import average_precision_score, precision_recall_curve, roc_curve

from src.eda import save_figure
from src.evaluate import METRICS


NAMES = {"random_forest": "Random Forest", "xgboost": "XGBoost",
         "svm": "RBF SVM", "dummy": "Dummy"}
COLORS = ("#245d79", "#a64129", "#427451", "#725890")


def _read(name):
    return pd.read_csv(METRICS / f"{name}.csv")


def _figure(title, *, size=(8, 4.8)):
    fig, ax = plt.subplots(figsize=size, layout="constrained")
    ax.set_title(title, loc="left", weight="bold", pad=12)
    ax.spines[["top", "right"]].set_visible(False)
    ax.set_axisbelow(True)
    ax.grid(axis="y", alpha=0.17)
    return fig, ax


def _grouped_bars(frame, columns, labels, title, filename):
    fig, ax = _figure(title)
    x = np.arange(len(frame))
    width = 0.75 / len(columns)
    for j, (column, label) in enumerate(zip(columns, labels)):
        bars = ax.bar(x + (j - (len(columns) - 1) / 2) * width, frame[column], width,
                      color=COLORS[j], label=label)
        ax.bar_label(bars, fmt="%.2f", padding=3, fontsize=8)
    ax.set_xticks(x, frame.model.map(NAMES))
    ax.set(ylim=(0, 1.14), ylabel="Mean across four development folds")
    ax.legend(loc="upper center", ncols=len(columns), frameon=False)
    save_figure(fig, filename)


def _pr_plot(data, title, filename, points):
    fig, ax = _figure(title)
    precision, recall, _ = precision_recall_curve(data.true_label, data.score)
    ap = average_precision_score(data.true_label, data.score)
    prevalence = data.true_label.mean()
    ax.step(recall, precision, where="post", color=COLORS[0], label=f"Random Forest · AP {ap:.3f}")
    ax.axhline(prevalence, linestyle="--", color="#5e6570", label=f"Failure share {prevalence:.2%}")
    for row in points.itertuples():
        ax.scatter(row.recall, row.precision, color=COLORS[1] if row.threshold < .50 else COLORS[2],
                   zorder=3, label=f"Threshold {row.threshold:.2f}")
    ax.set(xlabel="Failure recall", ylabel="Failure precision", xlim=(0, 1.02), ylim=(0, 1.04))
    ax.legend(frameon=False)
    save_figure(fig, filename)


def _confusion(row, label):
    fig, ax = _figure(f"Internal holdout · {label} threshold ({row.threshold:.2f})", size=(6, 4.8))
    matrix = np.array([[row.tn, row.fp], [row.fn, row.tp]])
    ax.imshow(np.log1p(matrix), cmap="Blues", vmin=0, vmax=np.log1p(2000))
    for (i, j), value in np.ndenumerate(matrix):
        ax.text(j, i, f"{value:,}", ha="center", va="center", fontsize=17,
                color="white" if value > 250 else "#183348")
    ax.set_xticks([0, 1], ["Normal", "Failure"])
    ax.set_yticks([0, 1], ["Normal", "Failure"])
    ax.set(xlabel="Predicted status", ylabel="Recorded status")
    ax.grid(False)
    save_figure(fig, f"holdout_confusion_{row.decision}.png")


def make_figures():
    selected = _read("selected_configurations")
    holdout = _read("final_holdout_metrics")
    holdout_rows = _read("final_holdout_predictions")
    threshold = holdout.loc[holdout.decision.eq("deployment"), "threshold"].item()
    analysis = _read("threshold_analysis").query("scope == 'pooled'")
    comparison = _read("threshold_comparison").query("scope == 'pooled'")
    development = _read("development_oof_predictions").query("model == 'random_forest'")
    _grouped_bars(selected, ["accuracy_mean", "balanced_accuracy_mean", "roc_auc_mean"],
                  ["Accuracy", "Balanced accuracy", "ROC-AUC"], "Development · model comparison",
                  "development_model_comparison.png")

    fig, ax = _figure("Development · average precision by model")
    x = np.arange(len(selected))
    ax.errorbar(x, selected.average_precision_mean, yerr=selected.average_precision_std,
                color=COLORS[0], fmt="o", capsize=6, markersize=8, label="Mean ± fold SD")
    ax.set_xticks(x, selected.model.map(NAMES))
    ax.set(ylim=(0, 1), ylabel="Average precision")
    ax.legend(frameon=False)
    save_figure(fig, "development_ap_with_sd.png")
    _grouped_bars(selected, ["failure_precision_mean", "failure_recall_mean", "failure_f1_mean"],
                  ["Precision", "Recall", "F1"], "Development · failure metrics at default decisions",
                  "development_precision_recall_f1.png")

    fig, ax = _figure("Development · sensitivity to row gaps")
    gaps = _read("gap_sensitivity").groupby(["model", "gap_rows"]).average_precision.mean()
    for j, row in enumerate(selected.query("model != 'dummy'").itertuples()):
        ax.plot([0, 100, 500], [row.average_precision_mean, *gaps.loc[row.model].tolist()],
                "o-", color=COLORS[j], label=NAMES[row.model])
    ax.set(xlabel="Gap in file rows at each boundary", ylabel="Mean fold average precision",
           xticks=[0, 100, 500], ylim=(.4, .95))
    ax.legend(frameon=False)
    save_figure(fig, "development_gap_sensitivity.png")

    fig, ax = _figure("Development · pooled Random Forest threshold sweep")
    for column, color in zip(["precision", "recall", "f1", "f2"], COLORS):
        ax.plot(analysis.threshold, analysis[column], label=column.upper() if column.startswith("f") else column.title(),
                color=color, linewidth=1.7)
    ax.axvline(threshold, linestyle="--", color="#2d3338", label=f"Frozen threshold {threshold:.2f}")
    ax.set(xlabel="Failure score threshold", ylabel="Metric", ylim=(0, 1.03))
    ax.legend(frameon=False, ncols=2)
    save_figure(fig, "development_threshold_sweep.png")
    _pr_plot(development, "Development · pooled Random Forest precision–recall",
             "development_precision_recall_curve.png", comparison.query("option in ['default', 'max_f2']"))

    for row in holdout.itertuples():
        _confusion(row, "Frozen" if row.decision == "deployment" else "Default")
    fig, ax = _figure("Internal holdout · Random Forest ROC")
    fpr, tpr, _ = roc_curve(holdout_rows.true_label, holdout_rows.score)
    ax.plot(fpr, tpr, color=COLORS[0], label=f"ROC-AUC {holdout.roc_auc.iloc[0]:.3f}")
    ax.plot([0, 1], [0, 1], "--", color="#606872", label="Chance")
    for row in holdout.itertuples():
        ax.scatter(row.false_positive_rate, row.recall, zorder=3, label=f"Threshold {row.threshold:.2f}")
    ax.set(xlabel="False positive rate", ylabel="True positive rate", xlim=(0, 1.02), ylim=(0, 1.04))
    ax.legend(frameon=False, loc="lower right")
    save_figure(fig, "holdout_roc_curve.png")
    _pr_plot(holdout_rows, "Internal holdout · Random Forest precision–recall",
             "holdout_precision_recall_curve.png", holdout)

    importance = _read("final_feature_importance").sort_values("impurity_importance")
    fig, ax = _figure("Development-trained forest · impurity importance", size=(8, 5))
    bars = ax.barh(importance.feature, importance.impurity_importance, color=COLORS[0])
    ax.bar_label(bars, fmt="%.3f", padding=3, fontsize=8)
    ax.set(xlabel="Share of total impurity reduction", xlim=(0, importance.impurity_importance.max() * 1.22))
    ax.grid(False)
    save_figure(fig, "random_forest_feature_importance.png")

    fig, ax = _figure("Development · fit and inference time")
    x = np.arange(len(selected))
    ax.bar(x - .18, selected.training_seconds_mean, .36, color=COLORS[0], label="Fit")
    ax.bar(x + .18, selected.inference_seconds_mean, .36, color=COLORS[1], label="Inference")
    ax.set_xticks(x, selected.model.map(NAMES))
    ax.set(ylabel="Mean seconds per fold (log scale)", yscale="log")
    ax.legend(frameon=False)
    save_figure(fig, "development_timing_comparison.png")
    print("Wrote 12 Phase 7 figures at 220 DPI.")
