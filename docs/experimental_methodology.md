# Proposed experimental methodology

## Target and inputs

Use the original `Machine failure` label, with 1 for failure and 0 for normal. Every model receives the same six candidate inputs for the main comparison. These are `Type`, `Air temperature [K]`, `Process temperature [K]`, `Rotational speed [rpm]`, `Torque [Nm]`, and `Tool wear [min]`. The dummy estimator ignores its supplied features by design.

## Primary evaluation

Use one-based positions among the original CSV data rows. The header is excluded from numbering. UDI confirms row order and provides no timestamps.

| Partition | Original rows | Normal | Failure | Failure rate |
| --- | --- | ---: | ---: | ---: |
| Development block 1 | 1–2,000 | 1,948 | 52 | 2.60% |
| Development block 2 | 2,001–4,000 | 1,951 | 49 | 2.45% |
| Development block 3 | 4,001–6,000 | 1,846 | 154 | 7.70% |
| Development block 4 | 6,001–8,000 | 1,955 | 45 | 2.25% |
| Final scoring | 8,001–10,000 | 1,961 | 39 | 1.95% |

Each validation block contains both classes. For each of the four development folds, validate on one block and train on the other three. These folds test generalization across file segments. Training can include rows on either side of the validation block.

- **Primary folds.** Use a zero-row gap and identical fold indices for each configuration. Report each block's metrics, failure prevalence, and training size. Select using the unweighted mean of the four block average precision values so each block contributes equally.
- **Gap sensitivity.** Repeat evaluation for the selected configuration of each model with gaps of 100 and 500 rows. Remove only training rows within that distance of the validation block on each side where development rows exist. Validation blocks stay fixed. The verified training sizes are 6,000 at gap 0, 5,800–5,900 at gap 100, and 5,000–5,500 at gap 500. All training partitions retain both classes. Record training counts because a gap changes both proximity and the amount of training data. Keep the zero-gap results as the basis for selection.
- **Secondary random comparison.** Use a single stratified 75/25 split within rows 1–8,000 with `random_state=42`. Evaluate the already-chosen development configurations on this split without retuning. Report the results separately. This sensitivity check shares development data with model selection and serves as a descriptive comparison.
- **Final scoring.** Freeze the model, input variant, weights, hyperparameters, and decision threshold before fitting once on all 8,000 development rows. Score rows 8,001–10,000 once. Keep those rows out of preprocessing fitting, model selection, and threshold tuning. Full-dataset EDA already described the reserved block, so it serves as an internal holdout. External validation would require an independent dataset.

[Phase 3 block summaries](../results/metrics/row_blocks.csv)

## Models, preprocessing, and search

Use one-hot encoding for `Type` with unknown categories ignored. In the SVM pipeline, standardize the numerical columns with training means and standard deviations. Pass numerical columns through for the tree models. There are no observed missing values, so the initial comparison needs no imputation. Retain measured extremes. Fit every learned transformation inside the current training partition.

| Model | Initial settings to compare | Class weighting |
| --- | --- | --- |
| `DummyClassifier(strategy="prior")` | One fit per fold. Predict the training majority class and use training failure prevalence as the constant ranking score. | None |
| Random Forest | `n_estimators` ∈ {200, 400}, `max_depth` ∈ {8, None}, `min_samples_leaf` ∈ {1, 5}. Use `max_features="sqrt"` and bootstrapping. | `class_weight=None` or `"balanced"` |
| RBF SVM | `C` ∈ {0.1, 1, 10}, `gamma` ∈ {`"scale"`, 0.03, 0.3}. Use the decision function and skip probability calibration. | `class_weight=None` or `"balanced"` |
| XGBoost | `n_estimators` ∈ {200, 400}, `learning_rate` ∈ {0.03, 0.1}, `max_depth` ∈ {3, 5}. Use `tree_method="hist"`, `objective="binary:logistic"`, and fixed tree counts. | `scale_pos_weight=1` or fold-local normal count divided by failure count |

Run each listed parameter combination with both weight settings for the learned candidates. Compute balanced weights from the current training labels only. Class weighting changes the training objective and leaves the evaluation prevalence intact. Phase 4 defines the experiments. Later runs will record fit time, prediction time, library versions, fold indices, settings, and CPU thread counts. Use seed 42 for the randomized split and the tree estimators. Keep RBF SVM on its decision-function path without probability fitting.

An optional feature experiment adds both temperature difference (process minus air, rounded to 0.1 K) and mechanical power (torque × rpm × 2π/60). Compute them per row from measurements available at scoring time. Use the same folds, model-specific transformations, and tuning budgets for this variant. Keep its results separate from the six-input comparison. Use development folds to select the input variant if the optional experiment runs.

Rank configurations by mean development-block average precision. For ties, prefer higher mean failure F1 at the default decision rule, then the first configuration in the documented grid order. Use each estimator's default class decision rule for the main comparison and final scoring. These rules use a 0.5 cutoff for the tree scores and a zero boundary for the SVM decision score. Any later threshold experiment must use development predictions and predeclared objectives, with the chosen threshold frozen before final scoring.

## Metrics

Failure is the positive class. Use positive-class ranking scores for average precision and ROC-AUC. Use predicted labels for the remaining metrics.

| Metric | Definition and purpose |
| --- | --- |
| Failure precision | TP / (TP + FP). Fraction of failure alerts that are correct. |
| Failure recall | TP / (TP + FN). Fraction of actual failures detected. |
| Failure F1 | Harmonic mean of failure precision and recall. |
| Average precision | Mean of precision across score thresholds weighted by the increase in recall. Compare with failure prevalence in the evaluated block. |
| ROC-AUC | Area under the true-positive-rate versus false-positive-rate curve. Summarizes ranking across thresholds. |
| Balanced accuracy | Mean of failure recall and normal recall. Gives both classes equal weight. |
| Accuracy | Correct predictions divided by total observations. Reflects the observed class mix. |
| Confusion matrix | Counts in actual-by-predicted order 0, 1, giving TN, FP, FN, and TP. Shows how many false alarms and missed failures occur. |

If no failures are predicted, report precision and F1 as zero with that condition stated. On the full dataset, predicting normal for every record yields 96.61% accuracy, zero failure recall, and 50% balanced accuracy. This is why model selection uses average precision and why failure precision and recall must accompany accuracy. [Saito and Rehmsmeier, 2015](https://doi.org/10.1371/journal.pone.0118432)

## Leakage controls and interpretation

- Build inputs with an explicit allowlist. Exclude `UDI`, `Product ID`, `TWF`, `HDF`, `PWF`, `OSF`, `RNF`, and the target from the input matrix. Identifiers can encode order or serial patterns. Subtype flags describe outcomes. Use the supplied target directly.
- Split before learning transformations or computing class weights. Within each fold, fit preprocessing and the classifier on that fold's training rows. Keep validation and scoring labels for evaluation only. Confirm split indices are disjoint and both classes are present before fitting.
- Keep the same folds across models. Use development data for configuration selection and any threshold study. Record the final choices before scoring the holdout. Use only per-record operational measurements for the engineered inputs.
- Interpret scores as classification of the observed state on synthetic data. Exact failure-time prediction would require timestamped event histories and a clearly defined time-to-event or forecast target.
