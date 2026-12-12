# Phase 8.4 integration report

The existing React prediction page sends the six original measurements through the typed API client and Vite proxy. FastAPI validates the request and delegates to the frozen Python inference path. The result panel uses the returned class, score, threshold, engineered measurements, and warnings. The approved layout and the API contract were preserved.

## Prediction and recovery

The form checks required fields, product type, finite decimal values, physical constraints, and numeric limits before submission. Valid readings outside the development ranges still reach the model and display warnings. FastAPI remains the authority for input validation and checks the engineered measurements. Scores near the cutoff retain enough precision to distinguish them from 0.22.

The client sets a 10-second deadline. The form blocks duplicate submissions and cancels requests when a reading changes, the form resets, or the page unmounts. Only the active request can update the result. Timeout and connection feedback are localized, and the user can retry valid inputs. Tests cover timeout, failed proxy responses, reset, retries, and late results. An isolated backend on port 8014 returned connection refusal after shutdown, then reported a loaded model and reproduced case A after restart. The main development servers stayed available.

## Parity and scientific displays

Direct Python inference, live FastAPI, and the real TypeScript client agreed on six valid readings, all three product types, both predicted classes, both engineered measurements, and warnings. The three sampled dataset rows came from development only. Development rows 1757 and 1007 scored 0.2185916397030203 and 0.22000518173981148 respectively. The invalid demonstration case returned HTTP 422. All five page documents, the local CNC asset, and all six API routes were exercised over HTTP. [Demonstration scenarios](demo_scenarios.md)

Tests compare API summaries with their saved evaluation and experiment exports and verify the frontend analytics export against reproducible generation from existing CSVs. Internal holdout and development results retain their original labels. All 56 protected checksums match, including the raw data, model, frozen threshold configuration, evaluation and experiment results, and figures. The model was not retrained.

## Verification and limitations

- Python suite passed 86 tests. Frontend suite passed 44 tests.
- Strict TypeScript, ESLint, Prettier, production build, and live HTTP integration passed.
- React interaction tests ran in jsdom. Browser transport was unavailable, so rendered visual and browser interaction QA remain pending.
- The synthetic data and uncalibrated model score limit interpretation. The model classifies recorded failure status and provides no time-to-failure estimate.

Start FastAPI on 8000 and Vite on 5173 using the [session guide](session_resume.md), then run `npm run test:integration` from `frontend` with the workspace-local Node and npm. The check uses the repository Python virtual environment to obtain direct inference results.
