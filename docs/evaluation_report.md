# Phase 7 evaluation and threshold selection

PredictAI · Artificial Intelligence I (CPCS-331)

## Development audit and selection

The audit checked the eight Phase 6 exports, including 167 successful fit records and 32,000 out-of-fold predictions. Each selected configuration, including the dummy, has exactly one prediction for each of rows 1–8,000. The audit matched row identifiers and labels to the source, recalculated all selected fold metrics, and reconciled the CSV settings and ranking. The Phase 6 runner limited parsing to 8,000 rows and enforced disjoint training and validation positions. Reconstructed folds and the saved counts agree with that design. The predictions contain zero reserved rows.

| Model | Mean fold AP | Fold AP SD | Pooled AP | Mean default recall | Mean default F1 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Random Forest | .845 | .045 | .861 | .460 | .615 |
| XGBoost | .810 | .042 | .816 | .831 | .688 |
| RBF SVM | .609 | .077 | .558 | .535 | .568 |
| Dummy | .038 | .026 | .038 | .000 | .000 |

Mean fold AP weights each fold equally. Pooled AP ranks all 8,000 scores together, including scores from different fits. The primary criterion was mean development-block AP, so the engineered, unweighted Random Forest was retained. Weighted XGBoost made more positive decisions at its default cutoff. This gave it higher recall and F1 at that operating point. AP measures ranking across thresholds. [Development audit](../results/metrics/development_metrics_audit.csv) · [Selected configurations](../results/metrics/selected_configurations.csv)

## Threshold selection

The threshold sweep used only the forest's saved development scores. The 99 candidates ran from 0.01 to 0.99 by 0.01. A score at or above the cutoff was positive. Maximum pooled F2 was the project objective, giving recall greater weight because missed failures matter more in this demonstration. It does not represent a verified industrial cost model. Ties favor higher recall, then precision, then the higher threshold.

| Pooled development option | Threshold | Precision | Recall | F1 | F2 | TP | FP | FN |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Default | 0.50 | .983 | .377 | .545 | .430 | 113 | 2 | 187 |
| Maximum F1 | 0.26 | .830 | .830 | .830 | .830 | 249 | 51 | 51 |
| Maximum F2, frozen | 0.22 | .746 | .860 | .799 | .834 | 258 | 88 | 42 |
| Highest precision with pooled recall at least 80% | 0.27 | .843 | .803 | .823 | .811 | 241 | 45 | 59 |

| Development fold | Failures | Recall at 0.50 | Precision at 0.22 | Recall at 0.22 | F2 at 0.22 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 52 | .596 | .759 | .846 | .827 |
| 2 | 49 | .490 | .727 | .816 | .797 |
| 3 | 154 | .221 | .747 | .922 | .881 |
| 4 | 45 | .533 | .744 | .711 | .717 |

The threshold metrics are optimistic because the development folds also informed model and configuration selection. The 80% constraint describes pooled development performance and carries no guarantee on new data. The configuration was written before final fitting and holdout scoring. [Threshold sweep](../results/metrics/threshold_analysis.csv) · [Pooled and per-fold comparisons](../results/metrics/threshold_comparison.csv) · [Frozen configuration](../config/final_model.json)

## Internal holdout

The exported pipeline was fitted on rows 1–8,000, reloaded, and checked for exact score consistency on development inputs. A single probability-scoring call covered all 2,000 reserved rows. The two decisions use the same scores. The scored block contains 1,961 normal records and 39 failures.

| Metric | Default 0.50 | Frozen 0.22 |
| --- | ---: | ---: |
| Accuracy | 99.10% | 98.65% |
| Balanced accuracy | 76.92% | 84.23% |
| Failure precision | 100.00% | 64.29% |
| Failure recall | 53.85% | 69.23% |
| Failure F1 | .700 | .667 |
| Failure F2 | .593 | .682 |
| Average precision | .750 | .750 |
| ROC-AUC | .965 | .965 |
| Specificity | 100.00% | 99.24% |
| False positive rate | 0.00% | 0.76% |
| False negative rate | 46.15% | 30.77% |
| TN / FP / FN / TP | 1,961 / 0 / 18 / 21 | 1,946 / 15 / 12 / 27 |

At 0.22 the model caught six additional failures and generated 15 additional false alarms. F2 and balanced accuracy improved, while precision, accuracy and F1 fell. The result retained the frozen F2 decision even though holdout recall was below 80%. Fit time was about 3.56 seconds and the shared 2,000-row scoring call took 0.225 seconds, including preprocessing. These times describe this environment. [Holdout metrics](../results/metrics/final_holdout_metrics.csv) · [Holdout predictions](../results/metrics/final_holdout_predictions.csv)

## Error analysis

At 0.22, the 12 missed failures had median tool wear of 209.5 min, torque of 34.25 Nm, speed of 1,584 rpm, and power of 5.68 kW. Their power ranged from 3.85 to 7.45 kW. The 15 false alarms had median wear of 201 min, torque of 57.0 Nm, speed of 1,369 rpm, and power of 7.97 kW. Their wear ranged from 84 to 235 min. Both groups include elevated wear, so wear alone cannot explain the errors. At 0.50 the 18 missed failures had median power of 6.49 kW, and there were no false positives.

Development contained 3.75% failures and the holdout contained 1.95%. With few positives, even a small false positive rate can produce a substantial share of false alarms among alerts. The 39 failure cases also make recall sensitive to a few decisions. The error groups were summarized after scoring for description. [Error measurements](../results/metrics/holdout_error_summary.csv)

## Feature importance and limitations

The forest attributed the most impurity reduction to mechanical power (24.73%), speed (20.85%), torque (17.68%), temperature difference (17.08%), and tool wear (11.68%). Air temperature (4.11%), process temperature (2.81%), and the three Type indicators ranked below them. These scores come from the development-trained trees. They describe split behavior, cannot establish causation, and can favor continuous variables or shift between correlated inputs. Power, speed, and torque in particular share information. No importance result changed the model. [Feature importance](../results/metrics/final_feature_importance.csv)

AI4I is synthetic and its generation rules influence what the classifier learns. The holdout is an internal file segment already summarized by EDA, and UDI supplies file order rather than elapsed time. The data provide no independent factory validation or probability calibration. The model classifies machine failure status from operating measurements. It does not estimate time until future failure.
