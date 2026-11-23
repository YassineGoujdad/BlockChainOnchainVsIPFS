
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

onchain_rates = [
    item["onchain"]["success_rate_percent"]
    for item in datasets
]

ipfs_rates = [
    item["ipfs"]["success_rate_percent"]
    for item in datasets
]

hybrid_rates = [
    item["hybrid"]["success_rate_percent"]
    for item in datasets
]

x = np.arange(len(labels))
width = 0.25

plt.figure(figsize=(10, 6))

plt.bar(x - width, onchain_rates, width, label="On-chain")
plt.bar(x, ipfs_rates, width, label="IPFS")
plt.bar(x + width, hybrid_rates, width, label="Hybrid")

plt.xticks(x, labels)
plt.xlabel("File size")
plt.ylabel("Success rate (%)")
plt.title("Scalability Comparison: Success Rate by File Size")
plt.ylim(0, 110)
plt.legend()
plt.grid(axis="y", alpha=0.3)

plt.tight_layout()

output = OUTPUT_DIR / "scalability_comparison.png"
plt.savefig(output, dpi=300, bbox_inches="tight")
plt.close()

print(f"Scalability chart generated: {output}")
