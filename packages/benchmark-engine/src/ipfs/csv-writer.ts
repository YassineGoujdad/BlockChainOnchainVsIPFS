
import { mkdir, appendFile } from "node:fs/promises";
import path from "node:path";

export async function initializeCSV(
  filename: string,
  headers: string[]
): Promise<string> {
  const outputDir = path.resolve("results/benchmarks");

  await mkdir(outputDir, { recursive: true });

  const filePath = path.join(outputDir, filename);

  await appendFile(filePath, headers.join(",") + "\n", "utf8");

  return filePath;
}

export async function appendCSVRow(
  filePath: string,
  values: (string | number | boolean)[]
): Promise<void> {
  const row = values.map(value => {
    const text = String(value);

    return `"${text.replace(/"/g, '""')}"`;
  }).join(",");

  await appendFile(filePath, row + "\n", "utf8");
}