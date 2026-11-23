
"use client";

import { useEffect, useState } from "react";
import {
  Database,
  ShieldCheck,
  Fuel,
  Clock,
} from "lucide-react";

import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import StatCard from "@/components/dashboard/stat-card";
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
    <div className="min-h-screen bg-[#080e1b]">
      <Sidebar />

      <main className="ml-64 min-h-screen">
        <Header />

        <div className="space-y-8 p-8">
          <section>
            <h1 className="text-2xl font-bold text-white">
              Welcome to DAppStorageLab
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Reproducible benchmark platform for decentralized storage
              architectures.
            </p>
          </section>

          <section>
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-white">
                Performance Overview
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Live statistics from PostgreSQL
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Total Files"
                value={formatValue(statistics?.totalFiles)}
                description="Across 3 architectures"
                icon={Database}
                iconColor="bg-blue-500/10 text-blue-400"
              />

              <StatCard
                title="Success Rate"
                value={
                  loading
                    ? "..."
                    : `${statistics?.successRate ?? 0}%`
                }
                description="Successful operations"
                icon={ShieldCheck}
                iconColor="bg-emerald-500/10 text-emerald-400"
              />

              <StatCard
                title="Total Operations"
                value={formatValue(statistics?.totalOperations)}
                description={`${statistics?.operationsByType.UPLOAD ?? 0} uploads · ${statistics?.operationsByType.RETRIEVE ?? 0} retrieves`}
                icon={Fuel}
                iconColor="bg-purple-500/10 text-purple-400"
              />

              <StatCard
                title="Average Duration"
                value={
                  loading
                    ? "..."
                    : `${statistics?.averageDuration ?? 0} ms`
                }
                description="Average operation latency"
                icon={Clock}
                iconColor="bg-amber-500/10 text-amber-400"
              />
            </div>
          </section>

          <StorageOverview />
          <SystemStatus />

          <section className="rounded-xl border border-blue-500/20 bg-blue-500/[0.05] p-6">
            <h2 className="font-semibold text-white">
              Research Objective
            </h2>
            <p className="mt-2 max-w-4xl text-sm leading-7 text-slate-400">
              This platform evaluates the performance, gas consumption,
              scalability, latency and reliability of three decentralized
              storage architectures: direct on-chain storage, IPFS storage,
              and hybrid IPFS-blockchain storage.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
