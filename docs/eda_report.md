# PredictAI Phase 3 exploratory data analysis

## Data and class balance

The original UCI AI4I 2020 CSV contains **10,000 rows and 14 columns**. There are no missing cells, duplicate full rows, or duplicate combinations of the six candidate inputs. Pandas reads the two text fields as strings, three measurements as floating-point numbers, and the other nine columns as integers. [Column descriptions and types](../results/metrics/dataset_columns.csv) · [Data checks](../results/metrics/dataset_checks.csv)

There are **9,661 normal records (96.61%)** and **339 failure records (3.39%)**. A classifier that always predicts normal reaches **96.61% accuracy and 0% failure recall**. In later evaluation, report failure precision, recall, F1, average precision, and the confusion matrix. Precision reflects false alarms, and recall reflects missed failures. Compare average precision with the failure prevalence in the evaluated split. [Target distribution](../results/metrics/target_distribution.csv)

| Product type | Records | Failures | Failure rate |
| --- | ---: | ---: | ---: |
| L | 6,000 | 235 | 3.92% |
| M | 2,997 | 83 | 2.77% |
| H | 1,003 | 21 | 2.09% |

Type L has the highest observed rate. Type H has only 21 failures, so its estimated rate uses fewer positive observations. [Failure by type](../results/metrics/failure_by_type.csv)

## Measurements and failure

| Measurement | Observed range | Normal median | Failure median |
| --- | ---: | ---: | ---: |
| Air temperature | 295.3–304.5 K | 300.0 K | 301.6 K |
| Process temperature | 305.7–313.8 K | 310.0 K | 310.4 K |
| Rotational speed | 1,168–2,886 rpm | 1,507 rpm | 1,365 rpm |
| Torque | 3.8–76.6 Nm | 39.9 Nm | 53.7 Nm |
| Tool wear | 0–253 min | 107 min | 165 min |

- Torque and rotational speed have a strong inverse Pearson correlation (**−0.875**). Air and process temperature move together (**0.876**). Torque has the largest absolute linear correlation with failure among the five original numerical inputs (**0.191**), followed by tool wear (**0.105**). Correlation describes association. It cannot establish cause or capture every nonlinear pattern. [Correlation matrix](../results/figures/correlation_matrix.png) · [Speed and torque](../results/figures/speed_and_torque.png)
- Tool wear of at least **200 min** is associated with **15.36%** failures (123/801). Below 200 min, **2.35%** failed (216/9,199). The five band rates and their denominators are in the same table as the derived measurements. [Failure by measurement band](../results/metrics/failure_by_measurement_band.csv)
- Across all rows, the 1.5×IQR rule flags **418 high-speed values** above 1,895.5 rpm and **64 torque values** (24 below 12.8 Nm and 40 above 67.2 Nm). The other three operational measurements have zero flags under the pooled rule. The boxplots calculate their own fences within each class. An IQR flag marks an unusual value and needs domain review before any decision to remove it. [Outlier counts](../results/metrics/outlier_counts.csv) · [Boxplots by class](../results/figures/boxplots_by_failure.png)

[Overall descriptive statistics](../results/metrics/descriptive_statistics.csv) · [Statistics by failure class](../results/metrics/statistics_by_failure.csv)

### Derived measurements for future experiments

- **Temperature difference** is process temperature minus air temperature, rounded to 0.1 K to match the input precision. The difference ranges from **7.6 to 12.1 K**. Below **8.6 K**, **16.69%** failed (113/677). At or above 8.6 K, **2.42%** failed (226/9,323).
- **Mechanical power** in watts is torque in Nm multiplied by rotational speed in rpm and by `2π / 60`. All **31** rows below **3,500 W** and all **64** at or above **9,000 W** recorded failures. These small groups reflect the synthetic dataset's documented failure-generation rules. Check whether the derived measurement improves evaluation on held-out blocks before selecting it for a model.

The bands are descriptive and include their lower edge. The two derived measurements were calculated in memory and summarized in the EDA outputs. [Binned rates and counts](../results/metrics/failure_by_measurement_band.csv) · [UCI dataset description](https://doi.org/10.24432/C5HS5C)

## Row-order diagnostics

UDI increases by one on each original row. It identifies file order and provides no timestamps. At a one-row lag, Pearson autocorrelation is **0.9994** for air temperature, **0.9985** for process temperature, **0.9306** for tool wear, and **0.0535** for the binary target. Temperature autocorrelation remains high at a 100-row lag (**0.9650** and **0.9000**). Tool wear drops between consecutive rows **119** times, consistent with repeated rises and drops in the plot. The drops alone cannot establish maintenance events.

The failure rate across ten consecutive 1,000-row blocks ranges from **1.70% to 13.40%**. UDI **4,001–5,000** contains **134 failures**, or **39.53%** of all failures, and all nine other blocks have **17–29** failures each. This concentration can coexist with weak one-row target autocorrelation. Nearby rows share similar measurements, so a random split can put similar operating conditions on both sides.

[Row-order chart](../results/figures/row_order.png) · [Block statistics](../results/metrics/row_blocks.csv) · [Lag correlations](../results/metrics/row_lag_correlations.csv) · [Sequence checks](../results/metrics/row_order_checks.csv)

## Evaluation and preprocessing recommendations

1. Use contiguous blocks as the primary evaluation. One reproducible starting design is to reserve rows 8,001–10,000 for final scoring (39 failures, 1.95%) and hold out each of the four contiguous 2,000-row development blocks in turn. These four validation blocks have 52, 49, 154, and 45 failures. Report per-block metrics and class counts, since prevalence varies substantially.
2. Assess sensitivity to a boundary gap by removing training rows nearest each held-out block. Pick gap sizes before fitting and report the remaining training counts. As a secondary comparison, run a fixed-seed stratified random split to see how shuffling affects the scores. The proposed blocks assess generalization across file segments. A future production forecast would require real observation times and an explicit lead time.
3. Keep `Type` and the five operational measurements as baseline inputs. Exclude `UDI` and `Product ID` to avoid learning order or serial patterns. Exclude `TWF`, `HDF`, `PWF`, `OSF`, and `RNF` because these outcome flags expose information about the label. Use the original `Machine failure` target.
4. One-hot encode Type and scale numerical inputs when the chosen estimator benefits from scaling. Fit each learned transformation on the training portion of its split. There are no observed missing values requiring imputation. Retain the measured extremes unless a data-quality check establishes an error. Compare the baseline with variants that include the two derived measurements, using the same folds and only measurements available at prediction time.

## Limitations

The dataset is synthetic and includes relationships introduced by its generation rules. EDA used the complete file, so even the proposed final block has already been inspected descriptively. Keep it out of model fitting, tuning, and threshold selection. The small failure class and concentration in one segment make estimates sensitive to the chosen split. The recorded label describes failure at the observation and supplies no forecast lead time. Performance on these data alone cannot establish reliability for real equipment.
