$python = Join-Path $PSScriptRoot '..\.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $python -PathType Leaf)) {
    throw 'Missing project Python environment. See docs/installation_guide.md.'
}
& $python (Join-Path $PSScriptRoot 'predictai.py') check
if ($LASTEXITCODE -ne 0) { throw 'PredictAI command failed. See the preceding message.' }
