
"use client";

import { useState } from "react";
import { uploadOnChainFile, uploadIpfsFile, uploadHybridFile, } from "@/lib/api";
import { Upload, LoaderCircle, CheckCircle2, AlertCircle } from "lucide-react";
import { retrieveOnChainFile, retrieveIpfsFile, retrieveHybridFile, type RetrievedFile, } from "@/lib/api";
import { Download } from "lucide-react";

type Architecture = "onchain" | "ipfs" | "hybrid";

interface UploadResult {
  success?: boolean;
  storageType?: string;
  dataId?: string;
  fileId?: string;
  cid?: string;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  sha256?: string;
  transactionHash?: string;
  gasUsed?: string;
  blockNumber?: number;
  pinned?: boolean;
}

const architectureLabels: Record<Architecture, string> = {
  onchain: "On-chain Storage",
  ipfs: "IPFS Storage",
  hybrid: "Hybrid Storage",
};

async function calculateSHA256(content: string): Promise<string> {
  const binary = atob(content);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));

  const hashBuffer = await crypto.subtle.digest("SHA-256", bytes);

  return Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export default function StorageUpload() {
  const [architecture, setArchitecture] =
    useState<Architecture>("onchain");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retrievalId, setRetrievalId] = useState("");
  const [retrievedFile, setRetrievedFile] = useState<RetrievedFile | null>(null);
  const [retrievalLoading, setRetrievalLoading] = useState(false);
  const [integrityStatus, setIntegrityStatus] = useState<"verified" | "failed" | null>(null);

  const [calculatedHash, setCalculatedHash] = useState<string | null>(null);
  const [uploadDuration, setUploadDuration] = useState<number | null>(null);
  const [retrievalDuration, setRetrievalDuration] = useState<number | null>(null);

  const maxSize =
    architecture === "onchain"
      ? 10 * 1024
      : 10 * 1024 * 1024;

  async function handleUpload() {
    if (!file) {
      setError("Please select a file first.");
      return;
    }

    if (file.size > maxSize) {
      setError(
        `File too large. Maximum size: ${architecture === "onchain" ? "10 KB" : "10 MB"
        }.`,
      );
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    const startTime = performance.now();

    try {
      let response: UploadResult;

      switch (architecture) {
        case "onchain":
          response = await uploadOnChainFile<UploadResult>(file);
          break;
        case "ipfs":
          response = await uploadIpfsFile<UploadResult>(file);
          break;
        case "hybrid":
          response = await uploadHybridFile<UploadResult>(file);
          break;
      }

      setResult(response);
      setUploadDuration(Number((performance.now() - startTime).toFixed(2)),);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Upload failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleRetrieve() {
    if (!retrievalId.trim()) {
      setError("Please enter a CID or file ID.");
      return;
    }

    setRetrievalLoading(true);
    setError(null);
    setRetrievedFile(null);

    const startTime = performance.now();

    try {
      let response: RetrievedFile;

      switch (architecture) {
        case "onchain":
          response = await retrieveOnChainFile(retrievalId.trim());
          break;
        case "ipfs":
          response = await retrieveIpfsFile(retrievalId.trim());
          break;
        case "hybrid":
          response = await retrieveHybridFile(retrievalId.trim());
          break;
      }

      setRetrievedFile(response);
      setRetrievalDuration(
        Number((performance.now() - startTime).toFixed(2)),
      );
      const hash = await calculateSHA256(response.content);

      setCalculatedHash(hash);
      setIntegrityStatus(
        response.sha256 && hash === response.sha256
          ? "verified"
          : "failed",
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "File retrieval failed.",
      );
    } finally {
      setRetrievalLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-white/10 bg-[#111a2e] p-6">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-white">
          Upload a File
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Choose a storage architecture and upload your file.
        </p>
      </div>

      <div className="space-y-5">
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Storage Architecture
          </label>

          <select
            value={architecture}
            onChange={(event) => {
              setArchitecture(event.target.value as Architecture);
              setFile(null);
              setResult(null);
              setError(null);
            }}
            className="w-full rounded-lg border border-white/10 bg-[#0b1324] p-3 text-sm text-white outline-none focus:border-blue-500"
          >
            {Object.entries(architectureLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Select File
          </label>

          <div className="rounded-lg border border-dashed border-white/20 bg-[#0b1324] p-6 text-center">
            <Upload className="mx-auto mb-3 text-slate-400" size={28} />

            <input
              type="file"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setResult(null);
                setError(null);
              }}
              className="block w-full text-sm text-slate-400 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-500/10 file:px-4 file:py-2 file:text-sm file:font-medium file:text-blue-400 hover:file:bg-blue-500/20"
            />

            <p className="mt-3 text-xs text-slate-500">
              Maximum file size: {architecture === "onchain" ? "10 KB" : "10 MB"}
            </p>

            {file && (
              <p className="mt-3 text-sm text-cyan-400">
                {file.name} — {(file.size / 1024).toFixed(2)} KB
              </p>
            )}
          </div>
        </div>

        <button
          onClick={handleUpload}
          disabled={!file || loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <LoaderCircle className="animate-spin" size={18} />
              Uploading...
            </>
          ) : (
            <>
              <Upload size={18} />
              Upload File
            </>
          )}
        </button>

        {error && (
          <div className="flex gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <AlertCircle size={18} className="shrink-0" />
            {error}
          </div>
        )}


        {result && (
          <div className="rounded-xl border border-emerald-500/20 bg-[#0b1727] p-5">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-emerald-500/10 p-2">
                <CheckCircle2 className="text-emerald-400" size={22} />
              </div>
              <div>
                <h3 className="font-semibold text-white">
                  Upload Successful
                </h3>
                <p className="text-xs text-slate-400">
                  {architectureLabels[architecture]}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">File Name</p>
                <p className="mt-1 text-sm text-white">{result.fileName}</p>
              </div>

              <div>
                <p className="text-xs text-slate-500">File Size</p>
                <p className="mt-1 text-sm text-white">
                  {result.fileSize} bytes
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">API Upload Duration</p>
                <p className="mt-1 text-sm text-cyan-400">
                  {uploadDuration !== null ? `${uploadDuration} ms` : "—"}
                </p>
              </div>

              {(result.dataId || result.fileId || result.cid) && (
                <div className="sm:col-span-2">
                  <p className="text-xs text-slate-500">
                    {architecture === "ipfs" ? "IPFS CID" : "Storage ID"}
                  </p>
                  <p className="mt-1 break-all font-mono text-xs text-cyan-400">
                    {result.dataId ?? result.fileId ?? result.cid}
                  </p>
                </div>
              )}

              {result.sha256 && (
                <div className="sm:col-span-2">
                  <p className="text-xs text-slate-500">SHA-256</p>
                  <p className="mt-1 break-all font-mono text-xs text-slate-300">
                    {result.sha256}
                  </p>
                </div>
              )}

              {result.transactionHash && (
                <div className="sm:col-span-2">
                  <p className="text-xs text-slate-500">Transaction Hash</p>
                  <p className="mt-1 break-all font-mono text-xs text-purple-400">
                    {result.transactionHash}
                  </p>
                </div>
              )}

              {result.gasUsed && (
                <div>
                  <p className="text-xs text-slate-500">Gas Used</p>
                  <p className="mt-1 text-sm text-white">{result.gasUsed}</p>
                </div>
              )}

              {result.blockNumber !== undefined && (
                <div>
                  <p className="text-xs text-slate-500">Block Number</p>
                  <p className="mt-1 text-sm text-white">{result.blockNumber}</p>
                </div>
              )}

              {result.pinned !== undefined && (
                <div>
                  <p className="text-xs text-slate-500">IPFS Pinning</p>
                  <p className="mt-1 text-sm text-emerald-400">
                    {result.pinned ? "Pinned" : "Not pinned"}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}


        <div className="border-t border-white/10 pt-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-white">
              Retrieve a File
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              Enter the identifier returned after uploading your file.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={retrievalId}
              onChange={(event) => {
                setRetrievalId(event.target.value);
                setRetrievedFile(null);
              }}
              placeholder={
                architecture === "ipfs"
                  ? "Enter IPFS CID"
                  : "Enter File ID"
              }
              className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0b1324] p-3 text-sm text-white outline-none focus:border-cyan-500"
            />

            <button
              onClick={handleRetrieve}
              disabled={!retrievalId.trim() || retrievalLoading}
              className="flex items-center justify-center gap-2 rounded-lg bg-cyan-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {retrievalLoading ? (
                <LoaderCircle className="animate-spin" size={18} />
              ) : (
                <Download size={18} />
              )}
              {retrievalLoading ? "Retrieving..." : "Retrieve File"}
            </button>
          </div>

          {retrievedFile && (
            <div className="mt-5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
              <div className="mb-3 flex items-center gap-2 text-emerald-400">
                <CheckCircle2 size={19} />
                <span className="font-semibold">File retrieved successfully</span>
              </div>

              <div className="space-y-2 text-sm">
                <p className="text-slate-300">
                  File size: {retrievedFile.fileSize} bytes
                </p>
                <p className="text-sm text-slate-400">
                  API Retrieval Duration:{" "}
                  <span className="text-cyan-400">
                    {retrievalDuration !== null ? `${retrievalDuration} ms` : "—"}
                  </span>
                </p>

                {retrievedFile.sha256 && (
                  <p className="break-all font-mono text-xs text-slate-400">
                    SHA-256: {retrievedFile.sha256}
                  </p>
                )}
              </div>
              {integrityStatus && (
                <div
                  className={`mt-3 rounded-lg p-3 text-sm ${integrityStatus === "verified"
                    ? "border border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                    : "border border-red-500/20 bg-red-500/10 text-red-400"
                    }`}
                >
                  <div className="flex items-center gap-2">
                    {integrityStatus === "verified" ? (
                      <CheckCircle2 size={16} />
                    ) : (
                      <AlertCircle size={16} />
                    )}
                    <span>
                      {integrityStatus === "verified"
                        ? "SHA-256 integrity verified"
                        : "SHA-256 integrity check failed"}
                    </span>
                  </div>

                  {calculatedHash && (
                    <p className="mt-2 break-all font-mono text-xs text-slate-400">
                      Calculated SHA-256: {calculatedHash}
                    </p>
                  )}
                </div>
              )}

              <button
                onClick={() => {
                  const bytes = Uint8Array.from(
                    atob(retrievedFile.content),
                    (char) => char.charCodeAt(0),
                  );

                  const blob = new Blob([bytes]);
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement("a");

                  link.href = url;
                  link.download = file?.name ?? "retrieved-file";
                  link.click();

                  URL.revokeObjectURL(url);
                }}
                className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500"
              >
                <Download size={16} />
                Download Retrieved File
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
