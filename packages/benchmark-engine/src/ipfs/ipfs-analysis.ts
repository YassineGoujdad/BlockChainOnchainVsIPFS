
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

interface BenchmarkRow {
  dataset: string;
  file_size_bytes: number;
  repetition: number;
  upload_time_ms: number | null;
  download_time_ms: number | null;
  end_to_end_time_ms: number | null;
  integrity_verified: boolean;
  status: string;
}

function parseCSVLine(line: string): string[] {
  return line.match(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)!
    .slice(0, -1)
    .map(value => {
      const field = value.slice(0, -1);
      return field.startsWith('"')
        ? field.slice(1, -1).replace(/""/g, '"')
        : field;
    });
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

function standardDeviation(values: number[]): number {
  const average = mean(values);

  const variance = values.reduce(
    (sum, value) => sum + (value - average) ** 2,
    0
  ) / values.length;

  return Math.sqrt(variance);
}

function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);

  const index = Math.ceil(p * sorted.length) - 1;

  return sorted[Math.max(0, index)];
}

async function analyzeIPFS(csvFilename: string): Promise<void> {
  const csvPath = path.resolve("results/benchmarks", csvFilename);

  const content = await readFile(csvPath, "utf8");
  const lines = content.trim().split(/\r?\n/);

  const headers = parseCSVLine(lines[0]);

  const rows: BenchmarkRow[] = lines.slice(1).map(line => {
    const values = parseCSVLine(line);

    const row = Object.fromEntries(
      headers.map((header, index) => [header, values[index]])
    );

    return {
      dataset: row.dataset,
      file_size_bytes: Number(row.file_size_bytes),
      repetition: Number(row.repetition),
      upload_time_ms: row.upload_time_ms === ""
        ? null : Number(row.upload_time_ms),
      download_time_ms: row.download_time_ms === ""
        ? null : Number(row.download_time_ms),
      end_to_end_time_ms: row.end_to_end_time_ms === ""
        ? null : Number(row.end_to_end_time_ms),
      integrity_verified: row.integrity_verified === "true",
      status: row.status
    };
  });

  const datasets = [...new Set(rows.map(row => row.dataset))];

  const summary: Record<string, unknown>[] = [];

  console.log("\n========== IPFS ANALYSIS ==========");

  for (const dataset of datasets) {
    const datasetRows = rows.filter(row => row.dataset === dataset);

    const successful = datasetRows.filter(
      row => row.status === "success"
    );

    const uploadTimes = successful
      .map(row => row.upload_time_ms)
      .filter((value): value is number => value !== null);

    const downloadTimes = successful
      .map(row => row.download_time_ms)
      .filter((value): value is number => value !== null);

    const endToEndTimes = successful
      .map(row => row.end_to_end_time_ms)
      .filter((value): value is number => value !== null);

    const successRate = datasetRows.length === 0
      ? 0
      : successful.length / datasetRows.length * 100;

    const stats = {
      dataset,
      file_size_bytes: datasetRows[0].file_size_bytes,
      total_runs: datasetRows.length,
      successful_runs: successful.length,
      failed_runs: datasetRows.length - successful.length,
      success_rate_percent: successRate,
      integrity_success_rate_percent:
        successful.length === 0
          ? 0
          : successful.filter(row => row.integrity_verified).length /
            successful.length * 100,
      upload_mean_ms: mean(uploadTimes),
      upload_median_ms: median(uploadTimes),
      upload_std_dev_ms: standardDeviation(uploadTimes),
      upload_p95_ms: percentile(uploadTimes, 0.95),
      download_mean_ms: mean(downloadTimes),
      download_median_ms: median(downloadTimes),
      download_std_dev_ms: standardDeviation(downloadTimes),
      download_p95_ms: percentile(downloadTimes, 0.95),
      end_to_end_mean_ms: mean(endToEndTimes),
      end_to_end_median_ms: median(endToEndTimes),
      end_to_end_std_dev_ms: standardDeviation(endToEndTimes),
      end_to_end_p95_ms: percentile(endToEndTimes, 0.95)
    };

    summary.push(stats);

    console.log(`\nDataset: ${dataset}`);
    console.log(`Success rate: ${successRate.toFixed(2)}%`);
    console.log(`Upload mean: ${stats.upload_mean_ms.toFixed(3)} ms`);
    console.log(`Upload median: ${stats.upload_median_ms.toFixed(3)} ms`);
    console.log(`Upload P95: ${stats.upload_p95_ms.toFixed(3)} ms`);
    console.log(`Download mean: ${stats.download_mean_ms.toFixed(3)} ms`);
    console.log(`Download median: ${stats.download_median_ms.toFixed(3)} ms`);
    console.log(`Download P95: ${stats.download_p95_ms.toFixed(3)} ms`);
    console.log(`End-to-end mean: ${stats.end_to_end_mean_ms.toFixed(3)} ms`);
  }

  const outputPath = path.resolve(
    "results/benchmarks",
    "ipfs-summary.json"
  );

  await writeFile(
    outputPath,
    JSON.stringify(summary, null, 2),
    "utf8"
  );

  console.log("\n==================================");
  console.log("IPFS ANALYSIS COMPLETED");
  console.log(`Summary saved to: ${outputPath}`);
}

const csvFilename = process.argv[2];

if (!csvFilename) {
  console.error(
    "Usage: pnpm --filter @dappstoragelab/benchmark-engine exec tsx src/ipfs/ipfs-analysis.ts <csv-filename>"
  );
  process.exitCode = 1;
} else {
  analyzeIPFS(csvFilename).catch(error => {
    console.error("IPFS analysis failed:", error);
    process.exitCode = 1;
  });
}
