"""Download the original AI4I 2020 CSV from the UCI Machine Learning Repository."""

import csv
import io
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile


UCI_URL = "https://archive.ics.uci.edu/static/public/601/ai4i+2020+predictive+maintenance+dataset.zip"
OUTPUT = Path(__file__).resolve().parents[1] / "data" / "raw" / "ai4i2020.csv"
EXPECTED_COLUMNS = (
    "UDI", "Product ID", "Type", "Air temperature [K]",
    "Process temperature [K]", "Rotational speed [rpm]", "Torque [Nm]",
    "Tool wear [min]", "Machine failure", "TWF", "HDF", "PWF", "OSF", "RNF",
)


def main():
    with urlopen(UCI_URL, timeout=30) as response:
        archive_bytes = response.read()

    with ZipFile(io.BytesIO(archive_bytes)) as archive:
        csv_bytes = archive.read(OUTPUT.name)

    # Check the download before replacing the local copy. Write the original bytes.
    with io.StringIO(csv_bytes.decode("utf-8-sig"), newline="") as csv_file:
        rows = csv.reader(csv_file)
        if tuple(next(rows, ())) != EXPECTED_COLUMNS:
            raise ValueError("The downloaded CSV has an unexpected header.")
        row_count = 0
        for row in rows:
            if len(row) != len(EXPECTED_COLUMNS):
                raise ValueError(f"Unexpected column count on CSV line {rows.line_num}.")
            row_count += 1
        if row_count != 10_000:
            raise ValueError(f"Expected 10,000 data rows, received {row_count:,}.")

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_bytes(csv_bytes)
    print(f"Saved the original UCI CSV to {OUTPUT}")


if __name__ == "__main__":
    main()
