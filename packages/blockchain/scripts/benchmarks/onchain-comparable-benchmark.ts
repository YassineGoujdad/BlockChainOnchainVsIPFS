
import { network } from "hardhat";
import { ethers } from "ethers";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";

const DATASET_SIZES = [
  { label: "1KB", bytes: 1024 },
  { label: "10KB", bytes: 10240 },
  { label: "100KB", bytes: 102400 },
  { label: "1MB", bytes: 1048576 },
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

function csvEscape(value: string): string {
  return `"${value.replace(/"/g, '""').replace(/[\r\n]+/g, " ")}"`;
}

async function main() {
  const { ethers: hardhatEthers } =
    await network.create("hardhatMainnet");

  const contract =
    await hardhatEthers.deployContract("OnChainStorage");

  await contract.waitForDeployment();

  console.log("Contract:", await contract.getAddress());
  console.log("Starting comparable On-chain benchmark...\n");

  const results: string[] = [
    [
      "dataset",
      "size_bytes",
      "repetition",
      "status",
      "gas_used",
      "blockchain_write_ms",
      "blockchain_read_ms",
      "original_sha256",
      "retrieved_sha256",
      "integrity_verified",
      "error",
    ].join(","),
  ];

  for (const dataset of DATASET_SIZES) {
    console.log(`Testing ${dataset.label}...`);

    for (let i = 1; i <= REPETITIONS; i++) {
      const original = generateDataset(dataset.bytes, i);
      const originalHash = sha256(original);
      const content = ethers.hexlify(original);

      const dataId = ethers.keccak256(
        ethers.toUtf8Bytes(
          `DAppStorageLab-comparable-${dataset.label}-${i}`
        )
      );

      let gasUsed = "";
      let writeTime = "";
      let readTime = "";
      let retrievedHash = "";
      let integrity = "";

      const startWrite = performance.now();

      try {
        const tx = await contract.store(dataId, content);
        const receipt = await tx.wait();

        if (!receipt) {
          throw new Error("Transaction receipt unavailable");
        }

        writeTime = (performance.now() - startWrite).toFixed(3);
        gasUsed = receipt.gasUsed.toString();

        const startRead = performance.now();
        const retrieved = await contract.retrieve(dataId);
        readTime = (performance.now() - startRead).toFixed(3);

        const retrievedBuffer = Buffer.from(
          ethers.getBytes(retrieved)
        );

        retrievedHash = sha256(retrievedBuffer);
        const verified =
          retrievedBuffer.length === original.length &&
          retrievedHash === originalHash;

        integrity = verified ? "true" : "false";

        if (!verified) {
          throw new Error("SHA-256 integrity verification failed");
        }

        results.push([
          dataset.label,
          dataset.bytes,
          i,
          "success",
          gasUsed,
          writeTime,
          readTime,
          originalHash,
          retrievedHash,
          integrity,
          "",
        ].join(","));

        console.log(
          `  Run ${i}/${REPETITIONS}: ${gasUsed} gas | Write ${writeTime} ms | Read ${readTime} ms | Integrity OK`
        );
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);

        results.push([
          dataset.label,
          dataset.bytes,
          i,
          "failed",
          gasUsed,
          writeTime,
          readTime,
          originalHash,
          retrievedHash,
          integrity,
          csvEscape(message),
        ].join(","));

        console.log(`  Run ${i}/${REPETITIONS}: FAILED`);
        console.log(`  ${message}`);
      }
    }

    console.log("");
  }

  await mkdir("results/benchmarks", { recursive: true });

  const filename =
    `results/benchmarks/onchain-comparable-${Date.now()}.csv`;

  await writeFile(filename, results.join("\n"), "utf8");

  console.log("Benchmark completed.");
  console.log(`Results saved to: ${filename}`);
}

main().catch((error) => {
  console.error("Benchmark failed:", error);
  process.exitCode = 1;
});
