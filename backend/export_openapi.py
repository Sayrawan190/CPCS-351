"""Export the current API contract without starting the model or server."""

import json

from backend.main import app
from src.predict import ROOT


def main() -> None:
    destination = ROOT / "frontend" / "src" / "types" / "openapi.json"
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(app.openapi(), indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
