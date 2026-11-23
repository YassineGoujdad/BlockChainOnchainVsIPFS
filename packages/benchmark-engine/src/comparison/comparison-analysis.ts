
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

type Metric = {
  mean?: number | null;
  median?: number | null;
  standard_deviation?: number | null;
  std_dev?: number | null;
  p95?: number | null;
};

type OnChainDataset = {
  dataset: string;
  size_bytes: number;
  total_runs: number;
  successful_runs: number;
  failed_runs: number;
  success_rate_percent: number;
  integrity_rate_percent: number | null;
  gas: Metric;
  blockchain_write_ms: Metric;
  blockchain_read_ms: Metric;
};

type HybridDataset = {
  dataset: string;
  size_bytes: number;
  total_runs: number;
  successful_runs: number;
  failed_runs: number;
  success_rate_percent: number;
  integrity_success_rate_percent: number;
  gas: Metric;
  upload_ipfs: Metric;
  blockchain_write: Metric;
  blockchain_read: Metric;
  download_ipfs: Metric;
  end_to_end: Metric;
};

type IpfsDataset = {
  dataset: string;
  file_size_bytes: number;
  total_runs: number;
  successful_runs: number;
  failed_runs: number;
  success_rate_percent: number;
  integrity_success_rate_percent: number;
  upload_mean_ms: number | null;
  download_mean_ms: number | null;
  end_to_end_mean_ms: number | null;
  upload_p95_ms: number | null;
  download_p95_ms: number | null;
  end_to_end_p95_ms: number | null;
  upload_median_ms: number | null;
  upload_std_dev_ms: number | null;

  download_median_ms: number | null;
  download_std_dev_ms: number | null;

  end_to_end_median_ms: number | null;
  end_to_end_std_dev_ms: number | null;
};

const root = process.cwd();

const paths = {
  onchain: resolve(
    root,
    "../blockchain/results/benchmarks/onchain-comparable-summary.json"
  ),
  hybrid: resolve(
    root,
    "../blockchain/results/benchmarks/hybrid-summary.json"
  ),
  ipfs: resolve(root, "results/benchmarks/ipfs-summary.json"),
  output: resolve(root, "results/benchmarks/comparison-summary.json"),
};

async function readJson<T>(path: string): Promise<T> {
  const content = await readFile(path, "utf-8");
  return JSON.parse(content) as T;
}

function average(metric?: Metric): number | null {
  return metric?.mean ?? null;
}

function statistics(metric?: Metric) {
  return {
    mean: metric?.mean ?? null,
    median: metric?.median ?? null,
    standard_deviation:
      metric?.standard_deviation ?? metric?.std_dev ?? null,
    p95: metric?.p95 ?? null,
  };
}

