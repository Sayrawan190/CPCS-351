"""Read-only direct inference oracle for the local integration suite."""

from dataclasses import asdict
import json

import pandas as pd

from src.data_split import DEVELOPMENT_SIZE
from src.predict import Predictor
from src.preprocessing import ORIGINAL_FEATURES, RAW_CSV, select_features


FIELDS = ("product_type", "air_temperature", "process_temperature",
          "rotational_speed", "torque", "tool_wear")
DEMONSTRATIONS = {
    "A": ("L", 300, 310, 1500, 40, 120),
    "B": ("M", 301, 310, 1550, 48, 230),
    "C": ("H", 306, 314, 1100, 78, 260),
    "D": ("L", 300, 310, 1500, -1, 120),
}


def parity_cases():
    predictor = Predictor.load()
    development = pd.read_csv(RAW_CSV, nrows=DEVELOPMENT_SIZE, usecols=list(ORIGINAL_FEATURES))
    cases = {key: readings for key, readings in DEMONSTRATIONS.items() if key != "D"}
    for position in (1, 1757, 1007):
        product, *measurements = development.loc[:, list(ORIGINAL_FEATURES)].iloc[position - 1].tolist()
        cases[f"development-{position}"] = (str(product), *(float(value) for value in measurements))
    for name, values in cases.items():
        reading = dict(zip(FIELDS, values, strict=True))
        result = asdict(predictor.predict(*values))
        row = select_features(pd.DataFrame([values], columns=ORIGINAL_FEATURES), engineered=True).iloc[0]
        result.update(
            temperature_difference_k=float(row["Temperature difference [K]"]),
            mechanical_power_w=float(row["Mechanical power [W]"]),
        )
        yield {"name": name, "reading": reading, "expected": result}


if __name__ == "__main__":
    print(json.dumps({"cases": list(parity_cases()), "invalid": dict(zip(FIELDS, DEMONSTRATIONS["D"], strict=True))},
                     allow_nan=False))
