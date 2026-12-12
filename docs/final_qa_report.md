# Phase 8.6 final QA

## Browser and local runtime

Playwright 1.57.0 is pinned as a frontend development dependency. The run used system Chrome 158.0.8127.108 through the `chrome` channel with the Chromium sandbox enabled, under Node 22.22.0 and npm 11.21.3. The project Python environment runs FastAPI with its existing trained model and verified local scientific exports. No additional browser binary was downloaded. The interactive browser host remained unavailable, so verification used the installed browser through Playwright.

Start FastAPI on 8000 and Vite on 5173 using the existing [session commands](session_resume.md). In the frontend terminal, reuse the workspace-local Node and npm from that guide and run:

```powershell
& $predictAiNode $predictAiNpm run test:e2e
```

For the tested built-app preview, build first and start this command in a separate frontend terminal using the same tool setup:

```powershell
& $predictAiNode $predictAiNpm run build
& $predictAiNode node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort
```

In the test terminal, target the preview for the production smoke subset:

```powershell
$env:PREDICTAI_QA_URL = 'http://127.0.0.1:4173'
& $predictAiNode $predictAiNpm run test:e2e -- --grep 'all direct routes|developer routes|real model scenario|scenario D'
Remove-Item Env:PREDICTAI_QA_URL
```

The supported demo architecture is a local frontend with a same-origin API proxy to FastAPI. Vite preview verified the build in this arrangement. Broader deployment and browser coverage remain untested. The core app used local assets and an existing model. The optional interactive FastAPI docs can fetch Swagger assets from a CDN.

## Evidence and defects

The full development browser suite passed 16 tests, and the production preview smoke subset passed six. The two affected browser tests passed again after expanding Arabic route coverage and adding a check for external requests. Python passed 86 tests and Vitest passed 45. TypeScript, ESLint, Prettier, the production build, and the six-route live API integration command passed. There were zero failed, skipped, or blocked cases in the final runs. The preview and isolated backend were stopped, and the main frontend and backend remain running.

Actual browser PNGs are written to `qa-evidence/screenshots/development/` and `qa-evidence/screenshots/production/` at the repository root. Development evidence includes the five desktop routes, five 360 px pages, four appearance combinations, Arabic mobile results, and scenarios A–D. The production smoke subset captures the five desktop routes and scenarios A–D. Browser failure traces go under `qa-evidence/test-results/`. These generated files remain local and can be reproduced with the commands above.

At 360 px, the baseline model name could break mid-word. The Experiments metric now provides a break opportunity between Dummy and Classifier while retaining the original identifier and design. A browser test checks the narrow layout and the break opportunity. Initial test failures also revealed locator and expectation mistakes in the new tests, including the localized retry button name, the exact displayed decimal rounding, and which page presents the failure count. These were corrected in the test code.

The recovery test intentionally intercepts transport to exercise network failure, a real client deadline, and a delayed response. It then retries against the actual backend. Separately, an isolated Uvicorn process on port 8014 returned a structured 422, became unreachable when stopped, and gave the same real prediction after restart. The main demonstration services were left available.

## Scientific audit

The scientific audit used the original dataset summary, selected configurations, fit log, and holdout exports. The dataset contains 10,000 observations and 339 failures. The 167 successful fits cover three learned methods and the dummy baseline. Development mean AP ranks Random Forest 0.845, XGBoost 0.810, RBF SVM 0.609, and DummyClassifier 0.038.

The 2,000-row internal holdout contains 1,961 normal observations and 39 failures. At threshold 0.22, the frozen result is 98.65% accuracy, 84.23% balanced accuracy, 64.29% precision, 69.23% recall, 0.667 F1, 0.682 F2, 0.750 AP, and 0.965 ROC-AUC. The confusion counts are 1,946 TN, 15 FP, 12 FN, and 27 TP. Recall fell short of 80%. The synthetic observations, class imbalance, and internal holdout limit generalization. The scores are uncalibrated and the model does not estimate failure time. Production industrial validation remains outside this demo. All 56 protected checksums matched.

## Accessibility and remaining checks

Browser tests cover focus visibility, skip navigation, mobile Escape and focus restoration, keyboard scrolling, form labels and invalid-state announcements, prediction live-region content, reduced-motion preference, chart layout and table semantics. Existing unit tests check semantic contrast pairs. Representative screenshots were reviewed for the approved layouts, including narrow chart and table behavior. Screen-reader output, a comprehensive accessibility audit, and cross-browser layout parity remain unverified. Use the [test matrix](test_matrix.md) and [demo scenarios](demo_scenarios.md) for the local presentation.
