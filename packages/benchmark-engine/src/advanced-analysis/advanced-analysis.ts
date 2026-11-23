import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

type Metric = {
    mean: number | null;
    median: number | null;
    standard_deviation: number | null;
    p95: number | null;
};

type ArchitectureResult = {
    success_rate_percent: number;
    integrity_rate_percent: number | null;
    gas?: Metric;
    upload?: Metric;
    download?: Metric;
    end_to_end?: Metric;
    blockchain_write?: Metric;
    blockchain_read?: Metric;
    ipfs_upload?: Metric;
    ipfs_download?: Metric;
};

type DatasetResult = {
    dataset: string;
    size_bytes: number;
    onchain: ArchitectureResult;
    ipfs: ArchitectureResult;
    hybrid: ArchitectureResult;
};

type ComparisonReport = {
    title: string;
    generated_at: string;
    datasets: DatasetResult[];
};

type TrendPoint = {
    dataset: string;
    size_bytes: number;
    mean: number | null;
};

const root = process.cwd();

const inputPath = resolve(
    root,
    "results/benchmarks/comparison-summary.json",
);

const outputPath = resolve(
    root,
    "results/benchmarks/advanced-analysis.json",
);

async function readReport(): Promise<ComparisonReport> {
    const content = await readFile(inputPath, "utf-8");
    return JSON.parse(content) as ComparisonReport;
}

function calculateImprovement(
    baseline: number | null | undefined,
    candidate: number | null | undefined,
): number | null {
    if (
        baseline == null ||
        candidate == null ||
        baseline <= 0
    ) {
        return null;
    }

    return Number(
        (((baseline - candidate) / baseline) * 100).toFixed(2),
    );
}

function findFastestArchitecture(
    values: Record<string, number | null>,
): string | null {
    const validEntries = Object.entries(values).filter(
        (entry): entry is [string, number] =>
            entry[1] !== null && Number.isFinite(entry[1]),
    );

    if (validEntries.length === 0) {
        return null;
    }

    return validEntries.reduce((fastest, current) =>
        current[1] < fastest[1] ? current : fastest,
    )[0];
}

function calculateDifference(
    first: number | null | undefined,
    second: number | null | undefined,
): number | null {
    if (first == null || second == null) {
        return null;
    }

    return Number((first - second).toFixed(2));
}

function calculateCoefficientOfVariation(
    metric: Metric | undefined,
): number | null {
    if (
        !metric ||
        metric.mean == null ||
        metric.standard_deviation == null ||
        metric.mean <= 0
    ) {
        return null;
    }

    return Number(
        (
            (metric.standard_deviation / metric.mean) *
            100
        ).toFixed(2),
    );
}

function interpretCoefficientOfVariation(
    cv: number | null,
): string {
    if (cv === null) {
        return "Insufficient data";
    }

    if (cv < 10) {
        return "Very stable";
    }

    if (cv < 20) {
        return "Relatively stable";
    }

    if (cv < 30) {
        return "Moderate variability";
    }

    return "High variability";
}