async function main(): Promise<void> {
  console.log("\nLoading benchmark summaries...\n");

  const onchainSummary = await readJson<{
    benchmark: string;
    results: OnChainDataset[];
  }>(paths.onchain);

  const hybridData = await readJson<HybridDataset[]>(paths.hybrid);
  const ipfsData = await readJson<IpfsDataset[]>(paths.ipfs);

  const onchainData = onchainSummary.results;

  const datasets = ["1KB", "10KB", "100KB", "1MB"];

  const comparison = datasets.map((dataset) => {
    const onchain = onchainData.find((item) => item.dataset === dataset);
    const hybrid = hybridData.find((item) => item.dataset === dataset);
    const ipfs = ipfsData.find((item) => item.dataset === dataset);

    if (!onchain || !hybrid || !ipfs) {
      throw new Error(`Missing benchmark data for dataset: ${dataset}`);
    }

    return {
      dataset,
      size_bytes: onchain.size_bytes,

      onchain: {
        total_runs: onchain.total_runs,
        successful_runs: onchain.successful_runs,
        failed_runs: onchain.failed_runs,
        success_rate_percent: onchain.success_rate_percent,
        integrity_rate_percent: onchain.integrity_rate_percent,

        gas: statistics(onchain.gas),
        blockchain_write: statistics(onchain.blockchain_write_ms),
        blockchain_read: statistics(onchain.blockchain_read_ms),
      },

      ipfs: {
        total_runs: ipfs.total_runs,
        successful_runs: ipfs.successful_runs,
        failed_runs: ipfs.failed_runs,
        success_rate_percent: ipfs.success_rate_percent,
        integrity_rate_percent: ipfs.integrity_success_rate_percent,

        upload: {
          mean: ipfs.upload_mean_ms,
          median: ipfs.upload_median_ms,
          standard_deviation: ipfs.upload_std_dev_ms,
          p95: ipfs.upload_p95_ms,
        },

        download: {
          mean: ipfs.download_mean_ms,
          median: ipfs.download_median_ms,
          standard_deviation: ipfs.download_std_dev_ms,
          p95: ipfs.download_p95_ms,
        },

        end_to_end: {
          mean: ipfs.end_to_end_mean_ms,
          median: ipfs.end_to_end_median_ms,
          standard_deviation: ipfs.end_to_end_std_dev_ms,
          p95: ipfs.end_to_end_p95_ms,
        },
      },

      hybrid: {
        total_runs: hybrid.total_runs,
        successful_runs: hybrid.successful_runs,
        failed_runs: hybrid.failed_runs,
        success_rate_percent: hybrid.success_rate_percent,
        integrity_rate_percent: hybrid.integrity_success_rate_percent,

        gas: statistics(hybrid.gas),
        ipfs_upload: statistics(hybrid.upload_ipfs),
        blockchain_write: statistics(hybrid.blockchain_write),
        blockchain_read: statistics(hybrid.blockchain_read),
        ipfs_download: statistics(hybrid.download_ipfs),
        end_to_end: statistics(hybrid.end_to_end),
      },
    };
  });

  const report = {
    title: "DAppStorageLab - Comparative Benchmark Analysis",
    generated_at: new Date().toISOString(),
    repetitions_per_dataset: 30,

    architectures: ["On-chain", "IPFS", "Hybrid"],

    methodology: {
      onchain: "Full file content stored and retrieved from a smart contract.",
      ipfs: "File uploaded to and downloaded from a local IPFS Kubo node.",
      hybrid:
        "File stored on IPFS, CID recorded on blockchain, then retrieved.",
      note:
        "End-to-end measurements cover different operations across architectures and must not be interpreted as perfectly equivalent.",
    },

    datasets: comparison,
  };

  await mkdir(resolve(root, "results/benchmarks"), { recursive: true });

  await writeFile(
    paths.output,
    JSON.stringify(report, null, 2),
    "utf-8"
  );

  console.log("========== COMPARISON ANALYSIS ==========\n");

  for (const item of comparison) {
  console.log(`Dataset: ${item.dataset}`);

  console.log(
    `On-chain: success ${item.onchain.success_rate_percent}% | gas ${item.onchain.gas.mean ?? "N/A"} | write ${item.onchain.blockchain_write.mean ?? "N/A"} ms | read ${item.onchain.blockchain_read.mean ?? "N/A"} ms`
  );

  console.log(
    `IPFS: success ${item.ipfs.success_rate_percent}% | upload ${item.ipfs.upload.mean ?? "N/A"} ms | download ${item.ipfs.download.mean ?? "N/A"} ms`
  );

  console.log(
    `Hybrid: success ${item.hybrid.success_rate_percent}% | gas ${item.hybrid.gas.mean ?? "N/A"} | upload ${item.hybrid.ipfs_upload.mean ?? "N/A"} ms | blockchain write ${item.hybrid.blockchain_write.mean ?? "N/A"} ms | download ${item.hybrid.ipfs_download.mean ?? "N/A"} ms`
  );

  console.log("-----------------------------------------");
}

  console.log(`\nReport generated: ${paths.output}`);
}

main().catch((error: unknown) => {
  console.error("Comparison analysis failed:", error);
  process.exitCode = 1;
});
