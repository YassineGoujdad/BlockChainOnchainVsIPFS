
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

interface BenchmarkRow {
  dataset: string;
  size_bytes: number;
  repetition: number;
  upload_ipfs_ms: number | null;
  blockchain_write_ms: number | null;
  gas_used: number | null;
  blockchain_read_ms: number | null;
  download_ipfs_ms: number | null;
  end_to_end_ms: number | null;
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

function calculateStats(values: number[]) {
  if (values.length === 0) {
    return {
      mean: null,
      median: null,
      std_dev: null,
      p95: null,
    };
  }

  return {
    mean: mean(values),
    median: median(values),
    std_dev: standardDeviation(values),
    p95: percentile(values, 0.95),
  };
}

function getNumber(value: string | undefined): number | null {
  if (value === undefined || value === "") return null;

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

async function analyzeHybrid(csvFilename: string): Promise<void> {
  const csvPath = path.resolve(process.cwd(), csvFilename);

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
      size_bytes: Number(row.size_bytes),
      repetition: Number(row.repetition),
      upload_ipfs_ms: getNumber(row.upload_ipfs_ms),
      blockchain_write_ms: getNumber(row.blockchain_write_ms),
      gas_used: getNumber(row.gas_used),
      blockchain_read_ms: getNumber(row.blockchain_read_ms),
      download_ipfs_ms: getNumber(row.download_ipfs_ms),
      end_to_end_ms: getNumber(row.end_to_end_ms),
      integrity_verified: row.integrity_verified === "true",
      status: row.status,
    };
  });

  const datasets = [...new Set(rows.map(row => row.dataset))];
  const summary: Record<string, unknown>[] = [];

  console.log("\n========== HYBRID ANALYSIS ==========");

  for (const dataset of datasets) {
    const datasetRows = rows.filter(row => row.dataset === dataset);

    const successful = datasetRows.filter(
      row => row.status === "success"
    );

    const extract = (
      field: keyof BenchmarkRow,
      source = successful
    ): number[] =>
      source
        .map(row => row[field])
        .filter((value): value is number => typeof value === "number");

    const uploadStats = calculateStats(extract("upload_ipfs_ms"));
    const writeStats = calculateStats(extract("blockchain_write_ms"));
    const readStats = calculateStats(extract("blockchain_read_ms"));
    const downloadStats = calculateStats(extract("download_ipfs_ms"));
    const endToEndStats = calculateStats(extract("end_to_end_ms"));

    // Include every recorded gas value, even if a later operation failed.
    const gasStats = calculateStats(extract("gas_used", datasetRows));

    const successRate =
      datasetRows.length === 0
        ? 0
        : successful.length / datasetRows.length * 100;

    const integrityRate =
      successful.length === 0
        ? 0
        : successful.filter(row => row.integrity_verified).length /
          successful.length * 100;

    const stats = {
      dataset,
      size_bytes: datasetRows[0].size_bytes,
      total_runs: datasetRows.length,
      successful_runs: successful.length,
      failed_runs: datasetRows.length - successful.length,
      success_rate_percent: successRate,
      integrity_success_rate_percent: integrityRate,

      gas: gasStats,
      upload_ipfs: uploadStats,
      blockchain_write: writeStats,
      blockchain_read: readStats,
      download_ipfs: downloadStats,
      end_to_end: endToEndStats,
    };

    summary.push(stats);

    console.log(`\nDataset: ${dataset}`);
    console.log(`Success rate: ${successRate.toFixed(2)}%`);
    console.log(`Integrity success rate: ${integrityRate.toFixed(2)}%`);

    console.log(`Gas mean: ${gasStats.mean?.toFixed(0) ?? "N/A"}`);
    console.log(`Gas median: ${gasStats.median?.toFixed(0) ?? "N/A"}`);
    console.log(`Gas P95: ${gasStats.p95?.toFixed(0) ?? "N/A"}`);

    console.log(`IPFS upload mean: ${uploadStats.mean?.toFixed(3) ?? "N/A"} ms`);
    console.log(`Blockchain write mean: ${writeStats.mean?.toFixed(3) ?? "N/A"} ms`);
    console.log(`Blockchain read mean: ${readStats.mean?.toFixed(3) ?? "N/A"} ms`);
    console.log(`IPFS download mean: ${downloadStats.mean?.toFixed(3) ?? "N/A"} ms`);
    console.log(`End-to-end mean: ${endToEndStats.mean?.toFixed(3) ?? "N/A"} ms`);
  }

  const outputPath = path.join(
    path.dirname(csvPath),
    "hybrid-summary.json"
  );

  await writeFile(
    outputPath,
    JSON.stringify(summary, null, 2),
    "utf8"
  );

  console.log("\n====================================");
  console.log("HYBRID ANALYSIS COMPLETED");
  console.log(`Summary saved to: ${outputPath}`);
}

const csvFilename = process.argv[2];

if (!csvFilename) {
  console.error(
    "Usage: pnpm --filter @dappstoragelab/benchmark-engine exec tsx src/hybrid/hybrid-analysis.ts <csv-path>"
  );
  process.exitCode = 1;
} else {
  analyzeHybrid(csvFilename).catch(error => {
    console.error("Hybrid analysis failed:", error);
    process.exitCode = 1;
  });
}