function analyzeDataset(dataset: DatasetResult) {
    const onchainGas = dataset.onchain.gas?.mean ?? null;
    const hybridGas = dataset.hybrid.gas?.mean ?? null;

    const onchainRead = dataset.onchain.blockchain_read?.mean ?? null;
    const hybridRead = dataset.hybrid.blockchain_read?.mean ?? null;

    const fastestBlockchainRead = findFastestArchitecture({
        ONCHAIN: onchainRead,
        HYBRID: hybridRead,
    });

    return {
        dataset: dataset.dataset,
        size_bytes: dataset.size_bytes,

        reliability: {
            onchain: dataset.onchain.success_rate_percent,
            ipfs: dataset.ipfs.success_rate_percent,
            hybrid: dataset.hybrid.success_rate_percent,
        },

        performance: {
            onchain: {
                blockchain_write_ms:
                    dataset.onchain.blockchain_write?.mean ?? null,
                blockchain_read_ms: onchainRead,
            },
            ipfs: {
                upload_ms: dataset.ipfs.upload?.mean ?? null,
                download_ms: dataset.ipfs.download?.mean ?? null,
            },
            hybrid: {
                ipfs_upload_ms:
                    dataset.hybrid.ipfs_upload?.mean ?? null,
                blockchain_write_ms:
                    dataset.hybrid.blockchain_write?.mean ?? null,
                blockchain_read_ms: hybridRead,
                ipfs_download_ms:
                    dataset.hybrid.ipfs_download?.mean ?? null,
            },
        },

        statistical_analysis: {
            onchain: {
                gas: dataset.onchain.gas ?? null,
                blockchain_write: dataset.onchain.blockchain_write ?? null,
                blockchain_read: dataset.onchain.blockchain_read ?? null,
            },

            ipfs: {
                upload: dataset.ipfs.upload ?? null,
                download: dataset.ipfs.download ?? null,
                end_to_end: dataset.ipfs.end_to_end ?? null,
            },

            hybrid: {
                gas: dataset.hybrid.gas ?? null,
                ipfs_upload: dataset.hybrid.ipfs_upload ?? null,
                blockchain_write: dataset.hybrid.blockchain_write ?? null,
                blockchain_read: dataset.hybrid.blockchain_read ?? null,
                ipfs_download: dataset.hybrid.ipfs_download ?? null,
                end_to_end: dataset.hybrid.end_to_end ?? null,
            },
        },

        gas_analysis: {
            onchain_mean_gas: onchainGas,
            hybrid_mean_gas: hybridGas,
            hybrid_gas_savings_percent:
                calculateImprovement(onchainGas, hybridGas),
        },

        ipfs_performance_comparison: {
            upload: {
                fastest_architecture: findFastestArchitecture({
                    IPFS: dataset.ipfs.upload?.mean ?? null,
                    HYBRID: dataset.hybrid.ipfs_upload?.mean ?? null,
                }),
                hybrid_improvement_percent: calculateImprovement(
                    dataset.ipfs.upload?.mean,
                    dataset.hybrid.ipfs_upload?.mean,
                ),
            },

            download: {
                fastest_architecture: findFastestArchitecture({
                    IPFS: dataset.ipfs.download?.mean ?? null,
                    HYBRID: dataset.hybrid.ipfs_download?.mean ?? null,
                }),
                hybrid_improvement_percent: calculateImprovement(
                    dataset.ipfs.download?.mean,
                    dataset.hybrid.ipfs_download?.mean,
                ),
            },
        },
        stability_analysis: {
            onchain_write: {
                cv_percent: calculateCoefficientOfVariation(
                    dataset.onchain.blockchain_write,
                ),
                interpretation: interpretCoefficientOfVariation(
                    calculateCoefficientOfVariation(
                        dataset.onchain.blockchain_write,
                    ),
                ),
            },

            onchain_read: {
                cv_percent: calculateCoefficientOfVariation(
                    dataset.onchain.blockchain_read,
                ),
                interpretation: interpretCoefficientOfVariation(
                    calculateCoefficientOfVariation(
                        dataset.onchain.blockchain_read,
                    ),
                ),
            },

            ipfs_upload: {
                cv_percent: calculateCoefficientOfVariation(
                    dataset.ipfs.upload,
                ),
                interpretation: interpretCoefficientOfVariation(
                    calculateCoefficientOfVariation(dataset.ipfs.upload),
                ),
            },

            ipfs_download: {
                cv_percent: calculateCoefficientOfVariation(
                    dataset.ipfs.download,
                ),
                interpretation: interpretCoefficientOfVariation(
                    calculateCoefficientOfVariation(dataset.ipfs.download),
                ),
            },

            hybrid_upload: {
                cv_percent: calculateCoefficientOfVariation(
                    dataset.hybrid.ipfs_upload,
                ),
                interpretation: interpretCoefficientOfVariation(
                    calculateCoefficientOfVariation(
                        dataset.hybrid.ipfs_upload,
                    ),
                ),
            },

            hybrid_download: {
                cv_percent: calculateCoefficientOfVariation(
                    dataset.hybrid.ipfs_download,
                ),
                interpretation: interpretCoefficientOfVariation(
                    calculateCoefficientOfVariation(
                        dataset.hybrid.ipfs_download,
                    ),
                ),
            },
        },
    };
}

