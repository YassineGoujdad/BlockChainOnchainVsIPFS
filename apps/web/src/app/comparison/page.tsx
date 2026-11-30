
"use client";

import { useEffect, useState } from "react";
import {
  getArchitectureStatistics,
  getAdvancedAnalysis,
  type ArchitectureStatistics,
  type AdvancedAnalysis,
  type StatisticalMetric
} from "@/lib/api";
import AppShell from "@/components/layout/app-shell";
import { Trophy, Filter, Database, CalendarClock, Lightbulb } from "lucide-react";

import {
  BarChart,
  Bar,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import {
  ARCH_COLORS,
  CHART_COLORS,
  DASHED,
  TOOLTIP_STYLE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_CURSOR,
  TOOLTIP_LINE_CURSOR,
  GRID_STYLE,
  AXIS_PROPS,
  LEGEND_PROPS,
  toArchKey,
  type ArchitectureKey,
} from "@/lib/design-tokens";
import { cn } from "@/lib/utils";
import { Card, CardHeader, DataRow, IconTile } from "@/components/ui/card";
import SectionHeader, { PageHeader } from "@/components/ui/section-header";
import KpiCard from "@/components/ui/kpi-card";
import ChartCard from "@/components/ui/chart-card";
import ArchBadge, { ArchSwatch } from "@/components/ui/arch-badge";
import { TableShell, Th, Td, trClass, NA } from "@/components/ui/table";
import { Select } from "@/components/ui/form";
import LoadingSpinner from "@/components/ui/loading-spinner";
import ErrorAlert from "@/components/ui/error-alert";

/* Shared, presentation-only chart props */
const lineProps = {
  type: "monotone" as const,
  strokeWidth: 2,
  dot: { r: 4, strokeWidth: 2, fill: "#ffffff" },
  activeDot: { r: 5, strokeWidth: 2, stroke: "#ffffff" },
};
const barProps = { radius: [4, 4, 0, 0] as [number, number, number, number], maxBarSize: 36 };

const ARCH_ORDER = ["onchain", "ipfs", "hybrid"] as const;
const archKeyOf = (a: (typeof ARCH_ORDER)[number]): ArchitectureKey =>
  a === "onchain" ? "ONCHAIN" : a === "ipfs" ? "IPFS" : "HYBRID";

export default function ComparisonPage() {
  const [statistics, setStatistics] = useState<ArchitectureStatistics[]>([]);
  const [analysis, setAnalysis] = useState<AdvancedAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDataset, setSelectedDataset] = useState("ALL");

  const filteredDatasets = analysis?.datasets.filter(
    (dataset) =>
      selectedDataset === "ALL" ||
      dataset.dataset === selectedDataset
  ) ?? [];

  const averageReliability = (
    architecture: "onchain" | "ipfs" | "hybrid"
  ) => {
    if (filteredDatasets.length === 0) return 0;

    return (
      filteredDatasets.reduce(
        (total, dataset) => total + dataset.reliability[architecture],
        0
      ) / filteredDatasets.length
    );
  };

  const kpiData = [
    {
      label: "Datasets Tested",
      value: filteredDatasets.length.toString(),
      suffix: "",
    },
    {
      label: "ONCHAIN Reliability",
      value: averageReliability("onchain").toFixed(1),
      suffix: "%",
    },
    {
      label: "IPFS Reliability",
      value: averageReliability("ipfs").toFixed(1),
      suffix: "%",
    },
    {
      label: "HYBRID Reliability",
      value: averageReliability("hybrid").toFixed(1),
      suffix: "%",
    },
  ];

  const reliabilityRanking = [
    { name: "ONCHAIN", value: averageReliability("onchain") },
    { name: "IPFS", value: averageReliability("ipfs") },
    { name: "HYBRID", value: averageReliability("hybrid") },
  ].sort((a, b) => b.value - a.value);

  const bestArchitecture = reliabilityRanking[0];

  const latencyData = filteredDatasets.map((dataset) => ({
    dataset: dataset.dataset,
    onchainWrite: dataset.performance.onchain.blockchain_write_ms,
    onchainRead: dataset.performance.onchain.blockchain_read_ms,
    ipfsUpload: dataset.performance.ipfs.upload_ms,
    ipfsDownload: dataset.performance.ipfs.download_ms,
    hybridUpload: dataset.performance.hybrid.ipfs_upload_ms,
    hybridDownload: dataset.performance.hybrid.ipfs_download_ms,
  })) ?? [];

  useEffect(() => {
    Promise.all([
      getArchitectureStatistics(),
      getAdvancedAnalysis(),
    ])
      .then(([stats, report]) => {
        setStatistics(stats);
        setAnalysis(report);
      })
      .catch(() => setError("Unable to load comparison analysis."))
      .finally(() => setLoading(false));
  }, []);

  const scalabilityData = analysis?.scalability_analysis
    ? filteredDatasets.map((dataset) => ({
      dataset: dataset.dataset,
      onchain: dataset.reliability.onchain,
      ipfs: dataset.reliability.ipfs,
      hybrid: dataset.reliability.hybrid,
    }))
    : [];

  const gasData = filteredDatasets.map((dataset) => ({
    dataset: dataset.dataset,
    onchain: dataset.gas_analysis.onchain_mean_gas,
    hybrid: dataset.gas_analysis.hybrid_mean_gas,
  })) ?? [];

  const transferData = filteredDatasets.map((dataset) => ({
    dataset: dataset.dataset,
    ipfsUpload: dataset.performance.ipfs.upload_ms,
    hybridUpload: dataset.performance.hybrid.ipfs_upload_ms,
    ipfsDownload: dataset.performance.ipfs.download_ms,
    hybridDownload: dataset.performance.hybrid.ipfs_download_ms,
  })) ?? [];

  const kpiAccents = ["bg-primary", "bg-onchain", "bg-ipfs", "bg-hybrid"];
  const bestKey = bestArchitecture ? toArchKey(bestArchitecture.name) : null;

  return (
    <AppShell>
      <PageHeader
        title="Storage Comparison"
        description="Compare On-chain, IPFS and Hybrid storage architectures."
        action={
          <div className="flex flex-wrap gap-2">
            <ArchBadge arch="ONCHAIN" />
            <ArchBadge arch="IPFS" />
            <ArchBadge arch="HYBRID" />
          </div>
        }
      />

      {loading && (
        <Card>
          <LoadingSpinner label="Loading advanced analysis..." />
        </Card>
      )}

      {error && <ErrorAlert message={error} />}

      {!loading && !error && analysis && (
        <>
          {/* ── Architecture Overview ─────────────────────────── */}
          <section>
            <SectionHeader title="Architecture Overview" />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {statistics.map((item) => {
                const arch = ARCH_COLORS[item.architecture];
                return (
                  <Card key={item.architecture} className="relative overflow-hidden">
                    <span className={cn("absolute inset-x-0 top-0 h-1", arch.solid)} aria-hidden />

                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <ArchBadge arch={item.architecture} />
                        <h3 className="mt-2 text-base font-semibold text-ink">
                          {item.architecture}
                        </h3>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-medium text-muted">Success rate</p>
                        <p className="tabular text-2xl font-semibold tracking-tight text-success">
                          {item.successRate}%
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-line pt-1">
                      <DataRow label="Total files" value={item.totalFiles} />
                      <DataRow label="Total operations" value={item.totalOperations} />
                      <DataRow label="Uploads" value={item.uploads} />
                      <DataRow label="Retrieves" value={item.retrieves} />
                      <DataRow label="Average duration" value={`${item.averageDuration} ms`} />
                      <DataRow
                        label="Average gas"
                        value={
                          item.averageGasUsed === null
                            ? <NA />
                            : item.averageGasUsed.toLocaleString()
                        }
                      />
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>

          {/* ── Benchmark Reliability ─────────────────────────── */}
          <section>
            <SectionHeader title="Benchmark Reliability" description="Success rate per dataset and architecture." />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {analysis.datasets.map((dataset) => (
                <Card key={dataset.dataset}>
                  <div className="mb-4 flex items-center gap-2">
                    <Database size={15} className="text-muted" aria-hidden />
                    <h3 className="font-semibold text-ink">
                      {dataset.dataset}
                    </h3>
                  </div>

                  <div className="space-y-3.5">
                    {ARCH_ORDER.map((architecture) => {
                      const key = archKeyOf(architecture);
                      return (
                        <div key={architecture}>
                          <div className="mb-1.5 flex items-center justify-between text-sm">
                            <span className="flex items-center gap-2 text-ink-soft">
                              <ArchSwatch arch={key} />
                              {ARCH_COLORS[key].label}
                            </span>
                            <span className="tabular font-semibold text-ink">
                              {dataset.reliability[architecture]}%
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-surface-muted ring-1 ring-inset ring-line">
                            <div
                              className={cn("h-full rounded-full", ARCH_COLORS[key].solid)}
                              style={{
                                width: `${dataset.reliability[architecture]}%`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              ))}
            </div>
          </section>

          {/* ── Performance Comparison ────────────────────────── */}
          <section className="space-y-6">
            <SectionHeader
              className="mb-0"
              title="Performance Comparison"
              description="Mean latency per dataset (ms)."
            />

            <TableShell>
              <thead>
                <tr>
                  <Th className="border-b-0" />
                  <Th className="border-b-0 border-l border-line" align="right">
                    <span className="inline-flex items-center gap-1.5 normal-case tracking-normal text-ink-soft">
                      <ArchSwatch arch="ONCHAIN" /> On-chain
                    </span>
                  </Th>
                  <Th className="border-b-0" />
                  <Th className="border-b-0 border-l border-line" align="right">
                    <span className="inline-flex items-center gap-1.5 normal-case tracking-normal text-ink-soft">
                      <ArchSwatch arch="IPFS" /> IPFS
                    </span>
                  </Th>
                  <Th className="border-b-0" />
                  <Th className="border-b-0 border-l border-line" align="right">
                    <span className="inline-flex items-center gap-1.5 normal-case tracking-normal text-ink-soft">
                      <ArchSwatch arch="HYBRID" /> Hybrid
                    </span>
                  </Th>
                  <Th className="border-b-0" />
                </tr>
                <tr>
                  <Th>Dataset</Th>
                  <Th align="right" className="border-l border-line">On-chain write</Th>
                  <Th align="right">On-chain read</Th>
                  <Th align="right" className="border-l border-line">IPFS upload</Th>
                  <Th align="right">IPFS download</Th>
                  <Th align="right" className="border-l border-line">Hybrid upload</Th>
                  <Th align="right">Hybrid download</Th>
                </tr>
              </thead>
              <tbody>
                {analysis.datasets.map((dataset) => (
                  <tr key={dataset.dataset} className={trClass}>
                    {/* Dataset */}
                    <Td className="font-semibold text-ink">
                      {dataset.dataset}
                    </Td>

                    {/* On-chain write */}
                    <Td align="right" className="border-l border-line">
                      {dataset.performance.onchain.blockchain_write_ms == null
                        ? <NA />
                        : `${dataset.performance.onchain.blockchain_write_ms.toFixed(2)} ms`}
                    </Td>

                    {/* On-chain read */}
                    <Td align="right">
                      {dataset.performance.onchain.blockchain_read_ms == null
                        ? <NA />
                        : `${dataset.performance.onchain.blockchain_read_ms.toFixed(2)} ms`}
                    </Td>

                    {/* IPFS upload */}
                    <Td align="right" className="border-l border-line">
                      {dataset.performance.ipfs.upload_ms == null
                        ? <NA />
                        : `${dataset.performance.ipfs.upload_ms.toFixed(2)} ms`}
                    </Td>

                    {/* IPFS download */}
                    <Td align="right">
                      {dataset.performance.ipfs.download_ms == null
                        ? <NA />
                        : `${dataset.performance.ipfs.download_ms.toFixed(2)} ms`}
                    </Td>

                    {/* Hybrid upload */}
                    <Td align="right" className="border-l border-line">
                      {dataset.performance.hybrid.ipfs_upload_ms == null
                        ? <NA />
                        : `${dataset.performance.hybrid.ipfs_upload_ms.toFixed(2)} ms`}
                    </Td>

                    {/* Hybrid download */}
                    <Td align="right">
                      {dataset.performance.hybrid.ipfs_download_ms == null
                        ? <NA />
                        : `${dataset.performance.hybrid.ipfs_download_ms.toFixed(2)} ms`}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableShell>

            {/* Dataset filter — applies to everything below it */}
            <Card padding="sm" className="flex flex-wrap items-center justify-between gap-4 px-5">
              <div className="flex items-center gap-3">
                <IconTile size="sm" className="bg-primary-soft text-primary">
                  <Filter size={16} aria-hidden />
                </IconTile>
                <div>
                  <h2 className="text-sm font-semibold text-ink">
                    Dataset Filter
                  </h2>
                  <p className="text-sm text-muted">
                    Select a file size to analyze.
                  </p>
                </div>
              </div>
              <Select
                aria-label="Dataset filter"
                value={selectedDataset}
                onChange={(e) => setSelectedDataset(e.target.value)}
                wrapperClassName="w-full sm:w-48"
              >
                <option value="ALL">All datasets</option>
                <option value="1KB">1 KB</option>
                <option value="10KB">10 KB</option>
                <option value="100KB">100 KB</option>
                <option value="1MB">1 MB</option>
              </Select>
            </Card>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {kpiData.map((kpi, index) => (
                <KpiCard
                  key={kpi.label}
                  title={kpi.label}
                  value={kpi.value}
                  unit={kpi.suffix || undefined}
                  accentClassName={kpiAccents[index]}
                />
              ))}
            </div>

            <Card className="flex flex-wrap items-center justify-between gap-4 border-success-line bg-gradient-to-r from-success-soft to-surface">
              <div className="flex items-center gap-4">
                <IconTile size="lg" className="bg-surface text-success shadow-card ring-1 ring-success-line">
                  <Trophy size={20} aria-hidden />
                </IconTile>
                <div>
                  <p className="text-sm font-medium text-muted">
                    Best Architecture by Reliability
                  </p>

                  <div className="mt-1 flex items-center gap-2.5">
                    <h2 className="text-2xl font-semibold tracking-tight text-ink">
                      {bestArchitecture?.name ?? "N/A"}
                    </h2>
                    {bestKey && <ArchBadge arch={bestKey} />}
                  </div>
                </div>
              </div>

              <div className="text-right">
                <p className="text-sm font-medium text-muted">
                  Average Reliability
                </p>

                <p className="tabular mt-1 text-2xl font-semibold tracking-tight text-success">
                  {bestArchitecture?.value.toFixed(1) ?? "N/A"}%
                </p>
              </div>
            </Card>

            <ChartCard
              title="Storage Latency Comparison"
              description="Upload and retrieval latency across different file sizes (ms). Solid = upload, dashed = retrieval."
              heightClassName="h-[400px]"
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={latencyData}
                  margin={{ top: 10, right: 20, left: 10, bottom: 10 }}
                >
                  <CartesianGrid {...GRID_STYLE} />

                  <XAxis dataKey="dataset" {...AXIS_PROPS} />

                  <YAxis
                    {...AXIS_PROPS}
                    label={{
                      value: "Latency (ms)",
                      angle: -90,
                      position: "insideLeft",
                      fill: "#5b6b80",
                      fontSize: 12,
                    }}
                  />

                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={TOOLTIP_LABEL_STYLE}
                    cursor={TOOLTIP_LINE_CURSOR}
                  />

                  <Legend {...LEGEND_PROPS} />

                  <Line
                    {...lineProps}
                    dataKey="onchainWrite"
                    name="On-chain Upload"
                    stroke={CHART_COLORS.onchain}
                    connectNulls={false}
                  />

                  <Line
                    {...lineProps}
                    dataKey="onchainRead"
                    name="On-chain Retrieval"
                    stroke={CHART_COLORS.onchain}
                    strokeDasharray={DASHED}
                    connectNulls={false}
                  />

                  <Line
                    {...lineProps}
                    dataKey="ipfsUpload"
                    name="IPFS Upload"
                    stroke={CHART_COLORS.ipfs}
                  />

                  <Line
                    {...lineProps}
                    dataKey="ipfsDownload"
                    name="IPFS Retrieval"
                    stroke={CHART_COLORS.ipfs}
                    strokeDasharray={DASHED}
                  />

                  <Line
                    {...lineProps}
                    dataKey="hybridUpload"
                    name="Hybrid Upload"
                    stroke={CHART_COLORS.hybrid}
                  />

                  <Line
                    {...lineProps}
                    dataKey="hybridDownload"
                    name="Hybrid Retrieval"
                    stroke={CHART_COLORS.hybrid}
                    strokeDasharray={DASHED}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <ChartCard
                title="Storage Reliability by File Size"
                description="Success rate across different file sizes (%)."
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={scalabilityData} barGap={2} barCategoryGap="22%">
                    <CartesianGrid {...GRID_STYLE} />

                    <XAxis dataKey="dataset" {...AXIS_PROPS} />

                    <YAxis
                      domain={[0, 100]}
                      {...AXIS_PROPS}
                      tickFormatter={(value) => `${value}%`}
                    />

                    <Tooltip
                      formatter={(value, name) => [`${value}%`, `${name} success rate`]}
                      contentStyle={TOOLTIP_STYLE}
                      labelStyle={TOOLTIP_LABEL_STYLE}
                      cursor={TOOLTIP_CURSOR}
                    />

                    <Legend {...LEGEND_PROPS} />

                    <Bar {...barProps} dataKey="onchain" name="On-chain" fill={CHART_COLORS.onchain} />
                    <Bar {...barProps} dataKey="ipfs" name="IPFS" fill={CHART_COLORS.ipfs} />
                    <Bar {...barProps} dataKey="hybrid" name="Hybrid" fill={CHART_COLORS.hybrid} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard
                title="Gas Consumption Comparison"
                description="Average gas used per transaction across file sizes."
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={gasData} barGap={2} barCategoryGap="28%">
                    <CartesianGrid {...GRID_STYLE} />

                    <XAxis dataKey="dataset" {...AXIS_PROPS} />

                    <YAxis
                      {...AXIS_PROPS}
                      tickFormatter={(value) =>
                        `${(Number(value) / 1000000).toFixed(1)}M`
                      }
                      width={65}
                    />
                    <Tooltip
                      formatter={(value, name) =>
                        value == null
                          ? ["N/A", `${name} gas`]
                          : [Number(value).toLocaleString(), `${name} gas used`]
                      }
                      contentStyle={TOOLTIP_STYLE}
                      labelStyle={TOOLTIP_LABEL_STYLE}
                      cursor={TOOLTIP_CURSOR}
                    />

                    <Legend {...LEGEND_PROPS} />

                    <Bar {...barProps} dataKey="onchain" name="On-chain" fill={CHART_COLORS.onchain} />
                    <Bar {...barProps} dataKey="hybrid" name="Hybrid" fill={CHART_COLORS.hybrid} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            <ChartCard
              title="Upload & Download Performance"
              description="Comparison of IPFS and Hybrid transfer latency (ms). Solid = upload, dashed = download."
              footer={
                <>
                  Values represent local benchmark measurements. On-chain
                  results for failed datasets are represented as zero
                  reliability; unavailable latency values are not displayed
                  in this report.
                </>
              }
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={transferData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid {...GRID_STYLE} />

                  <XAxis dataKey="dataset" {...AXIS_PROPS} />

                  <YAxis
                    {...AXIS_PROPS}
                    tickFormatter={(value) => `${value} ms`}
                    width={70}
                  />

                  <Tooltip
                    formatter={(value) =>
                      value == null ? "N/A" : `${Number(value).toFixed(2)} ms`
                    }
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={TOOLTIP_LABEL_STYLE}
                    cursor={TOOLTIP_LINE_CURSOR}
                  />

                  <Legend {...LEGEND_PROPS} />

                  <Line
                    {...lineProps}
                    dataKey="ipfsUpload"
                    name="IPFS Upload"
                    stroke={CHART_COLORS.ipfs}
                  />

                  <Line
                    {...lineProps}
                    dataKey="hybridUpload"
                    name="Hybrid Upload"
                    stroke={CHART_COLORS.hybrid}
                  />

                  <Line
                    {...lineProps}
                    dataKey="ipfsDownload"
                    name="IPFS Download"
                    stroke={CHART_COLORS.ipfs}
                    strokeDasharray={DASHED}
                  />

                  <Line
                    {...lineProps}
                    dataKey="hybridDownload"
                    name="Hybrid Download"
                    stroke={CHART_COLORS.hybrid}
                    strokeDasharray={DASHED}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
          </section>

          {/* ── Scalability Analysis ──────────────────────────── */}
          <section>
            <SectionHeader title="Scalability Analysis" />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {ARCH_ORDER.map((architecture) => {
                const result = analysis.scalability_analysis[architecture];
                const key = archKeyOf(architecture);

                return (
                  <Card key={architecture} className="relative overflow-hidden">
                    <span className={cn("absolute inset-y-0 left-0 w-1", ARCH_COLORS[key].solid)} aria-hidden />
                    <ArchBadge arch={key} />
                    <p className="mt-4 text-sm text-muted">
                      Largest tested size with 100% success
                    </p>
                    <p className="tabular mt-1 text-2xl font-semibold tracking-tight text-ink">
                      {result.maximum_tested_size_with_100_percent_success ?? "N/A"}
                    </p>
                    <div className="mt-4 border-t border-line pt-3">
                      <p className="text-sm text-muted">
                        First size with failures
                      </p>
                      <p
                        className={cn(
                          "mt-0.5 font-semibold",
                          result.first_size_with_failures ? "text-danger" : "text-success",
                        )}
                      >
                        {result.first_size_with_failures ?? "None"}
                      </p>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>

          {/* ── Advanced Statistical Analysis ─────────────────── */}
          <section>
            <SectionHeader
              title="Advanced Statistical Analysis"
              description={selectedDataset === "ALL" ? "All datasets" : `Filtered: ${selectedDataset}`}
            />

            <TableShell>
              <thead>
                <tr>
                  <Th>Dataset</Th>
                  <Th>Architecture</Th>
                  <Th>Metric</Th>
                  <Th align="right">Mean</Th>
                  <Th align="right">Median</Th>
                  <Th align="right">Std Dev</Th>
                  <Th align="right">P95</Th>
                </tr>
              </thead>

              <tbody>
                {filteredDatasets.flatMap((dataset) => {
                  const rows: {
                    architecture: string;
                    metrics: [string, StatisticalMetric | null][];
                  }[] = [
                      {
                        architecture: "ONCHAIN",
                        metrics: [
                          ["Gas", dataset.statistical_analysis.onchain.gas],
                          ["Blockchain Write", dataset.statistical_analysis.onchain.blockchain_write],
                          ["Blockchain Read", dataset.statistical_analysis.onchain.blockchain_read],
                        ],
                      },
                      {
                        architecture: "IPFS",
                        metrics: [
                          ["Upload", dataset.statistical_analysis.ipfs.upload],
                          ["Download", dataset.statistical_analysis.ipfs.download],
                          ["End-to-End", dataset.statistical_analysis.ipfs.end_to_end],
                        ],
                      },
                      {
                        architecture: "HYBRID",
                        metrics: [
                          ["Gas", dataset.statistical_analysis.hybrid.gas],
                          ["IPFS Upload", dataset.statistical_analysis.hybrid.ipfs_upload],
                          ["Blockchain Write", dataset.statistical_analysis.hybrid.blockchain_write],
                          ["Blockchain Read", dataset.statistical_analysis.hybrid.blockchain_read],
                          ["IPFS Download", dataset.statistical_analysis.hybrid.ipfs_download],
                          ["End-to-End", dataset.statistical_analysis.hybrid.end_to_end],
                        ],
                      },
                    ];

                  return rows.flatMap((group) =>
                    group.metrics.map(([metric, stats]) => ({
                      dataset: dataset.dataset,
                      architecture: group.architecture,
                      metric,
                      stats,
                    })),
                  );
                }).map((row) => {
                  const key = toArchKey(row.architecture);
                  return (
                    <tr
                      key={`${row.dataset}-${row.architecture}-${row.metric}`}
                      className={trClass}
                    >
                      <Td className="font-medium text-ink">{row.dataset}</Td>
                      <Td>
                        {key ? <ArchBadge arch={key} size="sm" /> : row.architecture}
                      </Td>
                      <Td className="text-ink">{row.metric}</Td>
                      <Td align="right">
                        {row.stats?.mean == null ? <NA /> : row.stats.mean.toFixed(2)}
                      </Td>
                      <Td align="right">
                        {row.stats?.median == null ? <NA /> : row.stats.median.toFixed(2)}
                      </Td>
                      <Td align="right">
                        {row.stats?.standard_deviation == null
                          ? <NA />
                          : row.stats.standard_deviation.toFixed(2)}
                      </Td>
                      <Td align="right">
                        {row.stats?.p95 == null ? <NA /> : row.stats.p95.toFixed(2)}
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </TableShell>
          </section>

          {/* ── Gas Analysis ──────────────────────────────────── */}
          <section>
            <SectionHeader title="Gas Analysis" />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {analysis.datasets.map((dataset) => (
                <Card key={dataset.dataset}>
                  <h3 className="mb-2 flex items-center gap-2 font-semibold text-ink">
                    <Database size={15} className="text-muted" aria-hidden />
                    {dataset.dataset}
                  </h3>
                  <DataRow
                    label={<span className="flex items-center gap-2"><ArchSwatch arch="ONCHAIN" />On-chain mean gas</span>}
                    value={dataset.gas_analysis.onchain_mean_gas?.toLocaleString() ?? <NA />}
                  />
                  <DataRow
                    label={<span className="flex items-center gap-2"><ArchSwatch arch="HYBRID" />Hybrid mean gas</span>}
                    value={dataset.gas_analysis.hybrid_mean_gas?.toLocaleString() ?? <NA />}
                  />
                  <div className="mt-3 flex items-center justify-between rounded-lg bg-success-soft px-3 py-2">
                    <span className="text-sm text-[#065f46]">Hybrid gas savings</span>
                    <span className="tabular font-semibold text-success">
                      {dataset.gas_analysis.hybrid_gas_savings_percent == null
                        ? "N/A"
                        : `${dataset.gas_analysis.hybrid_gas_savings_percent.toFixed(2)}%`}
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          {/* ── Stability Analysis ────────────────────────────── */}
          <section>
            <SectionHeader
              title="Stability Analysis"
              description="Coefficient of Variation (CV) — lower values indicate more stable measurements."
            />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {analysis.datasets.map((dataset) => (
                <Card key={dataset.dataset}>
                  <h3 className="mb-2 flex items-center gap-2 font-semibold text-ink">
                    <Database size={15} className="text-muted" aria-hidden />
                    {dataset.dataset}
                  </h3>
                  {Object.entries(dataset.stability_analysis).map(
                    ([metric, result]) => (
                      <DataRow
                        key={metric}
                        label={<span className="capitalize">{metric.replaceAll("_", " ")}</span>}
                        value={
                          result.cv_percent === null
                            ? <NA />
                            : `${result.cv_percent.toFixed(2)}%`
                        }
                      />
                    ),
                  )}
                </Card>
              ))}
            </div>
          </section>

          {/* ── Trend & Correlation ───────────────────────────── */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card padding="lg">
              <CardHeader title="Trend Analysis" description="Percentage change from the smallest to the largest dataset." />
              <div>
                {Object.entries(analysis.trend_analysis).map(
                  ([metric, result]) => (
                    <div
                      key={metric}
                      className="flex items-center justify-between gap-4 border-b border-line py-3 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium capitalize text-ink">
                          {metric.replaceAll("_", " ")}
                        </p>
                        <p className="text-xs text-muted">
                          {result.first_dataset} → {result.last_dataset}
                        </p>
                      </div>
                      <p className="tabular shrink-0 rounded-md bg-surface-muted px-2.5 py-1 text-sm font-semibold text-ink ring-1 ring-line">
                        {result.percentage_change === null
                          ? "N/A"
                          : `${result.percentage_change > 0 ? "+" : ""}${result.percentage_change.toFixed(2)}%`}
                      </p>
                    </div>
                  ),
                )}
              </div>
            </Card>

            <Card padding="lg">
              <CardHeader title="Correlation Analysis" description="Pearson correlation coefficient." />
              <div>
                {Object.entries(analysis.correlation_analysis).map(
                  ([metric, result]) => (
                    <div
                      key={metric}
                      className="flex items-center justify-between gap-4 border-b border-line py-3 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium capitalize text-ink">
                          {metric.replaceAll("_", " ")}
                        </p>
                        <p className="text-xs text-muted">
                          {result.interpretation}
                        </p>
                      </div>
                      <p className="tabular shrink-0 rounded-md bg-surface-muted px-2.5 py-1 font-mono text-sm font-semibold text-ink ring-1 ring-line">
                        {result.pearson_correlation === null
                          ? "Insufficient data"
                          : result.pearson_correlation.toFixed(4)}
                      </p>
                    </div>
                  ),
                )}
              </div>
            </Card>
          </section>

          {/* ── Research Conclusions ──────────────────────────── */}
          <section>
            <SectionHeader title="Research Conclusions" />
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {analysis.conclusions.map((item) => (
                <Card key={item.topic} className="flex gap-4">
                  <IconTile size="sm" className="bg-warning-soft text-warning">
                    <Lightbulb size={16} aria-hidden />
                  </IconTile>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-ink">
                      {item.topic}
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-ink-soft">
                      {item.conclusion}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <p className="flex items-center gap-2 text-xs text-muted">
            <CalendarClock size={14} aria-hidden />
            Advanced report generated at: {new Date(analysis.generated_at).toLocaleString()}
          </p>
        </>
      )}
    </AppShell>
  );
}
