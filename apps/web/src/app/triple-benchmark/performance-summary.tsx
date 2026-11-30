"use client";

import { CircleCheck, CircleX, FileText, Gauge, ListChecks, Timer } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TripleBenchmarkResponse } from "@/lib/api";
import {
  AXIS_PROPS,
  CHART_COLORS,
  GRID_STYLE,
  TOOLTIP_CURSOR,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_STYLE,
} from "@/lib/design-tokens";
import { formatBytes } from "@/lib/utils";
import { Card, CardHeader } from "@/components/ui/card";
import KpiCard from "@/components/ui/kpi-card";
import ChartCard from "@/components/ui/chart-card";
import ArchBadge from "@/components/ui/arch-badge";
import Badge from "@/components/ui/badge";
import { ARCH_META, ARCH_ORDER, formatDuration, parseGas } from "./benchmark-model";

interface PerformanceSummaryProps {
  data: TripleBenchmarkResponse;
  /** Browser-measured request round-trip (network + transfer + server time). */
  roundTripMs: number;
}

export default function PerformanceSummary({ data, roundTripMs }: PerformanceSummaryProps) {
  const successCount = ARCH_ORDER.filter((a) => data.results[a].success).length;

  // Only real values returned by the backend: gas for architectures that sent a transaction.
  const gasData = (["onchain", "hybrid"] as const).flatMap((arch) => {
    const result = data.results[arch];
    const gas = result.success ? parseGas(result.gasUsed) : null;
    return gas === null
      ? []
      : [{ name: ARCH_META[arch].title, gas, color: arch === "onchain" ? CHART_COLORS.onchain : CHART_COLORS.hybrid }];
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Total benchmark duration"
          value={formatDuration(data.totalDurationMs)}
          description="Server-side, all three uploads combined"
          icon={Timer}
          iconClassName="bg-primary-soft text-primary"
        />
        <KpiCard
          title="Successful uploads"
          value={`${successCount}/3`}
          description={
            successCount === 3
              ? "All architectures succeeded"
              : successCount === 0
                ? "No architecture succeeded"
                : `${3 - successCount} architecture${3 - successCount > 1 ? "s" : ""} failed`
          }
          icon={ListChecks}
          iconClassName={
            successCount === 3
              ? "bg-success-soft text-success"
              : successCount === 0
                ? "bg-danger-soft text-danger"
                : "bg-warning-soft text-warning"
          }
        />
        <KpiCard
          title="Request round-trip"
          value={formatDuration(roundTripMs)}
          description="Measured in the browser, includes file transfer"
          icon={Gauge}
          iconClassName="bg-info-soft text-info"
        />
        <KpiCard
          title="File size"
          value={formatBytes(data.fileSize)}
          description={`${data.fileSize.toLocaleString()} bytes`}
          icon={FileText}
          iconClassName="bg-surface-muted text-muted ring-1 ring-line"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card padding="lg" className="lg:col-span-2">
          <CardHeader
            title="Architecture outcome"
            description="Result reported by the backend for each architecture."
          />
          <ul className="divide-y divide-line">
            {ARCH_ORDER.map((arch) => {
              const ok = data.results[arch].success;
              return (
                <li key={arch} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <ArchBadge arch={ARCH_META[arch].key} />
                  {ok ? (
                    <Badge tone="success" icon={<CircleCheck size={12} aria-hidden />}>
                      Succeeded
                    </Badge>
                  ) : (
                    <Badge tone="danger" icon={<CircleX size={12} aria-hidden />}>
                      Failed
                    </Badge>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="mt-5 rounded-lg bg-surface-muted p-3 text-xs leading-5 text-muted ring-1 ring-line">
            The API reports only the combined duration. Individual upload times per architecture
            are not returned, so they are not shown here.
          </p>
        </Card>

        <ChartCard
          title="Gas used per transaction"
          description="On-chain vs Hybrid, from this run. IPFS does not send a blockchain transaction."
          className="lg:col-span-3"
          heightClassName="h-[260px]"
        >
          {gasData.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-line-strong bg-surface-muted/60 px-6 text-center text-sm text-muted">
              No gas data: neither the On-chain nor the Hybrid upload returned a transaction.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={gasData} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
                <CartesianGrid {...GRID_STYLE} horizontal={false} vertical />
                <XAxis
                  type="number"
                  {...AXIS_PROPS}
                  tickFormatter={(v: number) => v.toLocaleString()}
                />
                <YAxis type="category" dataKey="name" {...AXIS_PROPS} width={72} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  labelStyle={TOOLTIP_LABEL_STYLE}
                  cursor={TOOLTIP_CURSOR}
                  formatter={(value) => [Number(value).toLocaleString(), "Gas used"]}
                />
                <Bar dataKey="gas" name="Gas used" radius={[0, 4, 4, 0]} maxBarSize={36}>
                  {gasData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  );
}

