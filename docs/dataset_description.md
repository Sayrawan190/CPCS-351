# AI4I 2020 Predictive Maintenance Dataset

UCI dataset 601 contains synthetic observations designed to resemble industrial operating data. It was published in 2020 and is available under CC BY 4.0. PredictAI uses the original `ai4i2020.csv` from UCI's downloadable archive. [UCI dataset record](https://doi.org/10.24432/C5HS5C)

## Observed structure

The CSV contains **10,000 rows and 14 columns**. Loading it with pandas 3.1.2 found zero missing values in every column, zero duplicate full rows, and zero duplicate combinations of the six candidate inputs. Both identifiers contain 10,000 distinct values. The SHA-256 hash of the original CSV is `dc6630cd9b1f0f853922fad78a1b6436570d3f1ec863f1dd5c4340ac56bc8a8e`.

| CSV column | Inferred dtype | Meaning | Observed range or values |
| --- | --- | --- | --- |
| UDI | int64 | Sequential record identifier | 1–10,000 |
| Product ID | str | Product quality prefix and serial identifier | 10,000 distinct IDs |
| Type | str | Product quality category | L 6,000, M 2,997, H 1,003 |
| Air temperature [K] | float64 | Ambient air temperature | 295.3–304.5 K |
| Process temperature [K] | float64 | Operating process temperature | 305.7–313.8 K |
| Rotational speed [rpm] | int64 | Rotational speed of the tool | 1,168–2,886 rpm |
| Torque [Nm] | float64 | Turning moment applied by the machine | 3.8–76.6 Nm |
| Tool wear [min] | int64 | Accumulated tool wear time | 0–253 min |
| Machine failure | int64 | Recorded binary failure label | 0 or 1 |
| TWF | int64 | Tool wear failure flag | 46 positives |
| HDF | int64 | Heat dissipation failure flag | 115 positives |
| PWF | int64 | Power failure flag | 95 positives |
| OSF | int64 | Overstrain failure flag | 98 positives |
| RNF | int64 | Random failure flag | 19 positives |

## Target and leakage

| Machine failure | Count | Share |
| --- | ---: | ---: |
| 0 — no recorded failure | 9,661 | 96.61% |
| 1 — recorded failure | 339 | 3.39% |

Use `Machine failure` as supplied. The subtype flags describe outcomes and would leak information about the target. In the raw CSV, 18 rows have a positive subtype flag with target 0, and 9 rows have target 1 with all subtype flags at 0. Exclude `TWF`, `HDF`, `PWF`, `OSF`, and `RNF` from future model inputs.

Exclude `UDI` and `Product ID` as well. These identifiers can let a model learn row order or serial patterns, and the Product ID prefix already encodes product quality. The six candidate inputs are `Type` and the five operational measurements listed above.

## Limitations

- The data-generation rules can create relationships that differ from those in a real factory. Performance on this dataset alone cannot establish reliability on industrial equipment.
- Since failures make up 3.39% of rows, predicting no failure for every observation would yield 96.61% accuracy and zero failure recall.
- UCI describes the temperatures as generated using random walks, so adjacent observations may be related. Assess the effect of row order when choosing a future evaluation split. [UCI dataset record](https://doi.org/10.24432/C5HS5C)
- The target labels failure at the recorded observation. The dataset provides no explicit forecast horizon or lead time for an advance warning.
