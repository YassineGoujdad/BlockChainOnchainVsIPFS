
"use client";

import { useEffect, useState } from "react";
import {
  Database,
  ShieldCheck,
  Activity,
  Clock,
  FlaskConical,
} from "lucide-react";

import AppShell from "@/components/layout/app-shell";
import KpiCard from "@/components/ui/kpi-card";
import SectionHeader, { PageHeader } from "@/components/ui/section-header";
import StorageOverview from "@/components/dashboard/storage-overview";
import SystemStatus from "@/components/dashboard/system-status";
import {
  getStatisticsOverview,
  type StatisticsOverview,
} from "@/lib/api";

export default function Home() {
  const [statistics, setStatistics] =
    useState<StatisticsOverview | null>(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getStatisticsOverview()
      .then(setStatistics)
      .catch((error) => {
        console.error("Failed to load statistics:", error);
      })
      .finally(() => setLoading(false));
  }, []);

  const formatValue = (value: number | undefined) =>
    loading ? "..." : value?.toLocaleString() ?? "—";

  return (
    <AppShell>
      <PageHeader
        title="Welcome to DAppStorageLab"
        description="Reproducible benchmark platform for decentralized storage architectures."
      />

      <section>
        <SectionHeader
          title="Performance Overview"
          description="Live statistics from PostgreSQL"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Total Files"
            value={formatValue(statistics?.totalFiles)}
            loading={loading}
            description="Across 3 architectures"
            icon={Database}
            iconClassName="bg-primary-soft text-primary"
          />

          <KpiCard
            title="Success Rate"
            value={
              loading
                ? "..."
                : `${statistics?.successRate ?? 0}%`
            }
            loading={loading}
            description="Successful operations"
            icon={ShieldCheck}
            iconClassName="bg-success-soft text-success"
          />

          <KpiCard
            title="Total Operations"
            value={formatValue(statistics?.totalOperations)}
            loading={loading}
            description={`${statistics?.operationsByType.UPLOAD ?? 0} uploads · ${statistics?.operationsByType.RETRIEVE ?? 0} retrieves`}
            icon={Activity}
            iconClassName="bg-info-soft text-info"
          />

          <KpiCard
            title="Average Duration"
            value={
              loading
                ? "..."
                : `${statistics?.averageDuration ?? 0} ms`
            }
            loading={loading}
            description="Average operation latency"
            icon={Clock}
            iconClassName="bg-warning-soft text-warning"
          />
        </div>
      </section>

      <StorageOverview />
      <SystemStatus />

      <section className="flex flex-col gap-4 rounded-xl border border-onchain-line bg-primary-soft/60 p-5 sm:flex-row sm:items-start sm:p-6">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface text-primary shadow-card">
          <FlaskConical size={19} aria-hidden />
        </div>
        <div>
          <h2 className="font-semibold text-ink">
            Research Objective
          </h2>
          <p className="mt-1.5 max-w-4xl text-sm leading-6 text-ink-soft">
            This platform evaluates the performance, gas consumption,
            scalability, latency and reliability of three decentralized
            storage architectures: direct on-chain storage, IPFS storage,
            and hybrid IPFS-blockchain storage.
          </p>
        </div>
      </section>
    </AppShell>
  );
}
