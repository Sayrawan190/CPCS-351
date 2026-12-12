# Installation and reproducibility

The verified environment is Windows, PowerShell, Python 3.12.10, Node.js 22.22.0 and npm 11.21.3. Open PowerShell in the extracted PredictAI directory. The initial install may require internet access. The core demo then uses local code, the bundled model, the dataset and the saved scientific exports.

## Install on a fresh Windows workspace

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.lock
Push-Location frontend
npm.cmd ci
Pop-Location
```

Use the delivered `models/predictai_model.joblib`, `config/final_model.json`, and `data/raw/ai4i2020.csv` at their relative paths. Load the serialized model only from a trusted copy. The project dependencies pin the scientific and notebook environment. The backend lock adds the API stack, and the frontend lock pins React, the build system and test dependencies. Inference needs FastAPI, Uvicorn and the packages needed to load the recorded model pipeline. Vite and Node serve the frontend in development, while Vitest, Playwright, ESLint and TypeScript are development or QA tools. The offline demo uses the packaged assets and neither retrains nor downloads data.

If portable tools are present under `.tools`, the scripts use the documented workspace-local Node and npm paths. Otherwise they use `node.exe` and `npm.cmd` from PATH. The tools and installed environments are excluded from the ZIP. Use the local executable directly if virtual environment activation is restricted.

## Run and verify

```powershell
.\.venv\Scripts\python.exe scripts/predictai.py start
.\.venv\Scripts\python.exe scripts/predictai.py check
.\.venv\Scripts\python.exe scripts/predictai.py stop
```

The controller preflights the runtime and model, rejects occupied ports, waits for the model and proxy, and writes local process records and logs under `.predictai-run`. Stop only manages process trees launched by this controller and checks their recorded identity. The PowerShell wrappers `Start-PredictAI.ps1`, `Stop-PredictAI.ps1`, and `Test-PredictAI.ps1` delegate to the same controller. The verified Windows shell blocks direct PowerShell script execution, so use the Python commands on that machine. For foreground startup, use [the resume guide](session_resume.md) and stop each server with Ctrl+C. The controller is Windows-specific.

For an isolated check, append the same `--frontend-port 5174 --backend-port 8014` flags to the start, check, and stop commands. The launcher points the Vite proxy at the selected backend. The standard integration scripts expect the primary 5173 and 8000 ports.

The [frontend](http://127.0.0.1:5173/) uses a same-origin `/api` proxy to [FastAPI](http://127.0.0.1:8000/docs). To use a different backend origin, see the example environment file and [API contract](api_contract.md). The default ports are 5173 and 8000. If one is occupied, identify its owner and stop it from the original terminal if appropriate. A degraded health response warrants checking the model path, trusted checksum, and frozen package versions. FastAPI's optional interactive documentation can load Swagger assets from a CDN.

```powershell
.\.venv\Scripts\python.exe -m pytest tests/ -p no:cacheprovider -q
Push-Location frontend
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run format:check
npm.cmd test
npm.cmd run build
npm.cmd run test:integration
npm.cmd run test:e2e
Pop-Location
```

Use the running services for integration and browser tests. The documented test environment uses the already installed Chrome channel with the sandbox enabled. The frontend build emits `frontend/dist/`; it needs an HTTP server with SPA fallback and a same-origin API proxy for the default configuration. The [QA report](final_qa_report.md) documents the tested Vite production preview on 4173. The ZIP supplies source and lockfiles so recipients can build it in their installed environment.
