
"use client";

import { useEffect, useState } from "react";
import {
  getArchitectureStatistics,
  getAdvancedAnalysis,
  type ArchitectureStatistics,
  type AdvancedAnalysis,
  type StatisticalMetric
} from "@/lib/api";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";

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
              Compare On-chain, IPFS and Hybrid storage architectures.
            </p>
          </section>

          {loading && (
            <p className="text-sm text-slate-400">
              Loading advanced analysis...
            </p>
          )}

          {error && (
            <p className="text-sm text-red-400">{error}</p>
          )}

          {!loading && !error && analysis && (
            <>
              <section className="space-y-4">
                <h2 className="text-xl font-semibold text-white">
                  Architecture Overview
                </h2>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {statistics.map((item) => (
                    <div
                      key={item.architecture}
                      className="space-y-4 rounded-xl border border-slate-800 bg-[#0d1628] p-6"
                    >
                      <h3 className="text-lg font-semibold text-white">
                        {item.architecture}
                      </h3>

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
              </section>

              <section className="space-y-4">
                <h2 className="text-xl font-semibold text-white">
                  Benchmark Reliability
                </h2>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                  {analysis.datasets.map((dataset) => (
                    <div
                      key={dataset.dataset}
                      className="rounded-xl border border-slate-800 bg-[#0d1628] p-5"
                    >
                      <h3 className="mb-4 font-semibold text-white">
                        {dataset.dataset}
                      </h3>

                      {(
                        ["onchain", "ipfs", "hybrid"] as const
                      ).map((architecture) => (
                        <div key={architecture} className="mb-3">
                          <div className="mb-1 flex justify-between text-sm">
                            <span className="capitalize text-slate-400">
                              {architecture}
                            </span>
                            <span className="text-white">
                              {dataset.reliability[architecture]}%
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{
                                width: `${dataset.reliability[architecture]}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <h2 className="text-xl font-semibold text-white">
                  Performance Comparison
                </h2>
                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0d1628]">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 text-slate-400">
                      <tr>
                        <th className="p-4">Dataset</th>
                        <th className="p-4">On-chain write</th>
                        <th className="p-4">On-chain read</th>
                        <th className="p-4">IPFS upload</th>
                        <th className="p-4">IPFS download</th>
                        <th className="p-4">Hybrid upload</th>
                        <th className="p-4">Hybrid download</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analysis.datasets.map((dataset) => (
                        <tr
                          key={dataset.dataset}
                          className="border-b border-slate-800 text-white"
                        >
                          {/* Dataset */}
                          <td className="p-4 font-medium">
                            {dataset.dataset}
                          </td>

                          {/* On-chain write */}
                          <td className="p-4">
                            {dataset.performance.onchain.blockchain_write_ms == null
                              ? "N/A"
                              : `${dataset.performance.onchain.blockchain_write_ms.toFixed(2)} ms`}
                          </td>

                          {/* On-chain read */}
                          <td className="p-4">
                            {dataset.performance.onchain.blockchain_read_ms == null
                              ? "N/A"
                              : `${dataset.performance.onchain.blockchain_read_ms.toFixed(2)} ms`}
                          </td>

                          {/* IPFS upload */}
                          <td className="p-4">
                            {dataset.performance.ipfs.upload_ms == null
                              ? "N/A"
                              : `${dataset.performance.ipfs.upload_ms.toFixed(2)} ms`}
                          </td>

                          {/* IPFS download */}
                          <td className="p-4">
                            {dataset.performance.ipfs.download_ms == null
                              ? "N/A"
                              : `${dataset.performance.ipfs.download_ms.toFixed(2)} ms`}
                          </td>

                          {/* Hybrid upload */}
                          <td className="p-4">
                            {dataset.performance.hybrid.ipfs_upload_ms == null
                              ? "N/A"
                              : `${dataset.performance.hybrid.ipfs_upload_ms.toFixed(2)} ms`}
                          </td>

                          {/* Hybrid download */}
                          <td className="p-4">
                            {dataset.performance.hybrid.ipfs_download_ms == null
                              ? "N/A"
                              : `${dataset.performance.hybrid.ipfs_download_ms.toFixed(2)} ms`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {kpiData.map((kpi) => (
                    <div
                      key={kpi.label}
                      className="rounded-xl border border-slate-800 bg-[#0d1628] p-5"
                    >
                      <p className="text-sm text-slate-400">
                        {kpi.label}
                      </p>

                      <p className="mt-3 text-3xl font-bold text-white">
                        {kpi.value}
                        {kpi.suffix}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mb-6 rounded-xl border border-slate-800 bg-[#0d1628] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm text-slate-400">
                        Best Architecture by Reliability
                      </p>

                      <h2 className="mt-2 text-2xl font-bold text-white">
                        {bestArchitecture?.name ?? "N/A"}
                      </h2>
                    </div>

                    <div className="text-right">
                      <p className="text-sm text-slate-400">
                        Average Reliability
                      </p>

                      <p className="mt-2 text-2xl font-bold text-emerald-400">
                        {bestArchitecture?.value.toFixed(1) ?? "N/A"}%
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0d1628] p-5">
                  <div>
                    <h2 className="font-semibold text-white">
                      Dataset Filter
                    </h2>
                    <p className="text-sm text-slate-400">
                      Select a file size to analyze.
                    </p>
                  </div>
                  <select
                    value={selectedDataset}
                    onChange={(e) => setSelectedDataset(e.target.value)}
                    className="rounded-lg border border-slate-700 bg-[#080e1b] px-4 py-2 text-white outline-none"
                  >
                    <option value="ALL">All datasets</option>
                    <option value="1KB">1 KB</option>
                    <option value="10KB">10 KB</option>
                    <option value="100KB">100 KB</option>
                    <option value="1MB">1 MB</option>
                  </select>

                </div>

                <div className="mb-8 rounded-xl border border-slate-800 bg-[#0d1628] p-6">
                  <h2 className="mb-2 text-lg font-semibold text-white">
                    Storage Latency Comparison
                  </h2>

                  <p className="mb-6 text-sm text-slate-400">
                    Upload and retrieval latency across different file sizes (ms).
                  </p>

                  <div className="h-[400px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={latencyData}
                        margin={{ top: 10, right: 20, left: 10, bottom: 10 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />

                        <XAxis
                          dataKey="dataset"
                          stroke="#94a3b8"
                        />

                        <YAxis
                          stroke="#94a3b8"
                          label={{
                            value: "Latency (ms)",
                            angle: -90,
                            position: "insideLeft",
                            fill: "#94a3b8",
                          }}
                        />

                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0f172a",
                            border: "1px solid #334155",
                            borderRadius: "8px",
                            color: "#fff",
                          }}
                        />

                        <Legend />

                        <Line
                          type="monotone"
                          dataKey="onchainWrite"
                          name="On-chain Upload"
                          stroke="#3b82f6"
                          strokeWidth={2}
                          connectNulls={false}
                        />

                        <Line
                          type="monotone"
                          dataKey="onchainRead"
                          name="On-chain Retrieval"
                          stroke="#60a5fa"
                          strokeWidth={2}
                          connectNulls={false}
                        />

                        <Line
                          type="monotone"
                          dataKey="ipfsUpload"
                          name="IPFS Upload"
                          stroke="#10b981"
                          strokeWidth={2}
                        />

                        <Line
                          type="monotone"
                          dataKey="ipfsDownload"
                          name="IPFS Retrieval"
                          stroke="#34d399"
                          strokeWidth={2}
                        />

                        <Line
                          type="monotone"
                          dataKey="hybridUpload"
                          name="Hybrid Upload"
                          stroke="#f59e0b"
                          strokeWidth={2}
                        />

                        <Line
                          type="monotone"
                          dataKey="hybridDownload"
                          name="Hybrid Retrieval"
                          stroke="#fbbf24"
                          strokeWidth={2}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="mb-8 rounded-xl border border-slate-800 bg-[#0d1628] p-6">
                  <h2 className="mb-2 text-lg font-semibold text-white">
                    Storage Reliability by File Size
                  </h2>

                  <p className="mb-6 text-sm text-slate-400">
                    Success rate across different file sizes (%).
                  </p>

                  <div className="h-[350px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={scalabilityData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />

                        <XAxis dataKey="dataset" stroke="#94a3b8" />

                        <YAxis
                          domain={[0, 100]}
                          stroke="#94a3b8"
                          tickFormatter={(value) => `${value}%`}
                        />

                        <Tooltip
                          formatter={(value) => [`${value}%`, "Success rate"]}
                          contentStyle={{
                            backgroundColor: "#0f172a",
                            border: "1px solid #334155",
                            borderRadius: "8px",
                            color: "#fff",
                          }}
                        />

                        <Legend />

                        <Bar dataKey="onchain" name="On-chain" fill="#3b82f6" />
                        <Bar dataKey="ipfs" name="IPFS" fill="#10b981" />
                        <Bar dataKey="hybrid" name="Hybrid" fill="#f59e0b" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="mb-8 rounded-xl border border-slate-800 bg-[#0d1628] p-6">
                  <h2 className="mb-2 text-lg font-semibold text-white">
                    Gas Consumption Comparison
                  </h2>

                  <p className="mb-6 text-sm text-slate-400">
                    Average gas used per transaction across file sizes.
                  </p>

                  <div className="h-[350px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={gasData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />

                        <XAxis dataKey="dataset" stroke="#94a3b8" />

                        <YAxis
                          stroke="#94a3b8"
                          tickFormatter={(value) =>
                            `${(Number(value) / 1000000).toFixed(1)}M`
                          }
                          width={65}
                        />
                        <Tooltip
                          formatter={(value) =>
                            value == null
                              ? ["N/A", "Gas"]
                              : [Number(value).toLocaleString(), "Gas used"]
                          }
                          contentStyle={{
                            backgroundColor: "#0f172a",
                            border: "1px solid #334155",
                            borderRadius: "8px",
                            color: "#fff",
                          }}
                        />

                        <Legend />

                        <Bar dataKey="onchain" name="On-chain" fill="#3b82f6" />
                        <Bar dataKey="hybrid" name="Hybrid" fill="#f59e0b" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="mb-8 rounded-xl border border-slate-800 bg-[#0d1628] p-6">
                  <h2 className="mb-2 text-lg font-semibold text-white">
                    Upload & Download Performance
                  </h2>

                  <p className="mb-6 text-sm text-slate-400">
                    Comparison of IPFS and Hybrid transfer latency (ms).
                  </p>

                  <div className="h-[350px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={transferData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />

                        <XAxis dataKey="dataset" stroke="#94a3b8" />

                        <YAxis
                          stroke="#94a3b8"
                          tickFormatter={(value) => `${value} ms`}
                        />

                        <Tooltip
                          formatter={(value) =>
                            value == null ? "N/A" : `${Number(value).toFixed(2)} ms`
                          }
                          contentStyle={{
                            backgroundColor: "#0f172a",
                            border: "1px solid #334155",
                            borderRadius: "8px",
                            color: "#fff",
                          }}
                        />

                        <Legend />

                        <Line
                          type="monotone"
                          dataKey="ipfsUpload"
                          name="IPFS Upload"
                          stroke="#10b981"
                          strokeWidth={2}
                        />

                        <Line
                          type="monotone"
                          dataKey="hybridUpload"
                          name="Hybrid Upload"
                          stroke="#f59e0b"
                          strokeWidth={2}
                        />

                        <Line
                          type="monotone"
                          dataKey="ipfsDownload"
                          name="IPFS Download"
                          stroke="#3b82f6"
                          strokeWidth={2}
                        />

                        <Line
                          type="monotone"
                          dataKey="hybridDownload"
                          name="Hybrid Download"
                          stroke="#a78bfa"
                          strokeWidth={2}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <p className="text-xs text-slate-500">
                  Values represent local benchmark measurements. On-chain
                  results for failed datasets are represented as zero
                  reliability; unavailable latency values are not displayed
                  in this report.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-xl font-semibold text-white">
                  Scalability Analysis
                </h2>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {(
                    ["onchain", "ipfs", "hybrid"] as const
                  ).map((architecture) => {
                    const result = analysis.scalability_analysis[architecture];

                    return (
                      <div
                        key={architecture}
                        className="rounded-xl border border-slate-800 bg-[#0d1628] p-6"
                      >
                        <h3 className="mb-4 font-semibold capitalize text-white">
                          {architecture}
                        </h3>
                        <p className="text-sm text-slate-400">
                          Largest tested size with 100% success
                        </p>
                        <p className="mt-1 text-2xl font-bold text-white">
                          {result.maximum_tested_size_with_100_percent_success ?? "N/A"}
                        </p>
                        <p className="mt-4 text-sm text-slate-400">
                          First size with failures
                        </p>
                        <p className="mt-1 font-semibold text-white">
                          {result.first_size_with_failures ?? "None"}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Advanced Statistical Analysis */}
              <section className="space-y-4">
                <h2 className="text-xl font-semibold text-white">
                  Advanced Statistical Analysis
                </h2>

                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0d1628]">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 text-slate-400">
                      <tr>
                        <th className="p-4">Dataset</th>
                        <th className="p-4">Architecture</th>
                        <th className="p-4">Metric</th>
                        <th className="p-4">Mean</th>
                        <th className="p-4">Median</th>
                        <th className="p-4">Std Dev</th>
                        <th className="p-4">P95</th>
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
                      }).map((row, index) => (
                        <tr
                          key={`${row.dataset}-${row.architecture}-${row.metric}`}
                          className="border-b border-slate-800 text-white"
                        >
                          <td className="p-4">{row.dataset}</td>
                          <td className="p-4 font-medium">{row.architecture}</td>
                          <td className="p-4 text-slate-300">{row.metric}</td>
                          <td className="p-4">
                            {row.stats?.mean == null ? "N/A" : row.stats.mean.toFixed(2)}
                          </td>
                          <td className="p-4">
                            {row.stats?.median == null ? "N/A" : row.stats.median.toFixed(2)}
                          </td>
                          <td className="p-4">
                            {row.stats?.standard_deviation == null
                              ? "N/A"
                              : row.stats.standard_deviation.toFixed(2)}
                          </td>
                          <td className="p-4">
                            {row.stats?.p95 == null ? "N/A" : row.stats.p95.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="space-y-4">
                <h2 className="text-xl font-semibold text-white">
                  Gas Analysis
                </h2>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                  {analysis.datasets.map((dataset) => (
                    <div
                      key={dataset.dataset}
                      className="rounded-xl border border-slate-800 bg-[#0d1628] p-5"
                    >
                      <h3 className="mb-3 font-semibold text-white">
                        {dataset.dataset}
                      </h3>
                      <p className="text-sm text-slate-400">
                        On-chain mean gas
                      </p>
                      <p className="font-semibold text-white">
                        {dataset.gas_analysis.onchain_mean_gas?.toLocaleString() ?? "N/A"}
                      </p>
                      <p className="mt-3 text-sm text-slate-400">
                        Hybrid mean gas
                      </p>
                      <p className="font-semibold text-white">
                        {dataset.gas_analysis.hybrid_mean_gas?.toLocaleString() ?? "N/A"}
                      </p>
                      <p className="mt-3 text-sm text-slate-400">
                        Hybrid gas savings
                      </p>
                      <p className="font-semibold text-emerald-400">
                        {dataset.gas_analysis.hybrid_gas_savings_percent == null
                          ? "N/A"
                          : `${dataset.gas_analysis.hybrid_gas_savings_percent.toFixed(2)}%`}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <h2 className="text-xl font-semibold text-white">
                  Stability Analysis (Coefficient of Variation)
                </h2>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {analysis.datasets.map((dataset) => (
                    <div
                      key={dataset.dataset}
                      className="rounded-xl border border-slate-800 bg-[#0d1628] p-5"
                    >
                      <h3 className="mb-3 font-semibold text-white">
                        {dataset.dataset}
                      </h3>
                      {Object.entries(dataset.stability_analysis).map(
                        ([metric, result]) => (
                          <div
                            key={metric}
                            className="flex justify-between gap-3 border-b border-slate-800 py-2 text-sm"
                          >
                            <span className="text-slate-400">{metric.replaceAll("_", " ")}</span>
                            <span className="text-white">
                              {result.cv_percent === null
                                ? "N/A"
                                : `${result.cv_percent.toFixed(2)}%`}
                            </span>
                          </div>
                        ),
                      )}
                    </div>
                  ))}
                </div>
              </section>

              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <div className="space-y-4">
                  <h2 className="text-xl font-semibold text-white">
                    Trend Analysis
                  </h2>
                  <div className="rounded-xl border border-slate-800 bg-[#0d1628] p-5">
                    {Object.entries(analysis.trend_analysis).map(
                      ([metric, result]) => (
                        <div
                          key={metric}
                          className="border-b border-slate-800 py-3"
                        >
                          <p className="text-sm capitalize text-slate-400">
                            {metric.replaceAll("_", " ")}
                          </p>
                          <p className="mt-1 font-semibold text-white">
                            {result.percentage_change === null
                              ? "N/A"
                              : `${result.percentage_change > 0 ? "+" : ""}${result.percentage_change.toFixed(2)}%`}
                          </p>
                          <p className="text-xs text-slate-500">
                            {result.first_dataset} → {result.last_dataset}
                          </p>
                        </div>
                      ),
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h2 className="text-xl font-semibold text-white">
                    Correlation Analysis
                  </h2>
                  <div className="rounded-xl border border-slate-800 bg-[#0d1628] p-5">
                    {Object.entries(analysis.correlation_analysis).map(
                      ([metric, result]) => (
                        <div
                          key={metric}
                          className="border-b border-slate-800 py-3"
                        >
                          <p className="text-sm capitalize text-slate-400">
                            {metric.replaceAll("_", " ")}
                          </p>
                          <p className="mt-1 font-semibold text-white">
                            {result.pearson_correlation === null
                              ? "Insufficient data"
                              : result.pearson_correlation.toFixed(4)}
                          </p>
                          <p className="text-xs text-slate-500">
                            {result.interpretation}
                          </p>
                        </div>
                      ),
                    )}
                  </div>
                </div>
              </section>

              <section className="space-y-4">
                <h2 className="text-xl font-semibold text-white">
                  Research Conclusions
                </h2>
                <div className="space-y-3">
                  {analysis.conclusions.map((item) => (
                    <div
                      key={item.topic}
                      className="rounded-xl border border-slate-800 bg-[#0d1628] p-5"
                    >
                      <h3 className="font-semibold text-white">
                        {item.topic}
                      </h3>
                      <p className="mt-2 text-sm text-slate-400">
                        {item.conclusion}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <p className="text-xs text-slate-500">
                Advanced report generated at: {new Date(analysis.generated_at).toLocaleString()}
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
