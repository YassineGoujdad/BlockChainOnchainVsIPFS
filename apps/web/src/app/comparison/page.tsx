"use client";

import { useEffect, useState } from "react";
import { BarChart3 } from "lucide-react";
import {getArchitectureStatistics,type ArchitectureStatistics,} from "@/lib/api";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
export default function ComparisonPage() {
  const [statistics, setStatistics] = useState<ArchitectureStatistics[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getArchitectureStatistics()
      .then(setStatistics)
      .catch(() => setError("Unable to load comparison statistics."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#080e1b]">
    <Sidebar />

    <main className="ml-64 min-h-screen">
      <Header />

      <div className="space-y-8 p-8">
        <section>
          <h1 className="text-2xl font-bold text-white">
            Storage Comparison
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Compare the performance and reliability of On-chain, IPFS and
            Hybrid storage architectures.
          </p>
        </section>

        {loading && (
          <p className="text-sm text-slate-400">
            Loading comparison statistics...
          </p>
        )}

        {error && (
          <p className="text-sm text-red-400">{error}</p>
        )}

        {!loading && !error && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {statistics.map((item) => (
              <div
                key={item.architecture}
                className="space-y-4 rounded-xl border border-slate-800 bg-[#0d1628] p-6"
              >
                <h2 className="text-lg font-semibold text-white">
                  {item.architecture}
                </h2>

                <div className="space-y-3 text-sm">
                  <p className="text-slate-400">
                    Total files: <span className="text-white">{item.totalFiles}</span>
                  </p>
                  <p className="text-slate-400">
                    Total operations: <span className="text-white">{item.totalOperations}</span>
                  </p>
                  <p className="text-slate-400">
                    Uploads: <span className="text-white">{item.uploads}</span>
                  </p>
                  <p className="text-slate-400">
                    Retrieves: <span className="text-white">{item.retrieves}</span>
                  </p>
                  <p className="text-slate-400">
                    Success rate: <span className="text-emerald-400">{item.successRate}%</span>
                  </p>
                  <p className="text-slate-400">
                    Average duration: <span className="text-white">{item.averageDuration} ms</span>
                  </p>
                  <p className="text-slate-400">
                    Average gas: <span className="text-white">
                      {item.averageGasUsed === null
                        ? "N/A"
                        : item.averageGasUsed.toLocaleString()}
                    </span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  </div>
  );
}