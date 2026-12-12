# Architecture decisions

| Decision | Reason | Trade-off |
| --- | --- | --- |
| React and TypeScript instead of Streamlit | Independent control of routes, layout, themes, localization and accessible interaction. | The project maintains a frontend build and an HTTP interface. |
| FastAPI serving layer | Pydantic validation and OpenAPI provide a contract without changing the existing Python model runtime. | The API needs its own pinned dependencies and startup checks. |
| Versioned REST using HTTP and JSON | The application makes short, stateless requests for one prediction or an aggregate read. | Long-running work or live telemetry would need a separate design. |
| Reuse the Phase 7 predictor | The API, CLI, and export share feature formulas, range checks and the same decision rule. | API fields must be mapped explicitly to the predictor's unit-aware input order. |
| Local-first operation | It supports course demonstrations without accounts, hosted infrastructure, or runtime downloads. | Availability depends on the local process and trusted files. |
| No database | The approved scientific outputs already exist as immutable project artifacts. Requests need no persistence. | Prediction histories and concurrent edits are outside the project scope. |
| No authentication | The service is intended for a loopback-only demonstration with no user data or shared accounts. | Public deployment would require a separate security design. |
| Frozen model and 0.22 threshold | Keeps the application consistent with the evaluated Phase 7 operating point. | A replacement model requires a new authorized evaluation and artifact release. |
| Separate frontend and backend | UI code remains isolated from Python model loading and experiment files. | Local development starts two processes. |
| OpenAPI-derived types | The backend schema generates frontend compile-time types. Runtime JSON Schema validation catches unexpected fetch responses. | Contract changes require regeneration and tests. A schema validator adds some bundle weight. |
| Purposeful project folders | Keep routes, schemas and adapters in three backend modules and group working frontend code by responsibility. | Add component and feature folders as real responsibilities emerge. |
