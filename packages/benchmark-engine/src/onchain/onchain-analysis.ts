
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

interface BenchmarkRow {
  dataset: string;
  size_bytes: number;
  repetition: number;
  status: string;
  gas_used: string;
  blockchain_write_ms: string;
  blockchain_read_ms: string;
  integrity_verified: string;
}

function parseCSVLine(line: string): string[] {
  const values: string[] = [];
  let current = "";
  let insideQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (insideQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === "," && !insideQuotes) {
      values.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  values.push(current);
  return values;
}

function mean(values: number[]): number | null {
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function median(values: number[]): number | null {
  if (!values.length) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

function standardDeviation(values: number[]): number | null {
  if (!values.length) return null;

  const average = mean(values)!;
  const variance =
    values.reduce((sum, value) => sum + (value - average) ** 2, 0) /
    values.length;

  return Math.sqrt(variance);
}

function percentile95(values: number[]): number | null {
  if (!values.length) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.ceil(0.95 * sorted.length) - 1;

  return sorted[index];
}

function statistics(values: number[]) {
  return {
    count: values.length,
    mean: mean(values),
    median: median(values),
    standard_deviation: standardDeviation(values),
    p95: percentile95(values),
  };
}

async function main() {
  const inputFile = process.argv[2];

  if (!inputFile) {
    throw new Error(
      "Usage: tsx src/onchain/onchain-analysis.ts <csv-file>"
    );
  }

  const csvPath = path.resolve(process.cwd(), inputFile);
  const content = await readFile(csvPath, "utf8");

  const lines = content.trim().split(/\r?\n/);
  const headers = parseCSVLine(lines[0]);

  const rows: BenchmarkRow[] = lines.slice(1).map((line) => {
    const values = parseCSVLine(line);
    const record = Object.fromEntries(
      headers.map((header, index) => [header, values[index] ?? ""])
    );

    return {
      dataset: record.dataset,
      size_bytes: Number(record.size_bytes),
      repetition: Number(record.repetition),
      status: record.status,
      gas_used: record.gas_used,
      blockchain_write_ms: record.blockchain_write_ms,
      blockchain_read_ms: record.blockchain_read_ms,
      integrity_verified: record.integrity_verified,
    };
  });

  const datasets = [...new Set(rows.map((row) => row.dataset))];

  const summary = {
    benchmark: "On-chain",
    source_file: path.basename(csvPath),
    total_experiments: rows.length,
    repetitions_per_dataset: 30,
    statistics_method: {
      standard_deviation: "Population standard deviation",
      p95: "Nearest-rank percentile",
    },
    results: datasets.map((dataset) => {
      const datasetRows = rows.filter(
        (row) => row.dataset === dataset
      );

      const successful = datasetRows.filter(
        (row) => row.status === "success"
      );

      const failed = datasetRows.filter(
        (row) => row.status === "failed"
      );

      const gas = successful
        .map((row) => Number(row.gas_used))
        .filter(Number.isFinite);

      const writeTimes = successful
        .map((row) => Number(row.blockchain_write_ms))
        .filter(Number.isFinite);

      const readTimes = successful
        .map((row) => Number(row.blockchain_read_ms))
        .filter(Number.isFinite);

      const verified = successful.filter(
        (row) => row.integrity_verified === "true"
      ).length;

      return {
        dataset,
        size_bytes: datasetRows[0].size_bytes,
        total_runs: datasetRows.length,
        successful_runs: successful.length,
        failed_runs: failed.length,
        success_rate_percent:
          (successful.length / datasetRows.length) * 100,
        integrity_verified_runs: verified,
        integrity_rate_percent: successful.length
          ? (verified / successful.length) * 100
          : null,
        gas: statistics(gas),
        blockchain_write_ms: statistics(writeTimes),
        blockchain_read_ms: statistics(readTimes),
      };
    }),
  };

  const outputPath = path.join(
    path.dirname(csvPath),
    "onchain-comparable-summary.json"
  );

  await writeFile(
    outputPath,
    JSON.stringify(summary, null, 2),
    "utf8"
  );

  console.log("========== ON-CHAIN ANALYSIS ==========\n");

  for (const result of summary.results) {
    console.log(`Dataset: ${result.dataset}`);
    console.log(
      `Success rate: ${result.success_rate_percent.toFixed(2)}%`
    );
    console.log(
      `Integrity rate: ${
        result.integrity_rate_percent === null
          ? "N/A"
          : result.integrity_rate_percent.toFixed(2) + "%"
      }`
    );

    console.log("Gas:", result.gas);
    console.log("Write time (ms):", result.blockchain_write_ms);
    console.log("Read time (ms):", result.blockchain_read_ms);
    console.log("");
  }

  console.log("Summary saved to:", outputPath);
}

main().catch((error) => {
  console.error("Analysis failed:", error);
  process.exitCode = 1;
});
