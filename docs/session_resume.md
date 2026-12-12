# Resume PredictAI on Windows

**Next phase is 10 — Academic report and presentation.**

The software and delivery are complete. Use the verified archive, the [installation guide](installation_guide.md), and the [four-minute demonstration guide](presentation_demo_guide.md). The foreground commands below remain useful for troubleshooting. The protected model and frozen threshold of 0.22 carry forward. [Final QA report](final_qa_report.md) · [Delivery report](delivery_report.md)

The checkpoint backup is kept outside OneDrive in the Windows user profile's `PredictAI-backups` directory. It includes the trained model, protected science files and original browser captures. Reuse the existing local tools and environments on this computer. On restore, check the artifact hashes before running the application.

Use separate PowerShell terminals for the two servers. The audited environment uses Python 3.12.10, portable Node 22.22.0, and npm 11.21.3.

## Project and Python environment

```powershell
Set-Location -LiteralPath 'C:\Users\rmdz2\OneDrive\Desktop\PredictAI'
$env:VIRTUAL_ENV = (Resolve-Path -LiteralPath '.venv').Path
$env:Path = "$($env:VIRTUAL_ENV)\Scripts;$env:Path"
python --version
python -c "import sys; print(sys.executable)"
```

PowerShell blocked Activate.ps1 in the audited session. The commands above select the virtual environment for the current terminal without changing script policy. The direct executable is C:\Users\rmdz2\OneDrive\Desktop\PredictAI\.venv\Scripts\python.exe.

```powershell
# Repository root, backend terminal.
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000

# Repository root, separate terminal.
.\.venv\Scripts\python.exe -m pytest tests/ -p no:cacheprovider -q
```

## Frontend

```powershell
Set-Location -LiteralPath 'C:\Users\rmdz2\OneDrive\Desktop\PredictAI'
$predictAiNode = (Resolve-Path -LiteralPath '.tools\node-v22.22.0-win-x64\node.exe').Path
$predictAiNpm = (Resolve-Path -LiteralPath '.tools\npm11\node_modules\npm\bin\npm-cli.js').Path
$env:Path = "$(Split-Path -Parent $predictAiNode);$env:Path"
& $predictAiNode --version
& $predictAiNode $predictAiNpm --version
Set-Location frontend
& $predictAiNode $predictAiNpm run dev

# Repeat the setup in a separate terminal ending in frontend.
& $predictAiNode $predictAiNpm run typecheck
& $predictAiNode $predictAiNpm run lint
& $predictAiNode $predictAiNpm run format:check
& $predictAiNode $predictAiNpm test
& $predictAiNode $predictAiNpm run build

# Both servers must be running.
& $predictAiNode $predictAiNpm run test:integration
```

The Node and npm paths resolve relative to the project root shown above. The portable tools and installed environments are outside Git and the archive. Stop each foreground server with Ctrl+C in its own terminal.

| Service | URL |
| --- | --- |
| Frontend | http://127.0.0.1:5173/ |
| Backend base | http://127.0.0.1:8000/ |
| API docs | http://127.0.0.1:8000/docs |
| Health | http://127.0.0.1:8000/api/v1/health |

The backend root is the base URL. Use a documented route for an application response.

## Troubleshooting

- **Missing PATH or npm resolver error.** Run the absolute executable and CLI paths above. npm 10.9.4 hit an internal resolver error. npm 11.21.3 verified the lockfile. On a different machine, provision Node 22.22.x and npm 11 from official distributions.
- **Windows permissions.** Invoke the venv Python directly when PowerShell activation is blocked. Use an authorized local terminal for loopback servers if a managed sandbox denies binding.
- **Occupied ports.** Inspect owners using Get-NetTCPConnection -LocalPort 8000,5173 -State Listen. Stop confirmed project servers in their own terminals. The proxy and integration script expect these ports.
- **Missing dependencies.** Use the venv Python with -m pip install -r backend/requirements.lock. On a fresh venv, install requirements.txt first. With Vite stopped, use the npm 11 CLI with ci from frontend if node_modules is missing.
- **Missing model or results.** Restore the trusted original files from the checkpoint archive and verify docs/scientific_checksums.sha256. A clean Git checkout needs the separately preserved models/predictai_model.joblib. Recover the frozen artifact without retraining.
- **Visual QA.** The Node integration check verifies live HTTP and contracts. Browser-based verification is a separate step when the browser is available.
