# Phase 6 development training

PredictAI · Artificial Intelligence I (CPCS-331)

## Experimental design

The runner parses the first 8,000 data rows and uses the four contiguous, zero-gap development folds from Phase 5. Each fold trains on 6,000 rows and validates on 2,000. The four validation blocks have 52, 49, 154, and 45 failures, giving prevalence of 2.60%, 2.45%, 7.70%, and 2.25%. All models use these same partitions.

Each fit starts with the approved feature allowlist and learns preprocessing inside its training pipeline. All learners encode Type, and RBF SVM also standardizes numerical measurements. The engineered variants add temperature difference and mechanical power. Identifiers appear only in the audit output. The runner retains measured extremes and uses each classifier's default decision rule.

| Model | Initial architecture and settings | Weighted option |
| --- | --- | --- |
| Dummy | Most-frequent class | Unweighted only |
| Random Forest | 200 randomized trees, default unlimited depth, square-root feature sampling, bootstrap samples | Balanced class weights |
| RBF SVM | Radial basis function kernel with C = 1 and gamma = scale | Balanced class weights |
| XGBoost | 200 histogram-boosted trees, depth 4, learning rate 0.05, row and column sampling both 0.8, binary logistic objective, log loss | Training normal-to-failure ratio as `scale_pos_weight` |

The initial experiment used one dummy configuration and four combinations of feature set and weighting for each learner. This phase uses the requested most-frequent baseline and smaller search grids in place of the illustrative Phase 4 settings. Average precision and ROC-AUC use failure probabilities from the tree and dummy estimators and RBF SVM margins from `decision_function`. The dummy's failure score is constant at zero because the fitted majority class is normal. Its ranking metrics reflect tied scores. Precision, recall and F1 use predicted labels and return zero where there are no positive predictions.

The runner selects the feature and weighting variant with the highest mean fold average precision for each learner. Then it tests that variant with 8 Random Forest, 6 SVM, and 8 XGBoost settings. The initial candidate stays eligible. Ties break on higher mean failure F1, then the lexicographically first configuration ID. Gap and random-split results are secondary comparisons and do not enter selection. Random Forest uses one worker, XGBoost uses two CPU threads, and the experiment loop runs serially. [Machine-readable configuration](../config/phase6.json)

## Initial comparison

| Model | Features | Weighted | AP | Precision | Recall | F1 |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Dummy | Original | No | .038 | .000 | .000 | .000 |
| Random Forest | Original | No | .637 | .825 | .362 | .484 |
| Random Forest | Original | Yes | .601 | .714 | .467 | .515 |
| Random Forest | Engineered | No | .839 | .968 | .521 | .672 |
| Random Forest | Engineered | Yes | .818 | .899 | .592 | .700 |
| RBF SVM | Original | No | .494 | .855 | .240 | .364 |
| RBF SVM | Original | Yes | .498 | .182 | .831 | .291 |
| RBF SVM | Engineered | No | .583 | .867 | .291 | .422 |
| RBF SVM | Engineered | Yes | .548 | .226 | .844 | .347 |
| XGBoost | Original | No | .664 | .789 | .449 | .557 |
| XGBoost | Original | Yes | .637 | .438 | .684 | .514 |
| XGBoost | Engineered | No | .797 | .868 | .546 | .662 |
| XGBoost | Engineered | Yes | .810 | .601 | .831 | .688 |

The dummy correctly labeled the 7,700 normal cases and missed all 300 failures across the four validation blocks. Its mean accuracy was 96.25%, balanced accuracy 50%, and ROC-AUC 0.50. Its mean average precision was 0.0375, equal to mean validation prevalence.

Adding the two derived measurements improved mean AP in all six comparisons matched on model and weighting. The gains ranged from 0.051 for weighted SVM to 0.217 for weighted Random Forest. This experiment tests the measurements together, so it cannot identify the contribution of each one. Class weighting increased recall in every matched comparison while lowering precision in all six. The largest recall change was for SVM on original inputs (0.240 to 0.831), accompanied by lower precision (0.855 to 0.182). On engineered inputs, weighting raised AP for XGBoost (0.797 to 0.810) and reduced AP for Random Forest and SVM.

[Baseline fold results](../results/metrics/baseline_fold_results.csv) · [Baseline means and standard deviations](../results/metrics/baseline_summary.csv)

## Tuning and selected models

| AP rank | Model and configuration | Initial best AP | Tuning AP range | Selected AP |
| ---: | --- | ---: | ---: | ---: |
| 1 | Random Forest, engineered and unweighted, 200 trees, depth 10, minimum leaf 3 | .839 | .830–.845 | .845 |
| 2 | XGBoost, engineered and weighted, initial 200 trees, depth 4, learning rate .05 | .810 | .730–.804 | .810 |
| 3 | RBF SVM, engineered and unweighted, C = 10 and gamma = scale | .583 | .498–.609 | .609 |
| 4 | Most-frequent dummy | .038 | — | .038 |

