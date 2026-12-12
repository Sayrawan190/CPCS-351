# PredictAI REST API v1

API base: http://127.0.0.1:8000/api/v1  
OpenAPI JSON: http://127.0.0.1:8000/openapi.json  
Interactive docs: http://127.0.0.1:8000/docs

Pydantic defines the contract. The OpenAPI snapshot ships in [frontend/src/types/openapi.json](../frontend/src/types/openapi.json) and supplies both TypeScript types and runtime response validation. Numbers in metric responses are fractions in the interval [0, 1] unless otherwise named. Timing fields are in seconds.

| Endpoint | 200 response |
| --- | --- |
| GET /health | HealthResponse with status and model_available. A degraded response uses HTTP 503 with the same schema. |
| GET /model/info | ModelInfo with model ID, frozen parameters, ordered request fields and their units, numeric development ranges, product types, derived formulas, threshold, and limitations. |
| POST /predict | PredictionResponse with the class, failure score, threshold, temperature difference in K, mechanical power in W, and development-range warnings. |
| GET /metrics | MetricsResponse with partition internal_holdout and the two decision summaries. Includes confusion counts, ranking and threshold metrics, timings, and holdout counts. |
| GET /experiments | ExperimentResponse with selection criterion, four selected summaries, 13 baseline summaries, and full-experiment fit counts. |
| GET /data-insights | DataInsights with dataset shape and quality counts, target distribution, and aggregate failure rates by product Type. |

## Prediction input and output

The prediction body requires exactly six fields. Use a JSON string for Type and JSON numbers for operating measurements. Kelvin must be positive. Speed, torque magnitude, and wear must be nonnegative. Unsupported Type, unexpected fields, non-finite numbers, numeric strings, and booleans are validation errors. Values outside observed development ranges are accepted when valid and yield warnings. Values beyond the estimator's numerical representation return 422.

| Field | Unit or categories |
| --- | --- |
| product_type | H, L, M |
| air_temperature | K |
| process_temperature | K |
| rotational_speed | rpm |
| torque | Nm |
| tool_wear | min |

```json
{"product_type":"L","air_temperature":300.0,"process_temperature":310.0,"rotational_speed":1500,"torque":40.0,"tool_wear":120}
```

```json
{
  "predicted_class": 0,
  "failure_score": 0.0007028381908786118,
  "decision_threshold": 0.22,
  "temperature_difference_k": 10.0,
  "mechanical_power_w": 6283.185307179587,
  "input_range_warnings": []
}
```

Class 1 means failure. A score at or above the frozen threshold produces class 1. The score comes from an uncalibrated classifier trained on synthetic data.

## Errors and compatibility

| HTTP status | Meaning |
| --- | --- |
| 200 | Operation succeeded |
| 404 / 405 | Route or method unavailable |
| 422 | Invalid input or malformed JSON |
| 503 | Required model or local export unavailable. Health uses the degraded HealthResponse. |
| 500 | Unexpected server failure |

Errors use a code, message, and issues list. Each issue names the field and machine-readable validation code. For example, a missing torque field produces a validation_error with an issue named torque and code missing. CORS preflight failures are handled by the CORS middleware at the transport boundary.

Regenerate the contract from the repository root with the existing Python environment and then run npm run generate:api from frontend. Regenerate both artifacts together and run the Python snapshot check and frontend tests.
