# PredictAI handoff

PredictAI is an educational industrial AI project for Artificial Intelligence I (CPCS-331). It classifies recorded machine failure status from the official synthetic AI4I 2020 measurements. The software implementation and Phase 9 delivery are complete. **Next is Phase 10, Academic report and presentation.**

## Reading order

1. [PROJECT_STATUS.md](../PROJECT_STATUS.md)
2. [docs/AI_HANDOFF.md](AI_HANDOFF.md)
3. [docs/session_resume.md](session_resume.md)
4. [docs/design_system_brief.md](design_system_brief.md)
5. [docs/software_architecture.md](software_architecture.md)
6. [docs/architecture_decisions.md](architecture_decisions.md)
7. [docs/api_contract.md](api_contract.md)
8. [docs/frontend_implementation_plan.md](frontend_implementation_plan.md)

Use PROJECT_STATUS.md for the current phase numbering. The earlier frontend plan describes technical work packages.

| Location | Responsibility |
| --- | --- |
| src/predict.py and src/preprocessing.py | Shared input checks, feature engineering, and frozen inference |
| models/predictai_model.joblib and config/final_model.json | Trained pipeline and frozen settings |
| backend/main.py, schemas.py, services.py | FastAPI routes, Pydantic contract, and result adapters |
| frontend/src/app, pages, services, types | React router, API verification page, typed client, and generated OpenAPI contract |
| results/ and docs/scientific_checksums.sha256 | Saved metrics, figures, and historical integrity baseline |
| tests/ and frontend/src/services/api.test.ts | Regression suites |
| requirements.txt, backend/requirements.lock, frontend/package-lock.json | Dependency pins |

The app runs locally with React, TypeScript, Vite, Tailwind CSS, FastAPI, Pydantic, and versioned REST. It has no database or authentication. The verification page submits a real example reading. The checkpoint passed 83 Python tests, 7 frontend tests, build and static checks, and live integration on all six API routes. Browser visual QA remains pending. Node/npm are workspace-local, and PowerShell blocks Activate.ps1 in the audited shell.

The unweighted Random Forest uses 200 trees, depth 10, minimum leaf size 3, engineered inputs, and threshold 0.22. Mean development AP was .845. Holdout accuracy was 98.65%, balanced accuracy 84.23%, precision 64.29%, recall 69.23%, AP .750, ROC-AUC .965, F1 .667, and F2 .682. The matrix was TN 1946, FP 15, FN 12, TP 27. The holdout has 39 failures, the synthetic data limit external validity, and the score is uncalibrated. The classifier does not forecast time to failure.

## Software to carry into Phase 10

Use the [delivery report](delivery_report.md), [scientific documentation index](scientific_documentation_index.md), [presentation assets](../presentation-assets/README.md), and [live demonstration guide](presentation_demo_guide.md). Preserve the frozen software and scientific outputs. Academic metadata such as student names, IDs, and instructor details is for the project owner to supply.

The sandboxed Chrome Playwright suite ran against the real local API. See the [final QA report](final_qa_report.md) and [test matrix](test_matrix.md) for the browser evidence, startup commands, and manual verification limits.

Phase 8.5 refined mobile navigation focus, prediction layout, Arabic measurement ordering, result announcements, and route loading. The [UI refinement report](ui_refinement_report.md) records the source review before Phase 8.6 ran those six viewport widths in Chrome.

Resume from the local Phase 8.5 shutdown checkpoint. The verification baseline is 86 Python tests, 45 frontend tests, all 56 protected checksums, and threshold 0.22. Continue with browser-based end-to-end and visual QA. The [resume guide](session_resume.md) contains the server commands and the remaining work.

Phase 8.4 added prediction validation, deadlines, cancellation, retry, stale-response protection, and near-threshold score formatting. Direct Python, FastAPI, and the typed client agreed on real scores. Verification passed 86 Python tests, 44 frontend tests, static checks, production build, live integration, and all 56 protected checksums. Rendered browser QA remains pending. [Integration report](integration_report.md) · [Demo scenarios](demo_scenarios.md)

The application shell provides five localized production routes, a mobile disclosure, theme and language controls, and reusable UI primitives. The production prediction page calls the real frozen model. Results and experiments distinguish internal holdout from development data. The development-only routes /dev/components and /dev/api remain available. Follow the [design system](design_system.md) and [frontend pages guide](frontend_pages.md) for integration details.

- Build reusable design tokens and accessible component states from the approved Modern Dark, Clean Professional, and Industrial brief.
- Use the approved navy, blue, teal, amber, and off-white palette. Establish typography, spacing, semantic colors, contrast, and visible focus.
- Support both themes, English and Arabic with RTL, responsive layouts, and reduced motion at the design-system level.
- Keep implementation modular and typed. Preserve the existing API, its real inference and metrics, and the passing verification suite.
- Preserve the raw CSV, model, frozen configuration, and all scientific exports. Keep the frozen threshold at 0.22. Use the existing production pages as the baseline for responsive and interaction work.
