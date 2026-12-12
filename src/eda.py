"""Generate PredictAI Phase 3 tables and figures from the original UCI CSV."""

from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.ticker import PercentFormatter


ROOT = Path(__file__).resolve().parents[1]
RAW_CSV = ROOT / "data" / "raw" / "ai4i2020.csv"
FIGURES = ROOT / "results" / "figures"
METRICS = ROOT / "results" / "metrics"
AIR = "Air temperature [K]"
PROCESS = "Process temperature [K]"
SPEED = "Rotational speed [rpm]"
TORQUE = "Torque [Nm]"
WEAR = "Tool wear [min]"
TARGET = "Machine failure"
GAP = "Temperature difference [K]"
POWER = "Mechanical power [W]"
NUMERIC = [AIR, PROCESS, SPEED, TORQUE, WEAR]
CANDIDATES = ["Type", *NUMERIC]
LABELS = ["Air temp.", "Process temp.", "Speed", "Torque", "Wear", "Failure"]
COLORS = ["#226783", "#a54127"]
CLASSES = ["Normal", "Failure"]
DESCRIPTIONS = {
    "UDI": "Sequential record identifier",
    "Product ID": "Product quality prefix and serial identifier",
    "Type": "Product quality category (L, M, H)",
    AIR: "Ambient air temperature in kelvin",
    PROCESS: "Operating process temperature in kelvin",
    SPEED: "Tool rotation in revolutions per minute",
    TORQUE: "Turning moment in newton-metres",
    WEAR: "Accumulated tool wear in minutes",
    TARGET: "Recorded binary failure outcome",
    "TWF": "Tool wear failure flag",
    "HDF": "Heat dissipation failure flag",
    "PWF": "Power failure flag",
    "OSF": "Overstrain failure flag",
    "RNF": "Random failure flag",
}


def failure_rates(frame, group):
    """Return group sizes, failure counts, and within-group failure fractions."""
    return frame.groupby(group, observed=True)[TARGET].agg(
        records="size", failures="sum", failure_rate="mean"
    )


def save_figure(fig, filename):
    fig.savefig(FIGURES / filename, dpi=220, facecolor="white")
    plt.close(fig)


def plot_classes(classes, by_type):
    fig, (left, right) = plt.subplots(1, 2, figsize=(10, 4), layout="constrained")
    left.bar_label(left.bar(CLASSES, classes["records"], color=COLORS), fmt="{:,.0f}")
    left.set(ylim=(0, 11_000), ylabel="Records", title="Machine failure class counts")
    bars = right.bar(by_type.index, by_type["failure_rate"], color=COLORS[0])
    right.bar_label(bars, labels=[f"{rate:.2%}" for rate in by_type["failure_rate"]])
    right.yaxis.set_major_formatter(PercentFormatter(1))
    right.set(ylim=(0, 0.065), xlabel="Product type", title="Failure rate within each type")
    save_figure(fig, "class_balance_and_type.png")


def plot_distributions(frame):
    fig, axes = plt.subplots(2, 3, figsize=(13, 7), layout="constrained")
    for column, axis in zip(NUMERIC, axes.flat):
        axis.hist(frame[column], bins=30, color=COLORS[0])
        axis.set(xlabel=column, ylabel="Records")
    axes.flat[-1].set_visible(False)
    fig.suptitle("Operational measurements")
    save_figure(fig, "numerical_distributions.png")

    fig, axes = plt.subplots(3, 3, figsize=(13, 10), layout="constrained")
    for column, axis in zip([*NUMERIC, GAP, POWER], axes.flat):
        # Use common bin edges and normalize each class separately for comparison.
        bins = np.histogram_bin_edges(frame[column], bins=30)
        for label, name, color in zip((0, 1), CLASSES, COLORS):
            axis.hist(frame.loc[frame[TARGET] == label, column], bins=bins,
                      density=True, histtype="step", linewidth=1.8, color=color, label=name)
        axis.set(xlabel=column, ylabel="Density")
    axes.flat[-2].set_visible(False)
    axes.flat[-1].set_visible(False)
    axes.flat[0].legend()
    fig.suptitle("Measurements and exploratory derived values by failure class")
    save_figure(fig, "distributions_by_failure.png")

    fig, axes = plt.subplots(2, 3, figsize=(13, 7), layout="constrained")
    for column, axis in zip(NUMERIC, axes.flat):
        values = [frame.loc[frame[TARGET] == label, column] for label in (0, 1)]
        boxes = axis.boxplot(values, tick_labels=CLASSES, patch_artist=True,
                             flierprops={"markersize": 2, "alpha": 0.45})
        for box, color in zip(boxes["boxes"], COLORS):
            box.set(facecolor=color, alpha=0.45)
        axis.set(ylabel=column)
    axes.flat[-1].set_visible(False)
    fig.suptitle("Operational measurements by class (1.5 × IQR whiskers per class)")
    save_figure(fig, "boxplots_by_failure.png")


