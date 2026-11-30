
const API_URL = process.env.NEXT_PUBLIC_API_URL;

if (!API_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not configured");
}

export interface BlockchainStatus {
  connected: boolean;
  chainId: string;
  wallet: string;
  balance: string;
}

export interface ContractAddresses {
  onChainStorage: string;
  ipfsStorage: string;
}
export interface IpfsStatus {
  connected: boolean;
  nodeId: string;
  agentVersion: string;
  protocolVersion: string;
}
export interface RetrievedFile {
  success: boolean;
  cid?: string;
  fileId?: string;
  dataId?: string;
  fileSize: number;
  sha256?: string;
  content: string;
}

export interface StatisticsOverview {
  totalFiles: number;
  filesByArchitecture: {
    ONCHAIN: number;
    IPFS: number;
    HYBRID: number;
  };
  totalOperations: number;
  operationsByType: {
    UPLOAD: number;
    RETRIEVE: number;
  };
  successRate: number;
  averageDuration: number;
}

export interface ArchitectureStatistics {
  architecture: "ONCHAIN" | "IPFS" | "HYBRID";
  totalFiles: number;
  totalOperations: number;
  uploads: number;
  retrieves: number;
  successRate: number;
  averageDuration: number;
  averageGasUsed: number | null;
}


export interface AdvancedDataset {
  dataset: string;
  size_bytes: number;
  reliability: {
    onchain: number;
    ipfs: number;
    hybrid: number;
  };
  performance: {
    onchain: {
      blockchain_write_ms: number;
      blockchain_read_ms: number;
    };
    ipfs: {
      upload_ms: number;
      download_ms: number;
    };
    hybrid: {
      ipfs_upload_ms: number;
      blockchain_write_ms: number;
      blockchain_read_ms: number;
      ipfs_download_ms: number;
    };
  };

    statistical_analysis: {
    onchain: {
      gas: StatisticalMetric | null;
      blockchain_write: StatisticalMetric | null;
      blockchain_read: StatisticalMetric | null;
    };
    ipfs: {
      upload: StatisticalMetric | null;
      download: StatisticalMetric | null;
      end_to_end: StatisticalMetric | null;
    };
    hybrid: {
      gas: StatisticalMetric | null;
      ipfs_upload: StatisticalMetric | null;
      blockchain_write: StatisticalMetric | null;
      blockchain_read: StatisticalMetric | null;
      ipfs_download: StatisticalMetric | null;
      end_to_end: StatisticalMetric | null;
    };
  };

  gas_analysis: {
    onchain_mean_gas: number | null;
    hybrid_mean_gas: number | null;
    hybrid_gas_savings_percent: number | null;
  };
  ipfs_performance_comparison: {
    upload: {
      fastest_architecture: string;
      hybrid_improvement_percent: number | null;
    };
    download: {
      fastest_architecture: string;
      hybrid_improvement_percent: number | null;
    };
  };
  stability_analysis: Record<
    string,
    {
      cv_percent: number | null;
      interpretation: string;
    }
  >;
}

export interface StatisticalMetric {
  mean: number | null;
  median: number | null;
  standard_deviation: number | null;
  p95: number | null;
}

export interface AdvancedAnalysis {
  title: string;
  generated_at: string;
  datasets: AdvancedDataset[];
  scalability_analysis: Record<
    string,
    {
      maximum_tested_size_with_100_percent_success: string | null;
      first_size_with_failures: string | null;
      failure_rates: {
        dataset: string;
        failure_rate_percent: number;
      }[];
    }
  >;
  conclusions: {
    topic: string;
    conclusion: string;
  }[];
  trend_analysis: Record<
    string,
    {
      first_dataset: string;
      last_dataset: string;
      percentage_change: number | null;
      interpretation: string;
    }
  >;
  correlation_analysis: Record<
    string,
    {
      pearson_correlation: number | null;
      interpretation: string;
    }
  >;
}


async function apiRequest<T>(endpoint: string): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`);

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function getStatisticsOverview(): Promise<StatisticsOverview> {
  return apiRequest<StatisticsOverview>('/statistics/overview');
}


export function getBlockchainStatus() {
  return apiRequest<BlockchainStatus>("/blockchain/status");
}

export function getContractAddresses() {
  return apiRequest<ContractAddresses>("/blockchain/contracts");
}

export function getIpfsStatus() {
  return apiRequest<IpfsStatus>("/ipfs/status");
}

async function uploadFile<T>(
  endpoint: string,
  file: File,
): Promise<T> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_URL}${endpoint}`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Upload failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export function uploadOnChainFile<T>(file: File) {
  return uploadFile<T>("/blockchain/store", file);
}

export function uploadIpfsFile<T>(file: File) {
  return uploadFile<T>("/ipfs/upload", file);
}

export function uploadHybridFile<T>(file: File) {
  return uploadFile<T>("/hybrid/upload", file);
}

