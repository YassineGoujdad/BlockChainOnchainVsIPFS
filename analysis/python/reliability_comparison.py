
import json
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np

PROJECT_ROOT = Path(__file__).resolve().parents[2]

SUMMARY_PATH = (
    PROJECT_ROOT
    / "packages"
    / "benchmark-engine"
    / "results"
    / "benchmarks"
    / "comparison-summary.json"
)

OUTPUT_DIR = Path(__file__).resolve().parent / "charts"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

with open(SUMMARY_PATH, "r", encoding="utf-8") as file:
    report = json.load(file)

datasets = report["datasets"]
labels = [item["dataset"] for item in datasets]

architectures = {
    "On-chain": "onchain",
    "IPFS": "ipfs",
    "Hybrid": "hybrid",
}

x = np.arange(len(labels))
width = 0.12

plt.figure(figsize=(12, 6))

for index, (name, key) in enumerate(architectures.items()):
    success_rates = [
    item[key]["success_rate_percent"]
    if item[key]["success_rate_percent"] is not None
    else np.nan
    for item in datasets
]
    integrity_rates = [
    item[key]["integrity_rate_percent"]
    if item[key]["integrity_rate_percent"] is not None
    else np.nan
    for item in datasets
]
    offset = (index - 1) * 2 * width

    plt.bar(
        x + offset - width / 2,
        success_rates,
        width,
        label=f"{name} - Success"
    )

    plt.bar(
        x + offset + width / 2,
        integrity_rates,
        width,
        label=f"{name} - Integrity"
    )

plt.xticks(x, labels)
plt.xlabel("File size")
plt.ylabel("Rate (%)")
plt.title("Reliability and Data Integrity Comparison")
plt.ylim(0, 110)
plt.legend(ncol=3)
plt.grid(axis="y", alpha=0.3)

plt.tight_layout()

output = OUTPUT_DIR / "reliability_comparison.png"
plt.savefig(output, dpi=300, bbox_inches="tight")
plt.close()

print(f"Reliability chart generated: {output}")