def plot_relationships(frame, correlations, binned_rates):
    fig, axis = plt.subplots(figsize=(8, 6), layout="constrained")
    heatmap = axis.imshow(correlations, cmap="RdBu_r", vmin=-1, vmax=1)
    axis.set_xticks(range(len(LABELS)), LABELS, rotation=35, ha="right")
    axis.set_yticks(range(len(LABELS)), LABELS)
    for (row, col), value in np.ndenumerate(correlations.to_numpy()):
        color = "white" if abs(value) > 0.65 else "#17232d"
        axis.text(col, row, f"{value:.2f}", ha="center", va="center", color=color)
    fig.colorbar(heatmap, ax=axis, label="Pearson correlation")
    axis.set_title("Operational measurements and machine failure")
    save_figure(fig, "correlation_matrix.png")

    fig, axis = plt.subplots(figsize=(8, 5), layout="constrained")
    for label, name, color, opacity in zip((0, 1), CLASSES, COLORS, (0.20, 0.65)):
        rows = frame.loc[frame[TARGET] == label]
        axis.scatter(rows[SPEED], rows[TORQUE], s=10, alpha=opacity, color=color, label=name)
    axis.set(xlabel=SPEED, ylabel=TORQUE, title="Torque and rotational speed by failure class")
    axis.legend()
    save_figure(fig, "speed_and_torque.png")

    fig, axes = plt.subplots(1, 3, figsize=(15, 5), layout="constrained", sharey=True)
    for (column, rates), axis in zip(binned_rates.items(), axes):
        bars = axis.bar(rates.index.astype(str), rates["failure_rate"], color=COLORS[1])
        axis.bar_label(bars, labels=[f"n={count:,}" for count in rates["records"]], fontsize=8)
        axis.tick_params(axis="x", labelrotation=45, labelsize=8)
        axis.yaxis.set_major_formatter(PercentFormatter(1))
        axis.set(xlabel=column, title=f"Failure rate by {column.split(' [')[0].lower()}")
        axis.margins(y=0.20)
    axes[0].set_ylabel("Failure rate")
    fig.suptitle("Failure rates in exploratory measurement bands")
    save_figure(fig, "failure_rates_by_measurement.png")