function analyzeScalability(datasets: DatasetResult[]) {
    const architectures = ["onchain", "ipfs", "hybrid"] as const;

    return Object.fromEntries(
        architectures.map((architecture) => {
            const results = [...datasets].sort(
                (a, b) => a.size_bytes - b.size_bytes,
            );

            const fullySuccessful = results.filter(
                (dataset) =>
                    dataset[architecture].success_rate_percent === 100,
            );

            const firstFailure = results.find(
                (dataset) =>
                    dataset[architecture].success_rate_percent < 100,
            );

            return [
                architecture,
                {
                    maximum_tested_size_with_100_percent_success:
                        fullySuccessful.length > 0
                            ? fullySuccessful[fullySuccessful.length - 1].dataset
                            : null,

                    first_size_with_failures:
                        firstFailure?.dataset ?? null,

                    failure_rates: results.map((dataset) => ({
                        dataset: dataset.dataset,
                        failure_rate_percent:
                            100 - dataset[architecture].success_rate_percent,
                    })),
                },
            ];
        }),
    );
}

function generateConclusions(datasets: DatasetResult[]) {
    const onchainFailures = datasets.filter(
        (dataset) =>
            dataset.onchain.success_rate_percent < 100,
    );

    const ipfsFailures = datasets.filter(
        (dataset) =>
            dataset.ipfs.success_rate_percent < 100,
    );

    const hybridFailures = datasets.filter(
        (dataset) =>
            dataset.hybrid.success_rate_percent < 100,
    );

    return [
        {
            topic: "On-chain scalability",
            conclusion:
                onchainFailures.length > 0
                    ? `On-chain storage experienced failures starting at ${onchainFailures[0].dataset} in the tested environment.`
                    : "On-chain storage achieved 100% success across all tested sizes.",
        },
        {
            topic: "IPFS reliability",
            conclusion:
                ipfsFailures.length === 0
                    ? "IPFS achieved 100% success across all tested file sizes in the local Kubo environment."
                    : `IPFS experienced failures starting at ${ipfsFailures[0].dataset}.`,
        },
        {
            topic: "Hybrid reliability",
            conclusion:
                hybridFailures.length === 0
                    ? "Hybrid achieved 100% success across all tested file sizes in the local environment."
                    : `Hybrid experienced failures starting at ${hybridFailures[0].dataset}.`,
        },
    ];
}

function analyzeMetricTrend(points: TrendPoint[]) {
    const validPoints = points
        .filter(
            (point): point is TrendPoint & { mean: number } =>
                point.mean !== null && Number.isFinite(point.mean),
        )
        .sort((a, b) => a.size_bytes - b.size_bytes);

    if (validPoints.length < 2) {
        return {
            first_dataset: null,
            last_dataset: null,
            percentage_change: null,
            interpretation: "Insufficient data",
        };
    }

    const first = validPoints[0];
    const last = validPoints[validPoints.length - 1];

    const percentageChange = Number(
        (((last.mean - first.mean) / first.mean) * 100).toFixed(2),
    );

    return {
        first_dataset: first.dataset,
        last_dataset: last.dataset,
        percentage_change: percentageChange,
        interpretation:
            percentageChange > 0
                ? "Latency increased with file size"
                : percentageChange < 0
                    ? "Latency decreased with file size"
                    : "Latency remained unchanged",
    };
}

function generateTrendAnalysis(datasets: DatasetResult[]) {
    return {
        onchain_write: analyzeMetricTrend(
            datasets.map((dataset) => ({
                dataset: dataset.dataset,
                size_bytes: dataset.size_bytes,
                mean: dataset.onchain.blockchain_write?.mean ?? null,
            })),
        ),

        onchain_read: analyzeMetricTrend(
            datasets.map((dataset) => ({
                dataset: dataset.dataset,
                size_bytes: dataset.size_bytes,
                mean: dataset.onchain.blockchain_read?.mean ?? null,
            })),
        ),

        ipfs_upload: analyzeMetricTrend(
            datasets.map((dataset) => ({
                dataset: dataset.dataset,
                size_bytes: dataset.size_bytes,
                mean: dataset.ipfs.upload?.mean ?? null,
            })),
        ),

        ipfs_download: analyzeMetricTrend(
            datasets.map((dataset) => ({
                dataset: dataset.dataset,
                size_bytes: dataset.size_bytes,
                mean: dataset.ipfs.download?.mean ?? null,
            })),
        ),

        hybrid_upload: analyzeMetricTrend(
            datasets.map((dataset) => ({
                dataset: dataset.dataset,
                size_bytes: dataset.size_bytes,
                mean: dataset.hybrid.ipfs_upload?.mean ?? null,
            })),
        ),

        hybrid_download: analyzeMetricTrend(
            datasets.map((dataset) => ({
                dataset: dataset.dataset,
                size_bytes: dataset.size_bytes,
                mean: dataset.hybrid.ipfs_download?.mean ?? null,
            })),
        ),
    };
}

