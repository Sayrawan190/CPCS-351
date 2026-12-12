"""Load the frozen PredictAI pipeline and classify one operating observation."""

import argparse
from dataclasses import asdict, dataclass
import json
import math
from numbers import Real
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from src.preprocessing import ORIGINAL_FEATURES


ROOT = Path(__file__).resolve().parents[1]
MODEL_PATH = ROOT / "models" / "predictai_model.joblib"
CONFIG_PATH = ROOT / "config" / "final_model.json"
UNITS = ("category", "K", "K", "rpm", "Nm", "min")


def classify_scores(scores, threshold):
    """A score at the frozen threshold counts as a positive decision."""
    return (np.asarray(scores) >= threshold).astype(int)


@dataclass(frozen=True)
class Prediction:
    predicted_class: int
    failure_score: float
    decision_threshold: float
    input_range_warnings: list[str]


class Predictor:
    """Reusable inference with explicit units and a fixed operating threshold."""

    def __init__(self, model, configuration):
        self.model = model
        self.configuration = configuration
        if tuple(item["name"] for item in configuration["input_features"]) != ORIGINAL_FEATURES:
            raise ValueError("Unexpected frozen input schema.")

    @classmethod
    def load(cls, model_path=MODEL_PATH, config_path=CONFIG_PATH):
        configuration = json.loads(config_path.read_text(encoding="utf-8"))
        return cls(joblib.load(model_path), configuration)

    def predict(self, product_type, air_temperature_k, process_temperature_k,
                rotational_speed_rpm, torque_nm, tool_wear_min):
        categories = self.configuration["product_types"]
        if not isinstance(product_type, str) or product_type not in categories:
            raise ValueError(f"Type must be one of {', '.join(categories)}.")
        values = (air_temperature_k, process_temperature_k, rotational_speed_rpm,
                  torque_nm, tool_wear_min)
        warnings = []
        for index, (name, unit, value) in enumerate(zip(ORIGINAL_FEATURES[1:], UNITS[1:], values)):
            if isinstance(value, (bool, np.bool_)) or not isinstance(value, Real) or not math.isfinite(value):
                raise ValueError(f"{name} must be a finite number in {unit}.")
            if value < 0 or (index < 2 and value == 0):
                raise ValueError(f"{name} must be {'positive' if index < 2 else 'nonnegative'}.")
            lower, upper = self.configuration["development_ranges"][name]
            if not lower <= value <= upper:
                warnings.append(f"{name} is outside the development range {lower:g} to {upper:g} {unit}.")
        inputs = pd.DataFrame([[product_type, *values]], columns=ORIGINAL_FEATURES)
        positive = np.flatnonzero(self.model.classes_ == 1).item()
        score = float(self.model.predict_proba(inputs)[0, positive])
        threshold = self.configuration["threshold"]
        return Prediction(int(classify_scores([score], threshold)[0]), score, threshold, warnings)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--type", required=True)
    for flag in ("air-k", "process-k", "speed-rpm", "torque-nm", "wear-min"):
        parser.add_argument(f"--{flag}", required=True, type=float)
    args = parser.parse_args()
    try:
        result = Predictor.load().predict(
            args.type, args.air_k, args.process_k, args.speed_rpm, args.torque_nm, args.wear_min,
        )
    except ValueError as error:
        parser.error(str(error))
    print(json.dumps(asdict(result), indent=2))


if __name__ == "__main__":
    main()
