"""Manage the two local PredictAI demo servers on Windows."""

import argparse
import json
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import time
from urllib.request import urlopen

import psutil

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / "frontend"
HEALTH = "api/v1/health"


def tools():
    """Resolve the existing venv and portable Node, falling back to PATH."""
    python = ROOT / ".venv" / "Scripts" / "python.exe"
    local_node = ROOT / ".tools/node-v22.22.0-win-x64/node.exe"
    local_npm = ROOT / ".tools/npm11/node_modules/npm/bin/npm-cli.js"
    portable = local_node.is_file() and local_npm.is_file()
    node = str(local_node) if portable else shutil.which("node.exe")
    npm = [node, str(local_npm)] if portable else [shutil.which("npm.cmd")]
    vite = FRONTEND / "node_modules/vite/bin/vite.js"
    required = (
        python, vite, ROOT / "models/predictai_model.joblib",
        ROOT / "config/final_model.json",
    )
    missing = [str(path.relative_to(ROOT)) for path in required if not path.is_file()]
    if missing or not node or not npm[0]:
        raise RuntimeError("Missing dependencies or artifacts: " + ", ".join(
            missing + (["Node.js/npm"] if not node or not npm[0] else [])
        ) + ". See docs/installation_guide.md.")
    subprocess.run([python, "-c", "import fastapi, uvicorn, joblib, sklearn"], check=True)
    node_version = subprocess.check_output([node, "--version"], text=True).strip()
    npm_version = subprocess.check_output(npm + ["--version"], text=True).strip()
    major, minor, *_ = map(int, node_version.lstrip("v").split("."))
    if major != 22 or minor < 22 or npm_version.split(".")[0] != "11":
        raise RuntimeError("Use Node.js 22.22+ within Node 22 and npm 11.")
    print(f"Found Python environment, frozen model, Node {node_version}, npm {npm_version}.")
    return python, node


def ready(web, api):
    """Check the frontend document, backend model and same-origin proxy."""
    for endpoint in (api + HEALTH, web + HEALTH):
        with urlopen(endpoint, timeout=2) as response:
            health = json.load(response)
        if health.get("status") != "ok" or not health.get("model_available"):
            raise RuntimeError(f"Model unavailable via {endpoint}.")
    with urlopen(web, timeout=2) as response:
        if b"PredictAI" not in response.read():
            raise RuntimeError("Frontend did not serve PredictAI.")


def stop_owned(records):
    """Stop only recorded processes and descendants of a matched process."""
    for entry in reversed(records):
        try:
            parent = psutil.Process(entry["pid"])
            if parent.create_time() != entry["created"] or parent.exe() != entry["exe"]:
                print(f"Skipped reused PID {entry['pid']}.")
                continue
            targets = [*reversed(parent.children(recursive=True)), parent]
            for process in targets:
                try:
                    process.terminate()
                except psutil.NoSuchProcess:
                    pass
            _, remaining = psutil.wait_procs(targets, timeout=5)
            if remaining:
                raise RuntimeError(f"Server PID {entry['pid']} did not stop.")
        except psutil.NoSuchProcess:
            continue


def start(frontend_port, backend_port, state_dir, record_file, web, api):
    if record_file.exists():
        raise RuntimeError("A process record exists. Run the stop command first.")
    for port in (backend_port, frontend_port):
        with socket.socket() as probe:
            probe.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
            try:
                probe.bind(("127.0.0.1", port))
            except OSError as error:
                raise RuntimeError(f"Port {port} is unavailable. Existing server left alone.") from error
    python, node = tools()
    commands = (
        ("backend", [python, "-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", str(backend_port)], ROOT),
        ("frontend", [node, FRONTEND / "scripts/serve-local.mjs", str(frontend_port), str(backend_port)], FRONTEND),
    )
    state_dir.mkdir(parents=True, exist_ok=True)
    spawned = []
    records = []
    with record_file.open("x", encoding="utf-8") as state:
        try:
            for name, command, cwd in commands:
                print(f"Starting {name}...", flush=True)
                with (state_dir / f"{name}.log").open("wb") as log:
                    worker = subprocess.Popen(
                        command, cwd=cwd, stdin=subprocess.DEVNULL,
                        stdout=log, stderr=subprocess.STDOUT,
                        creationflags=subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP,
                    )
                spawned.append(worker)
                process = psutil.Process(worker.pid)
                records.append({"pid": worker.pid, "created": process.create_time(), "exe": process.exe()})
                state.seek(0)
                json.dump(records, state)
                state.truncate()
                state.flush()
            deadline = time.monotonic() + 35
            while True:
                if any(process.poll() is not None for process in spawned):
                    raise RuntimeError("A server exited during startup.")
                try:
                    ready(web, api)
                    break
                except (OSError, ValueError, RuntimeError) as error:
                    if time.monotonic() >= deadline:
                        raise RuntimeError(f"Readiness timed out: {error}") from error
                    time.sleep(0.4)
        except BaseException:
            stop_owned(records)
            for worker in spawned[len(records):]:
                if worker.poll() is None:
                    worker.terminate()
                    worker.wait(timeout=5)
            state.close()
            record_file.unlink()
            raise
    print(f"Frontend: {web}\nAPI docs: {api}docs")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["start", "stop", "check"])
    parser.add_argument("--frontend-port", type=int, default=5173)
    parser.add_argument("--backend-port", type=int, default=8000)
    arguments = parser.parse_args()
    frontend_port, backend_port = arguments.frontend_port, arguments.backend_port
    if frontend_port == backend_port or not all(1024 <= port <= 65535 for port in (frontend_port, backend_port)):
        parser.error("Use two different ports in the range 1024–65535.")
    state_dir = ROOT / ".predictai-run" / f"{frontend_port}-{backend_port}"
    record_file = state_dir / "processes.json"
    web = f"http://127.0.0.1:{frontend_port}/"
    api = f"http://127.0.0.1:{backend_port}/"
    try:
        if arguments.command == "start":
            start(frontend_port, backend_port, state_dir, record_file, web, api)
        elif arguments.command == "check":
            tools()
            ready(web, api)
            print(f"Frontend, API proxy and frozen model ready at {web}")
        elif record_file.is_file():
            stop_owned(json.loads(record_file.read_text(encoding="utf-8")))
            record_file.unlink()
            print("Script-owned PredictAI servers stopped.")
        else:
            print("No script-owned processes recorded. Stop foreground servers with Ctrl+C.")
    except (OSError, ValueError, RuntimeError, subprocess.SubprocessError, psutil.Error) as error:
        parser.exit(1, f"PredictAI: {error}\nStartup logs: {state_dir}\n")


if __name__ == "__main__":
    main()