function calculatePearsonCorrelation(
    points: TrendPoint[],
): number | null {
    const validPoints = points.filter(
        (point): point is TrendPoint & { mean: number } =>
            point.mean !== null && Number.isFinite(point.mean),
    );

    if (validPoints.length < 3) {
        return null;
    }

    const x = validPoints.map((point) => point.size_bytes);
    const y = validPoints.map((point) => point.mean);

    const meanX = x.reduce((sum, value) => sum + value, 0) / x.length;
    const meanY = y.reduce((sum, value) => sum + value, 0) / y.length;

    const numerator = x.reduce(
        (sum, value, index) =>
            sum + (value - meanX) * (y[index] - meanY),
        0,
    );

    const denominatorX = x.reduce(
        (sum, value) => sum + (value - meanX) ** 2,
        0,
    );

    const denominatorY = y.reduce(
        (sum, value) => sum + (value - meanY) ** 2,
        0,
    );

    const denominator = Math.sqrt(denominatorX * denominatorY);

    if (denominator === 0) {
        return null;
    }

    return Number((numerator / denominator).toFixed(4));
}

function generateCorrelationAnalysis(datasets: DatasetResult[]) {
    const analyze = (points: TrendPoint[]) => {
        const correlation = calculatePearsonCorrelation(points);

        let interpretation = "Insufficient data";

        if (correlation !== null) {
            const absoluteCorrelation = Math.abs(correlation);

            if (absoluteCorrelation < 0.3) {
                interpretation = "Weak correlation";
            } else if (absoluteCorrelation < 0.7) {
                interpretation = "Moderate correlation";
            } else {
                interpretation = "Strong correlation";
            }
        }

        return {
            pearson_correlation: correlation,
            interpretation,
        };
    };

    return {
        onchain_write: analyze(
            datasets.map((dataset) => ({
                dataset: dataset.dataset,
                size_bytes: dataset.size_bytes,
                mean: dataset.onchain.blockchain_write?.mean ?? null,
            })),
        ),

        onchain_read: analyze(
            datasets.map((dataset) => ({
                dataset: dataset.dataset,
                size_bytes: dataset.size_bytes,
                mean: dataset.onchain.blockchain_read?.mean ?? null,
            })),
        ),

        ipfs_upload: analyze(
            datasets.map((dataset) => ({
                dataset: dataset.dataset,
                size_bytes: dataset.size_bytes,
                mean: dataset.ipfs.upload?.mean ?? null,
            })),
        ),

        ipfs_download: analyze(
            datasets.map((dataset) => ({
                dataset: dataset.dataset,
                size_bytes: dataset.size_bytes,
                mean: dataset.ipfs.download?.mean ?? null,
            })),
        ),

        hybrid_upload: analyze(
            datasets.map((dataset) => ({
                dataset: dataset.dataset,
                size_bytes: dataset.size_bytes,
                mean: dataset.hybrid.ipfs_upload?.mean ?? null,
            })),
        ),

        hybrid_download: analyze(
            datasets.map((dataset) => ({
                dataset: dataset.dataset,
                size_bytes: dataset.size_bytes,
                mean: dataset.hybrid.ipfs_download?.mean ?? null,
            })),
        ),
    };
}

async function main(): Promise<void> {
    console.log("\nLoading comparative benchmark data...");

    const report = await readReport();

    console.log(`Datasets loaded: ${report.datasets.length}`);

    // Advanced analysis will be implemented in the next steps.
    const analyses = report.datasets.map(analyzeDataset);

    await mkdir(resolve(root, "results/benchmarks"), {
        recursive: true,
    });

    await writeFile(
        outputPath,
        JSON.stringify(
            {
                title: "DAppStorageLab - Advanced Benchmark Analysis",
                generated_at: new Date().toISOString(),
                datasets: analyses,
                scalability_analysis: analyzeScalability(report.datasets),
                conclusions: generateConclusions(report.datasets),
                trend_analysis: generateTrendAnalysis(report.datasets),
                correlation_analysis: generateCorrelationAnalysis(report.datasets),
            },
            null,
            2,
        ),
        "utf-8",
    );

    console.log(`Advanced analysis saved to: ${outputPath}`);
}

main().catch((error: unknown) => {
    console.error("Advanced analysis failed:", error);
    process.exitCode = 1;
});