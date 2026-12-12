# Phase 5 data preprocessing

PredictAI · Artificial Intelligence I (CPCS-331)

## Inputs and target

The code checks the original CSV column names and uses six approved inputs: `Type`, `Air temperature [K]`, `Process temperature [K]`, `Rotational speed [rpm]`, `Torque [Nm]`, and `Tool wear [min]`. It extracts `Machine failure` separately and checks that the labels are binary. The input allowlist excludes the target, `UDI`, `Product ID`, and the five outcome flags `TWF`, `HDF`, `PWF`, `OSF`, and `RNF`. The splitter uses row positions in the original CSV. UDI is relevant only to row-order diagnostics.

| Configuration | Input columns before encoding | Added measurements |
| --- | ---: | --- |
| A | 6 | None |
| B | 8 | Temperature difference and mechanical power |

Temperature difference subtracts air temperature from process temperature and rounds to 0.1 K, the precision used in the EDA. Mechanical power in watts is torque in newton-metres multiplied by rotational speed in radians per second (`rpm × 2π / 60`). Both calculations use only the current row. They are kept in memory and leave the source CSV intact.

## Encoding and scaling

Each model factory returns a fresh scikit-learn pipeline containing a column transformer. One-hot encoding creates an indicator for each Type category observed in the training partition. An unseen Type maps to zeros in those indicators. In the demonstration the encoder produced `Type_H`, `Type_L`, and `Type_M`.

| Pipeline | Type | Numerical inputs | Shape A | Shape B |
| --- | --- | --- | --- | --- |
| Dummy baseline | One-hot | Original units | 6,000 × 8 | 6,000 × 10 |
| Random Forest | One-hot | Original units | 6,000 × 8 | 6,000 × 10 |
| RBF SVM | One-hot | StandardScaler | 6,000 × 8 | 6,000 × 10 |
| XGBoost | One-hot | Original units | 6,000 × 8 | 6,000 × 10 |

The shapes come from fitting transformations on rows 2,001–8,000, the training portion of primary fold 1. The SVM uses distances, so each numerical input, including the engineered measurements when enabled, is centered and divided by its training standard deviation. The dataset has no observed missing values. The pipelines preserve valid extremes and leave measurements unclipped. High wear and extreme power bands contained failures in the EDA, so automatic removal could discard useful information. [Phase 3 EDA](eda_report.md)

## Partition verification

Rows 1–8,000 form the development set. Rows 8,001–10,000 form the reserved internal holdout. Primary validation holds out one contiguous 2,000-row block from development at a time. All gaps preserve the same validation rows. A 100- or 500-row gap removes that many training rows at each adjacent boundary where development rows exist.

| Partition | Rows | Normal | Failures | Failure prevalence |
| --- | ---: | ---: | ---: | ---: |
| Development | 8,000 | 7,700 | 300 | 3.75% |
| Internal holdout | 2,000 | 1,961 | 39 | 1.95% |
| Validation block 1 | 2,000 | 1,948 | 52 | 2.60% |
| Validation block 2 | 2,000 | 1,951 | 49 | 2.45% |
| Validation block 3 | 2,000 | 1,846 | 154 | 7.70% |
| Validation block 4 | 2,000 | 1,955 | 45 | 2.25% |
| Stratified development training | 6,000 | 5,775 | 225 | 3.75% |
| Stratified development validation | 2,000 | 1,925 | 75 | 3.75% |

| Gap per boundary | Training sizes, folds 1–4 | Training failures, folds 1–4 |
| ---: | --- | --- |
| 0 | 6,000 / 6,000 / 6,000 / 6,000 | 248 / 251 / 146 / 255 |
| 100 | 5,900 / 5,800 / 5,800 / 5,900 | 246 / 238 / 141 / 252 |
| 500 | 5,500 / 5,000 / 5,000 / 5,500 | 236 / 165 / 115 / 247 |

Every partition contains both classes. Training and validation positions are disjoint and stay within the development set. The stratified 75/25 split uses seed 42 and reproduces the same positions on repeated calls. The CSV contains 28 partition records, including normal and failure counts and prevalence as a fraction. Blank gap and fold values indicate that those fields do not apply to the reservation and stratified rows. [Split summary](../results/metrics/split_summary.csv)

## Leakage controls and class weights

The demonstration selects training positions before fitting. Each learned encoder and scaler is fit on training inputs alone. Future evaluation should apply those fitted transformations to validation data and keep the holdout out of fitting, model selection, and threshold selection. The development split functions inspect development labels only. The holdout labels are counted separately for partition diagnostics.

For future fits, Random Forest and SVM can use default weights or `class_weight="balanced"`. XGBoost can use `scale_pos_weight=1` or the current training partition's normal-to-failure count ratio. For primary fold 1 the weighted ratio is 5,752 / 248, about 23.19. The dummy baseline uses the training prior. Weight settings leave the original rows in place.

## Verification and limitations

Both modules and all four notebook code cells executed successfully in the existing Python 3.12 environment. All 37 tests passed, including checks for train-only scaling, unknown categories, exact split boundaries, class presence, feature formulas, and raw file integrity. The raw CSV SHA-256 is `dc6630cd9b1f0f853922fad78a1b6436570d3f1ec863f1dd5c4340ac56bc8a8e`.

This phase verified transformations and partitions. The data remain synthetic and adjacent observations can be related. The earlier full-dataset EDA already summarized the internal holdout. Gaps reduce training rows near validation boundaries, and UDI provides no time interval or forecast horizon.
