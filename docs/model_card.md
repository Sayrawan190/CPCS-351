# PredictAI model card

## Intended use

An educational demonstration for Artificial Intelligence I (CPCS-331). The model classifies machine failure status from operating measurements. It does not estimate time until future failure. **For non-production use only.** Use in maintenance, safety, or automated intervention decisions would require independent real-equipment validation.

## Model and inputs

The pipeline uses an unweighted Random Forest with 200 trees, maximum depth 10, at least 3 samples per leaf, and random seed 42. It was fitted on the first 8,000 AI4I 2020 synthetic observations, including 300 recorded failures. The pipeline learns Type indicators from training and computes temperature difference and mechanical power from each input row.

| User input | Unit or values |
| --- | --- |
| Type | H, L, or M |
| Air temperature | K |
| Process temperature | K |
| Rotational speed | rpm |
| Torque | Nm, nonnegative magnitude |
| Tool wear | min |

The inference interface uses explicit units in parameter names and flags values outside the development ranges. Physically invalid values and unsupported Type values are rejected. Range checks do not detect every unusual combination or infer units from a numeric value. Use the declared units.

## Output and evaluation

The output contains the predicted class (1 for failure, 0 for normal), the model's continuous failure score, the frozen decision threshold, and range warnings. A score at or above **0.22** is classified as failure. The score is an uncalibrated average from the forest and should not be interpreted as verified real-world risk. The threshold was chosen to maximize pooled development F2.

On the reserved 2,000-row internal block, the frozen decision detected **27 of 39 failures**, missed **12**, and generated **15 false alarms**. It gave **64.29% precision**, **69.23% recall**, and **0.682 F2**. Average precision was **0.750** and ROC-AUC was **0.965**. [Evaluation report](evaluation_report.md) · [Frozen configuration](../config/final_model.json)

## Known limitations

- The generation rules influence both the input measurements and failure labels. External factory data can have different failure mechanisms and operating ranges.
- The holdout has only 39 failures and was described during earlier whole-dataset EDA. The threshold's development recall does not establish future recall.
- Range warnings flag marginal extremes. Unusual combinations of individually familiar readings may still shift model behavior.
- The dataset has no verified time axis, forecast horizon, or maintenance-cost model. The demonstration measures classification on recorded rows.

The [exported pipeline](../models/predictai_model.joblib) should be loaded only from a trusted project copy because joblib deserialization can execute code. Use the project package versions recorded in the frozen configuration.