export function retrieveIpfsFile(cid: string) {
  return apiRequest<RetrievedFile>(
    `/ipfs/retrieve/${encodeURIComponent(cid)}`,
  );
}

export function retrieveOnChainFile(dataId: string) {
  return apiRequest<RetrievedFile>(
    `/blockchain/retrieve/${encodeURIComponent(dataId)}`,
  );
}

export function retrieveHybridFile(fileId: string) {
  return apiRequest<RetrievedFile>(
    `/hybrid/retrieve/${encodeURIComponent(fileId)}`,
  );

}

export async function getArchitectureStatistics(): Promise<
  ArchitectureStatistics[]
> {
  return apiRequest<ArchitectureStatistics[]>('/statistics/architectures');
}


export async function getAdvancedAnalysis(): Promise<AdvancedAnalysis> {
  return apiRequest<AdvancedAnalysis>('/statistics/advanced-analysis');
}

/* ──────────────────────────────────────────────────────────────
   Triple Upload Benchmark — POST /triple-benchmark/upload
   ────────────────────────────────────────────────────────────── */

/** Fields every architecture may return. All optional: a failed upload only carries `error`. */
interface TripleResultBase {
  success: boolean;
  error?: string;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  sha256?: string;
  /** Server-side time spent on this architecture's upload, in ms. Also returned on failure (time until it failed). */
  durationMs?: number;
}

export interface TripleOnChainResult extends TripleResultBase {
  dataId?: string;
  transactionHash?: string;
  gasUsed?: string;
  blockNumber?: number;
}

export interface TripleIpfsResult extends TripleResultBase {
  cid?: string;
  pinned?: boolean;
}

export interface TripleHybridResult extends TripleResultBase {
  storageType?: string;
  fileId?: string;
  cid?: string;
  transactionHash?: string;
  gasUsed?: string;
  blockNumber?: number;
  pinned?: boolean;
}

export interface TripleBenchmarkResults {
  onchain: TripleOnChainResult;
  ipfs: TripleIpfsResult;
  hybrid: TripleHybridResult;
}

export interface TripleBenchmarkResponse {
  fileName: string;
  fileSize: number;
  /** Server-side wall-clock time for all three uploads together (they run one after another). */
  totalDurationMs: number;
  results: TripleBenchmarkResults;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Coerces one architecture entry; a missing or malformed entry becomes an explicit failure. */
function normaliseTripleResult<T extends TripleResultBase>(value: unknown, label: string): T {
  if (!isRecord(value)) {
    return { success: false, error: `No ${label} result was returned by the backend.` } as T;
  }
  const durationMs =
    typeof value.durationMs === "number" && Number.isFinite(value.durationMs) && value.durationMs >= 0
      ? value.durationMs
      : undefined;
  return { ...value, success: value.success === true, durationMs } as T;
}

/** Extracts a readable message from a NestJS error body (`{ message, error, statusCode }`). */
async function readErrorMessage(response: Response): Promise<string> {
  const fallback = `Request failed with status ${response.status}`;
  try {
    const text = await response.text();
    if (!text) return fallback;
    try {
      const body: unknown = JSON.parse(text);
      if (isRecord(body)) {
        const message = body.message;
        if (Array.isArray(message)) return message.join(", ");
        if (typeof message === "string" && message) return message;
      }
    } catch {
      /* not JSON — use raw text */
    }
    return text;
  } catch {
    return fallback;
  }
}

/**
 * Uploads one file and stores it with all three architectures (on-chain, IPFS, hybrid).
 * Per-architecture failures are reported inside `results`; this only throws on
 * network errors, non-2xx responses or an unrecognisable response body.
 */
export async function runTripleBenchmark(
  file: File,
  signal?: AbortSignal,
): Promise<TripleBenchmarkResponse> {
  const formData = new FormData();
  formData.append("file", file);

  let response: Response;
  try {
    // No Content-Type header: the browser sets the multipart boundary.
    response = await fetch(`${API_URL}/triple-benchmark/upload`, {
      method: "POST",
      body: formData,
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new Error(
      `Could not reach the API at ${API_URL}. Check that the backend is running and reachable.`,
    );
  }

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("The backend returned a response that is not valid JSON.");
  }

  if (!isRecord(body) || !isRecord(body.results)) {
    throw new Error("Unexpected response format: the benchmark results are missing.");
  }

  return {
    fileName: typeof body.fileName === "string" ? body.fileName : file.name,
    fileSize: typeof body.fileSize === "number" ? body.fileSize : file.size,
    totalDurationMs:
      typeof body.totalDurationMs === "number" && Number.isFinite(body.totalDurationMs)
        ? body.totalDurationMs
        : NaN,
    results: {
      onchain: normaliseTripleResult<TripleOnChainResult>(body.results.onchain, "on-chain"),
      ipfs: normaliseTripleResult<TripleIpfsResult>(body.results.ipfs, "IPFS"),
      hybrid: normaliseTripleResult<TripleHybridResult>(body.results.hybrid, "hybrid"),
    },
  };
}
