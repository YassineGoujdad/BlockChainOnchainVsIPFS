
import json
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np

# Chemin vers le rapport comparatif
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
sizes = [item["dataset"] for item in datasets]

# Extraction des moyennes
ipfs_upload = [item["ipfs"]["upload"]["mean"] for item in datasets]
ipfs_download = [item["ipfs"]["download"]["mean"] for item in datasets]

hybrid_upload = [item["hybrid"]["ipfs_upload"]["mean"] for item in datasets]
hybrid_write = [item["hybrid"]["blockchain_write"]["mean"] for item in datasets]
hybrid_read = [item["hybrid"]["blockchain_read"]["mean"] for item in datasets]
hybrid_download = [item["hybrid"]["ipfs_download"]["mean"] for item in datasets]

onchain_write = [item["onchain"]["blockchain_write"]["mean"] for item in datasets]
onchain_read = [item["onchain"]["blockchain_read"]["mean"] for item in datasets]


def save_chart(filename):
    plt.tight_layout()
    plt.savefig(OUTPUT_DIR / filename, dpi=300, bbox_inches="tight")
    plt.close()


# 1. IPFS : upload et download
x = np.arange(len(sizes))
width = 0.35

plt.figure(figsize=(9, 5))
plt.bar(x - width / 2, ipfs_upload, width, label="Upload")
plt.bar(x + width / 2, ipfs_download, width, label="Download")
plt.xticks(x, sizes)
plt.xlabel("File size")
plt.ylabel("Time (ms)")
plt.title("IPFS - Upload and Download Performance")
plt.legend()
plt.grid(axis="y", alpha=0.3)
save_chart("ipfs_performance.png")


# 2. Hybrid : décomposition des opérations
plt.figure(figsize=(10, 5))
plt.plot(sizes, hybrid_upload, marker="o", label="IPFS Upload")
plt.plot(sizes, hybrid_write, marker="o", label="Blockchain Write")
plt.plot(sizes, hybrid_read, marker="o", label="Blockchain Read")
plt.plot(sizes, hybrid_download, marker="o", label="IPFS Download")
plt.xlabel("File size")
plt.ylabel("Time (ms)")
plt.title("Hybrid - Performance Breakdown")
plt.legend()
plt.grid(alpha=0.3)
save_chart("hybrid_performance.png")


# 3. On-chain : écriture et lecture
valid_indices = [
    i for i, item in enumerate(datasets)
    if item["onchain"]["success_rate_percent"] > 0
]

valid_sizes = [sizes[i] for i in valid_indices]
valid_write = [onchain_write[i] for i in valid_indices]
valid_read = [onchain_read[i] for i in valid_indices]

x = np.arange(len(valid_sizes))

plt.figure(figsize=(9, 5))
plt.bar(x - width / 2, valid_write, width, label="Blockchain Write")
plt.bar(x + width / 2, valid_read, width, label="Blockchain Read")
plt.xticks(x, valid_sizes)
plt.xlabel("File size")
plt.ylabel("Time (ms)")
plt.title("On-chain - Write and Read Performance")
plt.legend()
plt.grid(axis="y", alpha=0.3)
save_chart("onchain_performance.png")


print("Performance charts generated successfully:")
for path in sorted(OUTPUT_DIR.glob("*.png")):
    print(path)
