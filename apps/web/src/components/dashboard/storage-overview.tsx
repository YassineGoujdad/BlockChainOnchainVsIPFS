
"use client";

import { useEffect, useState } from "react";
import {
  Blocks,
  HardDrive,
  Network,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

import {
  getStatisticsOverview,
  type StatisticsOverview,
} from "@/lib/api";

const storageMethods = [
  {
    name: "On-chain Storage",
    description: "Store complete file data directly on the blockchain.",
    icon: Blocks,
    color: "text-blue-400",
    background: "bg-blue-500/10",
    details: "Solidity Smart Contract",
    architecture: "ONCHAIN" as const,
  },
  {
    name: "IPFS Storage",
    description: "Store files in a decentralized peer-to-peer network.",
    icon: HardDrive,
    color: "text-purple-400",
    background: "bg-purple-500/10",
    details: "InterPlanetary File System",
    architecture: "IPFS" as const,
  },
  {
    name: "Hybrid Storage",
    description: "Store files on IPFS and their CIDs on the blockchain.",
    icon: Network,
    color: "text-emerald-400",
    background: "bg-emerald-500/10",
    details: "IPFS + Blockchain",
    architecture: "HYBRID" as const,
  },
];

export default function StorageOverview() {
  const [statistics, setStatistics] =
    useState<StatisticsOverview | null>(null);

  useEffect(() => {
    getStatisticsOverview()
      .then(setStatistics)
      .catch((error) =>
        console.error("Failed to load storage statistics:", error),
      );
  }, []);

  const totalFiles = statistics?.totalFiles ?? 0;

  return (
    <section>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Storage Architectures
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Compare the three storage approaches
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {storageMethods.map((method) => {
          const Icon = method.icon;
          const count = statistics
            ? statistics.filesByArchitecture[method.architecture]
            : null;

          const percentage =
            count !== null && totalFiles > 0
              ? ((count / totalFiles) * 100).toFixed(1)
              : "0.0";

          return (
            <div
              key={method.name}
              className="rounded-xl border border-white/10 bg-[#111a2e] p-5 transition hover:border-white/20"
            >
              <div className="flex items-start justify-between">
                <div className={`rounded-xl p-3 ${method.background}`}>
                  <Icon size={24} className={method.color} />
                </div>

                <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-400">
                  <CheckCircle2 size={13} />
                  Available
                </span>
              </div>

              <h3 className="mt-5 font-semibold text-white">
                {method.name}
              </h3>

              <p className="mt-2 min-h-10 text-sm leading-relaxed text-slate-400">
                {method.description}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                <span className="text-xs text-slate-500">
                  {method.details}
                </span>
                <ArrowRight size={16} className="text-slate-500" />
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">
                    Stored Files
                  </span>
                  <span className="font-semibold text-white">
                    {count === null ? "..." : count}
                  </span>
                </div>

                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/5">
                  <div
                    className={`h-full rounded-full ${method.background.replace("/10", "")}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  {percentage}% of total storage records
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
