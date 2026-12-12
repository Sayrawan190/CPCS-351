# PredictAI project status

**NEXT PHASE: 10 — Academic report and presentation**

PredictAI is an Artificial Intelligence I (CPCS-331) coursework project. It classifies recorded machine failure status from operating measurements and product type. The objectives are to study industrial predictive maintenance, compare classifiers on dependent tabular observations, and demonstrate the selected model in a maintainable local app. The source is the synthetic [UCI AI4I 2020 dataset](https://doi.org/10.24432/C5HS5C). Use is educational.

| Completed phase | Work |
| --- | --- |
| 1 | Environment setup |
| 2 | Project structure and official dataset |
| 3 | EDA and row-order diagnostics |
| 4 | Literature review and methodology |
| 5 | Preprocessing and partition utilities |
| 6 | Model training and development experiments |
| 7 | Threshold selection, holdout evaluation, and model export |
| 8.1 | Architecture and API foundation |
| 8.2 | Design system, accessible shell, theme and language switching, and five page foundations |
| 8.3 | Five production frontend pages, real prediction, and development and holdout analytics |
| 8.4 | Frozen model parity, prediction validation and recovery, and scientific display verification |
| 8.5 | Responsive prediction layout, navigation focus, Arabic measurement isolation, and route loading refinement |
| 8.6 | Chrome end-to-end verification, visual and responsive QA, production preview, and demo readiness |
| 9 | Software documentation, Windows launch tools, presentation assets, and verified delivery and backup |

## Scientific results

The unweighted Random Forest uses 200 trees, maximum depth 10, minimum leaf size 3, seed 42, six original inputs, and two engineered measurements. Mean development-block AP was **0.845**. The frozen threshold is **0.22**.

| Internal holdout measure | Result |
| --- | ---: |
| Accuracy | 98.65% |
| Balanced accuracy | 84.23% |
| Failure precision | 64.29% |
| Failure recall | 69.23% |
| Average precision | 0.750 |
| ROC-AUC | 0.965 |
| F1 | 0.667 |
| F2 | 0.682 |
| TN / FP / FN / TP | 1946 / 15 / 12 / 27 |

The synthetic data, dependent row order, internal holdout previously summarized in EDA, and 39 holdout failures limit generalization. The score is uncalibrated and the classifier provides no time-to-failure estimate. [Evaluation report](docs/evaluation_report.md) · [Model card](docs/model_card.md)

## Engineering and verification

React, strict TypeScript, Vite, and Tailwind CSS form the frontend. FastAPI uses Pydantic validation and the existing Python inference module. The REST contract generates TypeScript types from OpenAPI. The application runs locally without a database or authentication.

The 2026-12-06 checkpoint verified 83 Python tests, 7 frontend tests, type checking, ESLint, Prettier, the production build, and all six live API routes through the Vite proxy. Browser visual QA is pending. All 56 files match their historical hashes. The ignored joblib artifact is preserved in the workspace and local archive. [Checksums](docs/scientific_checksums.sha256)

Phase 8.2 verified 83 Python tests, 20 frontend tests, static checks, the production build, and live API integration. The browser host was unavailable, so rendered visual QA remains pending. [Design system](docs/design_system.md)

Phase 8.3 verified 83 Python tests, 28 frontend tests, static checks, the production build, real inference through the Vite proxy, and all 56 protected checksums. Browser visual QA remains pending. [Production frontend pages](docs/frontend_pages.md)

Phase 8.4 verified 86 Python tests, 44 frontend tests, static checks, production build, all six live API routes, and all 56 protected checksums. Browser QA remains pending. [Integration report](docs/integration_report.md) · [Demo scenarios](docs/demo_scenarios.md)

The Phase 8.5 shutdown checkpoint saves the responsive layout, keyboard navigation, Arabic measurement formatting, and route loading refinements. Verification covers 86 Python tests, 45 frontend tests, and all 56 protected scientific files. The deployed threshold remains 0.22. Rendered browser QA is the first outstanding task. [UI refinement report](docs/ui_refinement_report.md) · [Resume guide](docs/session_resume.md)

| Remaining phase | Scope |
| --- | --- |
| 10 | Academic report and presentation |

Resume from the [AI handoff](docs/AI_HANDOFF.md) and the [design brief](docs/design_system_brief.md).
