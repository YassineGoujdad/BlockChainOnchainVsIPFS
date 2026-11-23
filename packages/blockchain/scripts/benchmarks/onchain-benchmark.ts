
import { network } from "hardhat";
import { ethers } from "ethers";
import { mkdir, writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";

const DATASET_SIZES = [
  { label: "23456B", bytes: 23456 },
  { label: "23488B", bytes: 23488 },
  { label: "23520B", bytes: 23520 },
];
const REPETITIONS = 30;

async function main() {
  // Connect to the local simulated Ethereum L1 network
  const { ethers: hardhatEthers } =
    await network.create("hardhatMainnet");

  // Deploy once: deployment cost is excluded from measurements
  const contract =
    await hardhatEthers.deployContract("OnChainStorage");

  await contract.waitForDeployment();

  console.log("Contract:", await contract.getAddress());
  console.log("Starting On-chain benchmark...\n");

  const results: string[] = [
    "dataset,size_bytes,repetition,status,gas_used,execution_time_ms,error",
  ];

  for (const dataset of DATASET_SIZES) {
    console.log(`Testing ${dataset.label}...`);

    // Same deterministic content for every repetition of this size
    const content = ethers.hexlify(
      Buffer.alloc(dataset.bytes, 0x61)
    );

    for (let i = 1; i <= REPETITIONS; i++) {
      const dataId = ethers.keccak256(
        ethers.toUtf8Bytes(
          `DAppStorageLab-${dataset.label}-${i}`
        )
      );

      const start = performance.now();

      try {
        const tx = await contract.store(dataId, content);
        const receipt = await tx.wait();

        if (!receipt) {
          throw new Error("Transaction receipt unavailable");
        }

        const elapsed = performance.now() - start;

        results.push(
          `${dataset.label},${dataset.bytes},${i},success,${receipt.gasUsed},${elapsed.toFixed(3)},`
        );

        console.log(
          `  Run ${i}/${REPETITIONS}: ${receipt.gasUsed} gas | ${elapsed.toFixed(2)} ms`
        );
      } catch (error) {
        const elapsed = performance.now() - start;

        const message =
          error instanceof Error ? error.message : String(error);

        const safeMessage = `"${message.replace(/"/g, '""').replace(/[\r\n]+/g, " ")}"`;

        results.push(
          `${dataset.label},${dataset.bytes},${i},failed,,${elapsed.toFixed(3)},${safeMessage}`
        );

        console.log(`  Run ${i}/${REPETITIONS}: FAILED`);
        console.log(`  ${message}`);
      }
    }

    console.log("");
  }

  await mkdir("results/benchmarks", { recursive: true });

  const filename =
    `results/benchmarks/onchain-${Date.now()}.csv`;

  await writeFile(filename, results.join("\n"), "utf8");

  console.log("Benchmark completed.");
  console.log(`Results saved to: ${filename}`);
}

main().catch((error) => {
  console.error("Benchmark failed:", error);
  process.exitCode = 1;
});