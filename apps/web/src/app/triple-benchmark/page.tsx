import AppShell from "@/components/layout/app-shell";
import { PageHeader } from "@/components/ui/section-header";
import TripleBenchmark from "./triple-benchmark";

export default function TripleBenchmarkPage() {
  return (
    <AppShell>
      <PageHeader
        title="Triple Upload Benchmark"
        description="Upload one file and store it with On-chain, IPFS and Hybrid storage in a single run, then compare the outcomes, gas cost and data integrity."
      />

      <TripleBenchmark />
    </AppShell>
  );
}