def analyze_row_order(raw, frame):
    # Keep the CSV order and use UDI only to verify and label that order.
    udi = raw["UDI"]
    ordered_columns = [*NUMERIC, GAP, POWER, TARGET]
    sequence = frame[ordered_columns]
    autocorrelations = pd.DataFrame({
        lag: sequence.apply(lambda column: column.autocorr(lag))
        for lag in (1, 10, 100, 1000)
    }).rename_axis(index="measurement", columns="row_lag")
    autocorrelations.to_csv(METRICS / "row_lag_correlations.csv")

    blocks = frame.assign(block=np.arange(len(frame)) // 1000 + 1)
    block_stats = failure_rates(blocks, "block").join(
        blocks.groupby("block")[[AIR, PROCESS, WEAR]].mean().add_suffix(" mean")
    )
    block_stats.insert(0, "last_UDI", udi.groupby(blocks["block"]).max())
    block_stats.insert(0, "first_UDI", udi.groupby(blocks["block"]).min())
    block_stats.to_csv(METRICS / "row_blocks.csv")
    wear_drop = frame[WEAR].diff().lt(0)
    previous_failure = frame[TARGET].shift()
    pd.Series({
        "UDI strictly increasing": bool(udi.is_unique and udi.is_monotonic_increasing),
        "UDI increments by one": bool(udi.diff().iloc[1:].eq(1).all()),
        "tool wear decreases between rows": int(wear_drop.sum()),
        "consecutive pairs with two failures": int((previous_failure.eq(1) & frame[TARGET].eq(1)).sum()),
        "records following a failure": int(previous_failure.eq(1).sum()),
    }, name="value").to_csv(METRICS / "row_order_checks.csv", index_label="check")

    fig, axes = plt.subplots(3, 1, figsize=(12, 8), layout="constrained")
    for column, color in zip([AIR, PROCESS], COLORS):
        axes[0].plot(udi, frame[column], linewidth=0.75, color=color, label=column)
    axes[0].set(ylabel="Temperature [K]", title="Temperatures across original rows")
    axes[0].legend(loc="upper right")
    axes[1].plot(udi, frame[WEAR], linewidth=0.65, color=COLORS[0])
    axes[1].set(ylabel=WEAR, title="Tool wear across original rows")
    midpoint = (block_stats["first_UDI"] + block_stats["last_UDI"]) / 2
    axes[2].bar(midpoint, block_stats["failure_rate"], width=850, color=COLORS[1])
    axes[2].axhline(frame[TARGET].mean(), color="#17232d", linestyle="--", label="Overall rate")
    axes[2].yaxis.set_major_formatter(PercentFormatter(1))
    axes[2].set(ylabel="Failure rate", title="Failure rate in each 1,000-row block")
    axes[2].legend()
    for axis in axes:
        axis.set(xlim=(1, len(frame)))
    axes[2].set_xlabel("UDI (original row order)")
    save_figure(fig, "row_order.png")


def main():
    """Read the dataset, calculate descriptive statistics, and save the outputs."""
    METRICS.mkdir(parents=True, exist_ok=True)
    FIGURES.mkdir(parents=True, exist_ok=True)
    plt.rcParams.update({"font.size": 10, "axes.spines.top": False, "axes.spines.right": False})
    raw = pd.read_csv(RAW_CSV)
    frame = raw[[*CANDIDATES, TARGET]].copy()
    # These two values exist only in memory and in the EDA summaries.
    frame[GAP] = (frame[PROCESS] - frame[AIR]).round(1)
    frame[POWER] = frame[TORQUE] * frame[SPEED] * (2 * np.pi / 60)

    pd.DataFrame({
        "description": pd.Series(DESCRIPTIONS),
        "dtype": raw.dtypes.astype(str),
        "missing": raw.isna().sum(),
    }).reindex(raw.columns).to_csv(METRICS / "dataset_columns.csv", index_label="column")
    pd.Series({
        "rows": raw.shape[0],
        "columns": raw.shape[1],
        "missing cells": int(raw.isna().sum().sum()),
        "duplicate full rows": int(raw.duplicated().sum()),
        "duplicate candidate input rows": int(frame[CANDIDATES].duplicated().sum()),
    }, name="value").to_csv(METRICS / "dataset_checks.csv", index_label="check")

    measures = [*NUMERIC, GAP, POWER]
    frame[measures].describe().T.to_csv(METRICS / "descriptive_statistics.csv", index_label="measurement")
    frame.groupby(TARGET)[measures].describe().stack(level=0).to_csv(
        METRICS / "statistics_by_failure.csv", index_label=[TARGET, "measurement"]
    )
    classes = frame[TARGET].value_counts().sort_index().to_frame("records")
    classes["share"] = classes["records"] / len(frame)
    classes.to_csv(METRICS / "target_distribution.csv")
    by_type = failure_rates(frame, "Type").reindex(["L", "M", "H"])
    by_type.to_csv(METRICS / "failure_by_type.csv")

    # Count values beyond the standard boxplot fences across all observations.
    values = frame[NUMERIC]
    quartiles = values.quantile([0.25, 0.75])
    q1, q3 = quartiles.loc[0.25], quartiles.loc[0.75]
    iqr = q3 - q1
    # Avoid counting values on a fence because of floating-point rounding.
    lower = (q1 - 1.5 * iqr).round(12)
    upper = (q3 + 1.5 * iqr).round(12)
    pd.DataFrame({
        "q1": q1, "q3": q3, "lower_fence": lower, "upper_fence": upper,
        "below_fence": values.lt(lower).sum(), "above_fence": values.gt(upper).sum(),
    }).to_csv(METRICS / "outlier_counts.csv", index_label="measurement")

    correlations = frame[[*NUMERIC, TARGET]].corr()
    correlations.to_csv(METRICS / "correlations.csv", index_label="measurement")
    bands = {
        WEAR: [-np.inf, 50, 100, 150, 200, np.inf],
        GAP: [-np.inf, 8.6, 9.5, 10.5, 11.5, np.inf],
        POWER: [-np.inf, 3500, 5000, 7000, 9000, np.inf],
    }
    binned_rates = {}
    for column, edges in bands.items():
        # Intervals include their lower edge. The cut points are descriptive.
        groups = pd.cut(frame[column], edges, right=False)
        binned_rates[column] = failure_rates(frame, groups)
    pd.concat(binned_rates, names=["measurement", "band"]).to_csv(
        METRICS / "failure_by_measurement_band.csv"
    )

    plot_classes(classes, by_type)
    plot_distributions(frame)
    plot_relationships(frame, correlations, binned_rates)
    analyze_row_order(raw, frame)
    print(f"Analyzed {len(raw):,} rows and {raw.shape[1]} original columns.")
    print(f"Saved figures in {FIGURES} and tables in {METRICS}.")


if __name__ == "__main__":
    main()
