
import { network } from "hardhat";
import { ethers } from "ethers";
import { mkdir, writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { createHash } from "node:crypto";

const IPFS_API = "http://127.0.0.1:5001/api/v0";

const DATASET_SIZES = [
  { label: "1KB", bytes: 1024 },
  { label: "10KB", bytes: 10 * 1024 },
  { label: "100KB", bytes: 100 * 1024 },
  { label: "1MB", bytes: 1024 * 1024 },
];

const REPETITIONS = 30;

function generateDataset(size: number, repetition: number): Buffer {
  const data = Buffer.allocUnsafe(size);
  let seed = repetition;

  for (let i = 0; i < size; i++) {
    seed = (seed * 31 + i + 17) >>> 0;
    data[i] = seed & 0xff;
  }

  return data;
}

function sha256(data: Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

function csv(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

async function uploadToIPFS(data: Buffer): Promise<string> {
  const form = new FormData();

  form.append(
    "file",
    new Blob([new Uint8Array(data)]),
    "benchmark.bin"
  );

  const response = await fetch(`${IPFS_API}/add?pin=true`, {
    method: "POST",
    body: form,
  });

  if (!response.ok) {
    throw new Error(`IPFS upload failed: ${await response.text()}`);
  }

  const responseText = await response.text();
  const lines = responseText.trim().split("\n");
  const result = JSON.parse(lines[lines.length - 1]);

  if (!result.Hash) {
    throw new Error("IPFS did not return a CID");
  }

  return result.Hash;
}

async function downloadFromIPFS(cid: string): Promise<Buffer> {
  const response = await fetch(
    `${IPFS_API}/cat?arg=${encodeURIComponent(cid)}`,
    { method: "POST" }
  );

  if (!response.ok) {
    throw new Error(`IPFS download failed: ${await response.text()}`);
  }

  return Buffer.from(await response.arrayBuffer());
}

async function checkIPFSConnection(): Promise<void> {
  const response = await fetch(`${IPFS_API}/id`, {
    method: "POST",
  });

  if (!response.ok) {
    throw new Error("Cannot connect to the local IPFS node");
  }

  console.log("IPFS node connected.");
}

async function main() {
  await checkIPFSConnection();

  // Connect to the local simulated Ethereum L1 network
  const { ethers: hardhatEthers } =
    await network.create("hardhatMainnet");

  // Deployment is excluded from benchmark measurements
  const contract =
    await hardhatEthers.deployContract("IPFSStorage");

  await contract.waitForDeployment();

  console.log("Contract:", await contract.getAddress());
  console.log("Starting Hybrid benchmark...\n");

  const headers = [
    "dataset",
    "size_bytes",
    "repetition",
    "cid",
    "upload_ipfs_ms",
    "blockchain_write_ms",
    "gas_used",
    "blockchain_read_ms",
    "download_ipfs_ms",
    "end_to_end_ms",
    "original_sha256",
    "downloaded_sha256",
    "integrity_verified",
    "status",
    "error",
  ];

  const results: string[] = [headers.join(",")];

  for (const dataset of DATASET_SIZES) {
    console.log(`Testing ${dataset.label}...`);

    for (let i = 1; i <= REPETITIONS; i++) {
      const totalStart = performance.now();

      let cid = "";
      let uploadTime = 0;
      let writeTime = 0;
      let gasUsed = "";
      let readTime = 0;
      let downloadTime = 0;
      let originalHash = "";
      let downloadedHash = "";
      let integrityVerified = false;

      try {
        const content = generateDataset(dataset.bytes, i);
        originalHash = sha256(content);

        // 1. Upload file to IPFS
        const uploadStart = performance.now();
        cid = await uploadToIPFS(content);
        uploadTime = performance.now() - uploadStart;

        // Unique ID for every repetition
        const fileId = ethers.keccak256(
          ethers.toUtf8Bytes(
            `DAppStorageLab-Hybrid-${dataset.label}-${i}`
          )
        );

        // 2. Store CID on blockchain
        const writeStart = performance.now();

        const tx = await contract.storeCID(fileId, cid);
        const receipt = await tx.wait();

        if (!receipt) {
          throw new Error("Transaction receipt unavailable");
        }

        writeTime = performance.now() - writeStart;
        gasUsed = receipt.gasUsed.toString();

        // 3. Read CID from blockchain
        const readStart = performance.now();
        const retrievedCID = await contract.retrieveCID(fileId);
        readTime = performance.now() - readStart;

        if (retrievedCID !== cid) {
          throw new Error("Retrieved CID does not match stored CID");
        }

        // 4. Download file from IPFS
        const downloadStart = performance.now();
        const downloadedContent = await downloadFromIPFS(retrievedCID);
        downloadTime = performance.now() - downloadStart;

        // 5. Verify integrity
        downloadedHash = sha256(downloadedContent);

        integrityVerified =
          originalHash === downloadedHash &&
          content.length === downloadedContent.length;

        if (!integrityVerified) {
          throw new Error("SHA-256 integrity verification failed");
        }

        const totalTime = performance.now() - totalStart;

        results.push([
          csv(dataset.label),
          dataset.bytes,
          i,
          csv(cid),
          uploadTime.toFixed(3),
          writeTime.toFixed(3),
          gasUsed,
          readTime.toFixed(3),
          downloadTime.toFixed(3),
          totalTime.toFixed(3),
          csv(originalHash),
          csv(downloadedHash),
          integrityVerified,
          "success",
          '""',
        ].join(","));

        console.log(
          `  Run ${i}/${REPETITIONS}: ` +
          `${gasUsed} gas | ` +
          `${totalTime.toFixed(2)} ms | ` +
          `Integrity: OK`
        );
      } catch (error) {
        const totalTime = performance.now() - totalStart;

        const message =
          error instanceof Error ? error.message : String(error);

        results.push([
          csv(dataset.label),
          dataset.bytes,
          i,
          csv(cid),
          uploadTime.toFixed(3),
          writeTime.toFixed(3),
          gasUsed,
          readTime.toFixed(3),
          downloadTime.toFixed(3),
          totalTime.toFixed(3),
          csv(originalHash),
          csv(downloadedHash),
          integrityVerified,
          "failed",
          csv(message.replace(/[\r\n]+/g, " ")),
        ].join(","));

        console.log(`  Run ${i}/${REPETITIONS}: FAILED`);
        console.log(`  ${message}`);
      }
    }

    console.log("");
  }

  await mkdir("results/benchmarks", { recursive: true });

  const filename =
    `results/benchmarks/hybrid-${Date.now()}.csv`;

  await writeFile(filename, results.join("\n"), "utf8");

  console.log("Hybrid benchmark completed.");
  console.log(`Results saved to: ${filename}`);
}

main().catch((error) => {
  console.error("Hybrid benchmark failed:", error);
  process.exitCode = 1;
});