Tuning improved mean AP by 0.006 for Random Forest and 0.026 for SVM. XGBoost kept its initial settings because none of the eight grid candidates exceeded the incumbent. At default decisions, Random Forest gave the highest mean precision and weighted XGBoost gave the highest mean recall and F1. Model selection uses AP across score thresholds, so its ranking can differ from the ranking at a single default decision rule.

| Model | Accuracy | Balanced accuracy | Failure precision | Failure recall | Failure F1 | AP | ROC-AUC |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Random Forest | .976 ± .025 | .730 ± .083 | .986 ± .028 | .460 ± .165 | .615 ± .175 | .845 ± .045 | .973 ± .004 |
| XGBoost | .976 ± .010 | .905 ± .033 | .601 ± .166 | .831 ± .070 | .688 ± .133 | .810 ± .042 | .975 ± .005 |
| RBF SVM | .970 ± .022 | .762 ± .073 | .629 ± .041 | .535 ± .144 | .568 ± .087 | .609 ± .077 | .921 ± .041 |
| Dummy | .963 ± .026 | .500 ± .000 | .000 ± .000 | .000 ± .000 | .000 ± .000 | .038 ± .026 | .500 ± .000 |

Values are the unweighted mean and sample standard deviation across the four development validation folds. Means of precision, recall, and F1 are computed independently from their fold metrics. The same folds drove feature, weighting, and hyperparameter selection, so these are model-selection estimates rather than independent generalization estimates. Fold standard deviations show observed variability and are not confidence intervals.

[Tuning fold results](../results/metrics/tuning_results.csv) · [Selected configurations](../results/metrics/selected_configurations.csv) · [Development out-of-fold predictions](../results/metrics/development_oof_predictions.csv)

## Sensitivity to splitting

| Model | Zero-gap AP | 100-row gap AP | 500-row gap AP | Stratified split AP | Stratified precision / recall / F1 |
| --- | ---: | ---: | ---: | ---: | --- |
| Random Forest | .845 | .840 | .751 | .855 | .981 / .693 / .813 |
| XGBoost | .810 | .801 | .700 | .852 | .670 / .813 / .735 |
| RBF SVM | .609 | .598 | .538 | .794 | .825 / .693 / .754 |

Average precision fell for every learner with the larger gap. A gap removes nearby training rows and reduces training sample size, so the experiment cannot isolate which factor caused the change. The gap units are file positions, with no known mapping to elapsed time. The seed-42 random split scored 2,000 development rows containing 75 failures. It gave higher AP for all three learners, especially SVM. This secondary split changes training composition, neighborhood mixing, and validation prevalence. Its scores are descriptive comparisons.

[Gap sensitivity results](../results/metrics/gap_sensitivity.csv) · [Random split results](../results/metrics/random_split_comparison.csv)

## Timing, verification, and limitations

| Selected model | Mean fit seconds ± SD | Mean inference seconds ± SD |
| --- | ---: | ---: |
| Random Forest | 1.504 ± .092 | .096 ± .018 |
| XGBoost | .184 ± .020 | .027 ± .007 |
| RBF SVM | .106 ± .014 | .119 ± .027 |
| Dummy | .020 ± .024 | .009 ± .001 |

Fit time includes feature selection, preprocessing, and classifier fitting. Inference time includes both class predictions and ranking scores for a full validation block. Random Forest had the slowest selected fit, and SVM had the slowest selected inference. These timings describe this CPU run.

The full experiment recorded **167 successes and zero failures** across 52 initial fits, 88 tuning fits, 24 gap fits, and 3 stratified fits. The first separate smoke pass recorded three successes and one Windows permission error when Random Forest tried to use parallel workers. A retry with one Random Forest worker passed all four smoke fits. The raw CSV retained SHA-256 `dc6630cd9b1f0f853922fad78a1b6436570d3f1ec863f1dd5c4340ac56bc8a8e`. The eight full-run exports were checked against the expected counts. The 32,000 saved out-of-fold predictions cover exactly 8,000 development rows per selected model including the dummy, and their ranking scores and confusion counts reconcile to the fold results.

Rows 8,001–10,000 were reserved throughout the training run. The runner hashes the complete source for integrity and parses only development observations. No reserved-row predictions or final model artifacts were created. Synthetic generation rules may account for part of the engineered-feature gain. Evaluation of real equipment, time-to-failure forecasting, and external validation require data beyond this experiment.

[Per-fit timings and statuses](../results/metrics/training_times.csv)
