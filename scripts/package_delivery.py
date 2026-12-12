"""Stage, archive, extract and verify the local PredictAI delivery and backup."""

import argparse
from datetime import datetime
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
from urllib.parse import unquote
import zipfile

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = "docs/scientific_checksums.sha256"
REQUIRED = {
    MANIFEST, "data/raw/ai4i2020.csv", "models/predictai_model.joblib",
    "config/final_model.json", "requirements.txt", "backend/requirements.lock",
    "frontend/package.json", "frontend/package-lock.json", "frontend/.env.example",
    "frontend/e2e/application.spec.ts", "scripts/predictai.py", "README.md",
    "docs/delivery_report.md", "docs/delivery_manifest.md", "presentation-assets/README.md",
}
EXCLUDED = {
    ".git", ".vscode", ".venv", ".tools", "__pycache__", "node_modules",
    "dist", ".pytest_cache", ".predictai-run", ".secrets", "backups",
}
MARKDOWN_LINK = re.compile(r"\]\(([^\s)]+)\)")


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def git(*arguments):
    return subprocess.check_output(["git", *arguments], cwd=ROOT).decode("utf-8")


def safe_member(relative):
    path = Path(relative)
    return (
        not path.is_absolute() and ".." not in path.parts
        and not EXCLUDED.intersection(path.parts)
        and (not path.name.startswith(".env") or path.name == ".env.example")
        and path.name.lower() != "credentials.json"
        and path.suffix.lower() not in {".pem", ".key", ".pfx", ".pyc", ".log", ".zip"}
    )


def protected(directory):
    lines = (directory / MANIFEST).read_text(encoding="utf-8").splitlines()
    if len(lines) != 56:
        raise ValueError("Expected 56 protected science files.")
    entries = {}
    for line in lines:
        expected, relative = line.split(maxsplit=1)
        if not safe_member(relative) or digest(directory / relative) != expected:
            raise ValueError(f"Protected file mismatch: {relative}")
        entries[relative] = expected
    if len(entries) != 56:
        raise ValueError("Duplicate protected paths.")
    if json.loads((directory / "config/final_model.json").read_text())["threshold"] != 0.22:
        raise ValueError("Frozen threshold changed.")
    return entries


def check_links(directory):
    missing = []
    checked = 0
    for markdown in directory.rglob("*.md"):
        for href in MARKDOWN_LINK.findall(markdown.read_text(encoding="utf-8-sig")):
            target = unquote(href.split("#", 1)[0])
            if not target or ":" in target or target.startswith("/"):
                continue
            checked += 1
            path = (markdown.parent / target).resolve()
            if not path.is_relative_to(directory) or not path.exists():
                missing.append(f"{markdown.relative_to(directory)} -> {target}")
    if missing:
        raise ValueError("Missing relative Markdown targets:\n" + "\n".join(missing))
    return checked


def make_archive(destination, files, commit, verify_python=False):
    if destination.exists():
        raise FileExistsError(f"Archive already exists: {destination}")
    if not REQUIRED <= files:
        raise ValueError("Missing required members: " + repr(REQUIRED - files))
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="predictai-delivery-") as scratch:
        stage = Path(scratch) / "staging" / "PredictAI"
        for relative in sorted(files):
            source = (ROOT / relative).resolve()
            if not safe_member(relative) or not source.is_relative_to(ROOT):
                raise ValueError(f"Unsafe package path: {relative}")
            target = stage / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target)
        (stage / "CHECKPOINT_COMMIT.txt").write_text(commit + "\n", encoding="utf-8")
        check_links(stage)
        names = sorted(files | {"CHECKPOINT_COMMIT.txt"})
        with zipfile.ZipFile(destination, "x", compression=zipfile.ZIP_DEFLATED) as archive:
            for relative in names:
                archive.write(stage / relative, "PredictAI/" + relative)

        verify = Path(scratch) / "verification"
        with zipfile.ZipFile(destination) as archive:
            if archive.testzip() is not None or archive.namelist() != [
                "PredictAI/" + relative for relative in names
            ]:
                raise ValueError("ZIP integrity or membership check failed.")
            archive.extractall(verify)
        extracted = verify / "PredictAI"
        for relative in names:
            if digest(extracted / relative) != digest(stage / relative):
                raise ValueError(f"Extracted file mismatch: {relative}")
        protected(extracted)
        links = check_links(extracted)
        if verify_python:
            subprocess.run(
                [sys.executable, "-m", "pytest", "tests/", "-p", "no:cacheprovider", "-q"],
                cwd=extracted, check=True,
            )
    return {
        "path": str(destination), "bytes": destination.stat().st_size,
        "entries": len(names), "sha256": digest(destination), "relative_links_checked": links,
        "protected_hashes_matched": 56, "threshold": 0.22,
        "extracted_python_suite_ran": verify_python,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("delivery", type=Path)
    parser.add_argument("backup_directory", type=Path)
    arguments = parser.parse_args()
    delivery = arguments.delivery.resolve()
    backup_directory = arguments.backup_directory.resolve()
    for destination in (delivery, backup_directory):
        if destination.is_relative_to(ROOT) or any("onedrive" in part.lower() for part in destination.parts):
            parser.error("Archive destinations must be outside the repository and OneDrive.")
    if git("status", "--porcelain").strip():
        parser.error("Create the final local checkpoint before packaging.")
    commit = git("rev-parse", "HEAD").strip()
    source_files = {name for name in git("ls-files", "-z").split("\0") if name and safe_member(name)}
    source_files.update(protected(ROOT))
    captures = {
        path.relative_to(ROOT).as_posix()
        for run in ("development", "production")
        for path in (ROOT / "qa-evidence/screenshots" / run).glob("*.png")
    }
    if len(captures) != 28:
        raise ValueError("Expected all 28 original browser captures for the backup.")
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    backup = backup_directory / f"PredictAI-Phase9-Backup-{stamp}-{commit[:7]}.zip"
    receipt = {
        "commit": commit,
        "delivery": make_archive(delivery, source_files, commit, verify_python=True),
        "backup": make_archive(backup, source_files | captures, commit),
    }
    report = delivery.with_suffix(".verification.json")
    with report.open("x", encoding="utf-8") as output:
        json.dump(receipt, output, indent=2)
        output.write("\n")
    print(json.dumps(receipt, indent=2))


if __name__ == "__main__":
    main()
