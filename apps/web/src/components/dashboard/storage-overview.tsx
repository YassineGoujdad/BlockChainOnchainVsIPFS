
"use client";

import { useEffect, useState } from "react";
import {
  Blocks,
  HardDrive,
  Network,
  CheckCircle2,
} from "lucide-react";

import {
  getStatisticsOverview,
  type StatisticsOverview,
} from "@/lib/api";
import { ARCH_COLORS } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import Badge from "@/components/ui/badge";
import SectionHeader from "@/components/ui/section-header";

const storageMethods = [
  {
    name: "On-chain Storage",
    description: "Store complete file data directly on the blockchain.",
    icon: Blocks,
    details: "Solidity Smart Contract",
    architecture: "ONCHAIN" as const,
  },
  {
    name: "IPFS Storage",
    description: "Store files in a decentralized peer-to-peer network.",
    icon: HardDrive,
    details: "InterPlanetary File System",
    architecture: "IPFS" as const,
  },
  {
    name: "Hybrid Storage",
    description: "Store files on IPFS and their CIDs on the blockchain.",
    icon: Network,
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
      <SectionHeader
        title="Storage Architectures"
        description="Compare the three storage approaches"
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {storageMethods.map((method) => {
          const Icon = method.icon;
          const arch = ARCH_COLORS[method.architecture];
          const count = statistics
            ? statistics.filesByArchitecture[method.architecture]
            : null;

          const percentage =
            count !== null && totalFiles > 0
              ? ((count / totalFiles) * 100).toFixed(1)
              : "0.0";

          return (
            <Card
              key={method.name}
              interactive
              className={cn("relative overflow-hidden", arch.hoverBorder)}
            >
              <span className={cn("absolute inset-x-0 top-0 h-1", arch.solid)} aria-hidden />

              <div className="flex items-start justify-between gap-3">
                <div className={cn("flex h-11 w-11 items-center justify-center rounded-lg", arch.bg, arch.text)}>
                  <Icon size={22} aria-hidden />
                </div>

                <Badge tone="success" icon={<CheckCircle2 size={12} aria-hidden />}>
                  Available
                </Badge>
              </div>

              <h3 className="mt-4 text-base font-semibold text-ink">
                {method.name}
              </h3>

              <p className="mt-1 min-h-10 text-sm leading-5 text-muted">
                {method.description}
              </p>

              <p className={cn("mt-3 text-xs font-medium", arch.text)}>
                {method.details}
              </p>

              <div className="mt-5 border-t border-line pt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-muted">
                    Stored Files
                  </span>
                  <span className="tabular text-xl font-semibold text-ink">
                    {count === null ? "..." : count}
                  </span>
                </div>

                <div
                  className="mt-2.5 h-2 overflow-hidden rounded-full bg-surface-muted ring-1 ring-inset ring-line"
                  role="progressbar"
                  aria-valuenow={Number(percentage)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${method.name} share of stored files`}
                >
                  <div
                    className={cn("h-full rounded-full transition-[width] duration-500", arch.solid)}
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <p className="tabular mt-2 text-xs text-muted">
                  <span className="font-semibold text-ink-soft">{percentage}%</span> of total storage records
                </p>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
