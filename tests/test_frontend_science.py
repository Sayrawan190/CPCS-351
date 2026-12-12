"""Check that the published frontend aggregates reproduce exactly."""

import hashlib
import runpy
from pathlib import Path

from src.predict import ROOT


def test_scientific_manifest():
    entries = (ROOT / "docs/scientific_checksums.sha256").read_text().splitlines()
    assert len(entries) == 56
    for entry in entries:
        expected, filename = entry.split("  ", 1)
        digest = hashlib.sha256((ROOT / filename).read_bytes()).hexdigest()
        assert digest == expected, filename


def test_frontend_aggregate_export_is_reproducible():
    namespace = runpy.run_path(str(ROOT / "frontend/scripts/export-science.py"))
    asset = Path(ROOT / "frontend/src/features/science/holdout.generated.json")
    assert asset.read_text(encoding="utf-8") == namespace["render"]()
