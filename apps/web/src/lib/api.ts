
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