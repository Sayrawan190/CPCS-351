# PredictAI

PredictAI is an Artificial Intelligence I (CPCS-331) academic project. It demonstrates how operating measurements can classify recorded machine failure status and how to communicate model uncertainty and evaluation limits in a local web application.

![PredictAI home page captured in Chrome](presentation-assets/screenshots/desktop-home.png)

## What the application does

- Runs real inference from six operational inputs and displays the score, frozen threshold, engineered measurements and range warnings.
- Presents internal holdout results, a confusion matrix and threshold comparisons.
- Compares development experiments, model selection and dependence sensitivity.
- Supports English and Arabic RTL, light and dark themes, and mobile layouts.

## Dataset and verified results

AI4I 2020 is a synthetic UCI dataset with 10,000 observations and 339 failures. The experiment compared a dummy baseline, Random Forest, RBF SVM, and XGBoost. Random Forest led development mean average precision at **0.845**. The frozen internal holdout used 2,000 observations and threshold **0.22**.

| Internal holdout measure | Value |
| --- | ---: |
| Accuracy | 98.65% |
| Balanced accuracy | 84.23% |
| Failure precision | 64.29% |
| Failure recall | 69.23% |
| Average precision / ROC-AUC | 0.750 / 0.965 |
| True negatives / false positives / false negatives / true positives | 1,946 / 15 / 12 / 27 |

The dataset is synthetic, evaluation uses an internal holdout, and the model score is uncalibrated. The application is educational and provides no time-to-failure estimate or industrial safety validation. [Evaluation report](docs/evaluation_report.md) · [Model card](docs/model_card.md)

## Architecture and structure

The React and TypeScript client uses Vite, Tailwind CSS, React Router and Recharts. Vite proxies local API requests to FastAPI. The Python service loads the frozen scikit-learn model, applies input validation and feature engineering, and exposes verified scientific summaries. [Software architecture](docs/software_architecture.md) · [API contract](docs/api_contract.md)

| Path | Includes |
| --- | --- |
| [frontend/](frontend/) and [backend/](backend/) | Web application, API, pinned dependencies |
| [src/](src/), [config/](config/) and [notebooks/](notebooks/) | ML implementation, frozen settings and exploratory notebooks |
| [data/](data/), [models/](models/) and [results/](results/) | Dataset, delivered trained pipeline and scientific outputs |
| [tests/](tests/), [frontend/e2e/](frontend/e2e/) and [scripts/](scripts/) | Regression tests, browser QA and Windows launch commands |
| [docs/](docs/) and [presentation-assets/](presentation-assets/) | Guides, reports, screenshots and figure index |

## Install and start

On Windows, use Python 3.12.10, Node.js 22.22.0 and npm 11.21.3. On a new checkout, install the pinned dependencies and restore the trusted trained model from the software delivery ZIP. The portable Node and npm setup is covered in the [installation guide](docs/installation_guide.md).

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.lock
Push-Location frontend
npm.cmd ci
Pop-Location
.\.venv\Scripts\python.exe scripts/predictai.py start
.\.venv\Scripts\python.exe scripts/predictai.py check
```

[Home](http://127.0.0.1:5173/) · [Prediction](http://127.0.0.1:5173/prediction) · [Results](http://127.0.0.1:5173/results) · [Experiments](http://127.0.0.1:5173/experiments) · [About](http://127.0.0.1:5173/about) · [API docs](http://127.0.0.1:8000/docs) · [Health](http://127.0.0.1:8000/api/v1/health)

To stop script-owned servers, run `.\.venv\Scripts\python.exe scripts/predictai.py stop`. The PowerShell wrappers are available where local shell policy permits them. Use Ctrl+C in each terminal for servers started through the [foreground commands](docs/session_resume.md).

## Test and demonstrate

```powershell
.\.venv\Scripts\python.exe -m pytest tests/ -p no:cacheprovider -q
Push-Location frontend
npm.cmd test
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run format:check
npm.cmd run build
npm.cmd run test:integration
npm.cmd run test:e2e
Pop-Location
```

The live and browser checks need both servers. Try Typical, High tool wear, and Extreme conditions on the prediction page. For validation, enter negative torque. [Verified demo inputs and scores](docs/demo_scenarios.md) · [Four-minute live walkthrough](docs/presentation_demo_guide.md) · [Final QA and production preview](docs/final_qa_report.md)

## Documentation and references

- [Installation and troubleshooting](docs/installation_guide.md) and [user guide](docs/user_guide.md)
- [Scientific documentation index](docs/scientific_documentation_index.md) and [bibliography](docs/references.bib)
- [Delivery report](docs/delivery_report.md), [file manifest](docs/delivery_manifest.md), and [presentation screenshot index](presentation-assets/README.md)
- [UCI AI4I 2020 dataset](https://doi.org/10.24432/C5HS5C), distributed under CC BY 4.0
