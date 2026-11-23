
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

onchain_gas = [
    item["onchain"]["gas"]["mean"]
    for item in datasets
]

hybrid_gas = [
    item["hybrid"]["gas"]["mean"]
    for item in datasets
]

# Convertir les échecs On-chain en NaN pour ne pas inventer de valeurs
onchain_gas = [
    value if value is not None else np.nan
    for value in onchain_gas
]

x = np.arange(len(labels))
width = 0.35

plt.figure(figsize=(10, 6))

plt.bar(
    x - width / 2,
    onchain_gas,
    width,
    label="On-chain"
)

plt.bar(
    x + width / 2,
    hybrid_gas,
    width,
    label="Hybrid"
)

plt.xticks(x, labels)
plt.xlabel("File size")
plt.ylabel("Gas used (units)")
plt.title("Gas Consumption: On-chain vs Hybrid")
plt.legend()
plt.grid(axis="y", alpha=0.3)

plt.tight_layout()

output = OUTPUT_DIR / "gas_comparison.png"
plt.savefig(output, dpi=300, bbox_inches="tight")
plt.close()

print(f"Gas comparison chart generated: {output}")
