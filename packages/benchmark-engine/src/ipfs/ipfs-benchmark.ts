
import { createHash } from "node:crypto";
import { initializeCSV, appendCSVRow } from "./csv-writer.js";

const IPFS_API = "http://127.0.0.1:5001/api/v0";

const REPETITIONS = 30;

const DATASET_SIZES = [
  { name: "1KB", bytes: 1024 },
  { name: "10KB", bytes: 10 * 1024 },
  { name: "100KB", bytes: 100 * 1024 },
  { name: "1MB", bytes: 1024 * 1024 }
];

interface IPFSNode {
  ID: string;
  AgentVersion: string;
}

interface IPFSAddResult {
  Hash: string;
}

interface BenchmarkResult {
  dataset: string;
  fileSizeBytes: number;
  repetition: number;
  cid: string;
  uploadTimeMs: number | null;
  downloadTimeMs: number | null;
  endToEndTimeMs: number | null;
  originalSHA256: string;
  downloadedSHA256: string;
  integrityVerified: boolean;
  status: "success" | "failed";
  error: string;
}

function calculateSHA256(data: Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

// Generate deterministic content that changes for each repetition.
function generateDataset(size: number, repetition: number): Buffer {
  const data = Buffer.allocUnsafe(size);

  let seed = repetition;

  for (let i = 0; i < size; i++) {
    seed = (seed * 31 + i + 17) >>> 0;
    data[i] = seed & 0xff;
  }

  return data;
}

async function checkIPFSConnection(): Promise<void> {
  const response = await fetch(`${IPFS_API}/id`, {
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(`IPFS connection failed: HTTP ${response.status}`);
  }

  const node = await response.json() as IPFSNode;

  console.log("\nIPFS connection successful!");
  console.log(`Peer ID: ${node.ID}`);
  console.log(`Agent Version: ${node.AgentVersion}`);
}

async function uploadToIPFS(data: Buffer): Promise<string> {
  const formData = new FormData();

  const blob = new Blob([new Uint8Array(data)], {
    type: "application/octet-stream"
  });

  formData.append("file", blob, "benchmark.bin");

  const response = await fetch(`${IPFS_API}/add?pin=true`, {
    method: "POST",
    body: formData
  });

  if (!response.ok) {
    throw new Error(`IPFS upload failed: HTTP ${response.status}`);
  }

  const result = await response.text();
  const lines = result.trim().split("\n");

  const lastResult = JSON.parse(
    lines[lines.length - 1]
  ) as IPFSAddResult;

  if (!lastResult.Hash) {
    throw new Error("IPFS did not return a valid CID.");
  }

  return lastResult.Hash;
}

async function downloadFromIPFS(cid: string): Promise<Buffer> {
  const response = await fetch(
    `${IPFS_API}/cat?arg=${encodeURIComponent(cid)}`,
    { method: "POST" }
  );

  if (!response.ok) {
    throw new Error(`IPFS download failed: HTTP ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();

  return Buffer.from(arrayBuffer);
}

async function runBenchmark(): Promise<void> {
  console.log("======================================");
  console.log(" DAppStorageLab - IPFS Benchmark");
  console.log("======================================");

  await checkIPFSConnection();

  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-");

  const csvPath = await initializeCSV(
    `ipfs-${timestamp}.csv`,
    [
      "dataset",
      "file_size_bytes",
      "repetition",
      "cid",
      "upload_time_ms",
      "download_time_ms",
      "end_to_end_time_ms",
      "original_sha256",
      "downloaded_sha256",
      "integrity_verified",
      "status",
      "error"
    ]
  );

  console.log(`\nCSV output: ${csvPath}`);

  let totalSuccess = 0;
  let totalFailed = 0;

  for (const dataset of DATASET_SIZES) {
    console.log(`\n========== ${dataset.name} ==========`);
    console.log(`File size: ${dataset.bytes} bytes`);

    for (let repetition = 1; repetition <= REPETITIONS; repetition++) {
      const data = generateDataset(dataset.bytes, repetition);
      const originalSHA256 = calculateSHA256(data);

      const result: BenchmarkResult = {
        dataset: dataset.name,
        fileSizeBytes: dataset.bytes,
        repetition,
        cid: "",
        uploadTimeMs: null,
        downloadTimeMs: null,
        endToEndTimeMs: null,
        originalSHA256,
        downloadedSHA256: "",
        integrityVerified: false,
        status: "failed",
        error: ""
      };

      const endToEndStart = performance.now();

      try {
        // Upload measurement
        const uploadStart = performance.now();

        result.cid = await uploadToIPFS(data);

        result.uploadTimeMs =
          performance.now() - uploadStart;

        // Download measurement
        const downloadStart = performance.now();

        const downloadedData = await downloadFromIPFS(result.cid);

        result.downloadTimeMs =
          performance.now() - downloadStart;

        // Integrity verification
        result.downloadedSHA256 =
          calculateSHA256(downloadedData);

        result.integrityVerified =
          result.originalSHA256 === result.downloadedSHA256 &&
          downloadedData.length === dataset.bytes;

        if (!result.integrityVerified) {
          throw new Error("Data integrity verification failed.");
        }

        result.status = "success";
        totalSuccess++;

      } catch (error) {
        result.error = error instanceof Error
          ? error.message
          : String(error);

        totalFailed++;
      } finally {
        result.endToEndTimeMs =
          performance.now() - endToEndStart;

        // Save every repetition, including failures.
        await appendCSVRow(csvPath, [
          result.dataset,
          result.fileSizeBytes,
          result.repetition,
          result.cid,
          result.uploadTimeMs ?? "",
          result.downloadTimeMs ?? "",
          result.endToEndTimeMs,
          result.originalSHA256,
          result.downloadedSHA256,
          result.integrityVerified,
          result.status,
          result.error
        ]);

        const uploadDisplay = result.uploadTimeMs === null
          ? "N/A"
          : `${result.uploadTimeMs.toFixed(3)} ms`;

        const downloadDisplay = result.downloadTimeMs === null
          ? "N/A"
          : `${result.downloadTimeMs.toFixed(3)} ms`;

        console.log(
          `[${repetition}/${REPETITIONS}] ` +
          `${result.status.toUpperCase()} | ` +
          `Upload: ${uploadDisplay} | ` +
          `Download: ${downloadDisplay} | ` +
          `Integrity: ${result.integrityVerified}`
        );
      }
    }
  }

  console.log("\n======================================");
  console.log(" IPFS BENCHMARK COMPLETED");
  console.log("======================================");
  console.log(`Total experiments: ${totalSuccess + totalFailed}`);
  console.log(`Successful: ${totalSuccess}`);
  console.log(`Failed: ${totalFailed}`);
  console.log(`CSV: ${csvPath}`);
}

runBenchmark().catch(error => {
  console.error("\nBenchmark execution failed:", error);
  process.exitCode = 1;
});
