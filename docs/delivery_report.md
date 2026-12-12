# PredictAI software delivery report

Phase 9 freezes the application and its scientific outputs for academic delivery. The ZIP supplies runnable software source, pinned dependencies, reproducibility guides, the trusted trained pipeline, and presentation-ready evidence. The separate backup preserves the project checkpoint and original browser screenshots.

Use the [installation guide](installation_guide.md) to prepare the environment and start the local app. The [user guide](user_guide.md) explains the five pages. The [live demo workflow](presentation_demo_guide.md) covers four verified outcomes in about four minutes. See the [delivery manifest](delivery_manifest.md), [scientific index](scientific_documentation_index.md), and [final software QA](final_qa_report.md).

The verified demonstration uses Windows, Python 3.12.10, Node 22.22.0, npm 11.21.3, and system Chrome with Playwright 1.57.0. Initial dependency installation may require internet access. Core local inference uses the provided frozen model, threshold 0.22, and local scientific artifacts. Its educational limitations include synthetic data, uncalibrated scores, no verified forecast horizon, and no industrial validation. Screen-reader output and cross-browser layout remain unverified.

## Verification

The final regression passed 86 Python tests, 45 frontend unit tests, 16 Playwright development tests, and six production preview smoke cases. TypeScript, ESLint, Prettier, the Vite build, and all six live API routes passed. All 56 protected scientific checksums matched. The model, frozen threshold, and recorded evaluation results carry forward.

The launch controller was exercised on frontend port 5174 and API port 8014. It started both servers, verified model readiness through the proxy, and stopped the processes it owned. The main review servers on 5173 and 8000 remained available. The existing Windows policy blocks direct execution of PowerShell wrappers; the Python commands are the tested launch path under that policy.

The packager stages a clean source tree, extracts both ZIPs to temporary directories, verifies every member and protected scientific hash, and checks local Markdown targets. It also runs the Python suite from the extracted delivery using the existing environment. A fresh installation of all dependencies and full startup from the extracted ZIP were outside the verified scope.

The software archive is named `PredictAI-Software-Delivery-v1.0.zip`. The accompanying `PredictAI-Software-Delivery-v1.0.verification.json` records each archive's exact path, size, file count and SHA-256, along with the checkpoint commit. The receipt is external so it can record the ZIP's final checksum. The backup is local to this computer.

Phase 10 is reserved for the final academic report and presentation. Use the preserved scientific outputs and the [asset index](../presentation-assets/README.md).
