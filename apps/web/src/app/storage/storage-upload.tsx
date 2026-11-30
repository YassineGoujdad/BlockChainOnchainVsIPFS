
"use client";

import { useState } from "react";
import { uploadOnChainFile, uploadIpfsFile, uploadHybridFile, } from "@/lib/api";
import { Upload, LoaderCircle, CheckCircle2, AlertCircle, FileUp, FileSearch, Blocks, HardDrive, Network } from "lucide-react";
import { retrieveOnChainFile, retrieveIpfsFile, retrieveHybridFile, type RetrievedFile, } from "@/lib/api";
import { Download } from "lucide-react";
import { ARCH_COLORS, type ArchitectureKey } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";
import { Card, CardHeader, Field, IconTile } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { inputClass, Label } from "@/components/ui/form";
import { Alert } from "@/components/ui/error-alert";
import ArchBadge from "@/components/ui/arch-badge";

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

/** Presentation-only mapping from the form value to design tokens / icons. */
const architectureVisuals: Record<Architecture, { key: ArchitectureKey; icon: typeof Blocks; limit: string }> = {
  onchain: { key: "ONCHAIN", icon: Blocks, limit: "Max 10 KB" },
  ipfs: { key: "IPFS", icon: HardDrive, limit: "Max 10 MB" },
  hybrid: { key: "HYBRID", icon: Network, limit: "Max 10 MB" },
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

  const activeVisual = architectureVisuals[architecture];
  const activeColors = ARCH_COLORS[activeVisual.key];

  return (
    <Card padding="lg">
      <CardHeader
        title="Upload a File"
        description="Choose a storage architecture and upload your file."
        icon={
          <IconTile className={cn(activeColors.bg, activeColors.text)}>
            <FileUp size={19} aria-hidden />
          </IconTile>
        }
      />

      <div className="space-y-6">
        {/* Architecture selector (native radio group) */}
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-ink-soft">
            Storage Architecture
          </legend>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(Object.entries(architectureLabels) as [Architecture, string][]).map(([value, label]) => {
              const visual = architectureVisuals[value];
              const colors = ARCH_COLORS[visual.key];
              const Icon = visual.icon;
              const selected = architecture === value;

              return (
                <label
                  key={value}
                  className={cn(
                    "relative flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-3 transition-[border-color,background-color,box-shadow]",
                    "has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-primary/20",
                    selected
                      ? cn(colors.border, colors.bg, "shadow-sm")
                      : "border-line-strong bg-surface hover:border-subtle hover:bg-surface-muted",
                  )}
                >
                  <input
                    type="radio"
                    name="architecture"
                    value={value}
                    checked={selected}
                    onChange={(event) => {
                      setArchitecture(event.target.value as Architecture);
                      setFile(null);
                      setResult(null);
                      setError(null);
                    }}
                    className="sr-only"
                  />
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-md",
                      selected ? cn("bg-surface", colors.text) : cn(colors.bg, colors.text),
                    )}
                  >
                    <Icon size={18} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-sm font-semibold", selected ? colors.text : "text-ink")}>
                      {label}
                    </span>
                    <span className="block text-xs text-muted">{visual.limit}</span>
                  </span>
                  <span
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2",
                      selected ? cn("border-transparent", colors.solid) : "border-line-strong",
                    )}
                    aria-hidden
                  >
                    {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {error && <Alert tone="danger">{error}</Alert>}

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {/* ── Upload ─────────────────────────────── */}
          <div className="min-w-0 space-y-4">
            <div>
              <Label hint={`Maximum file size: ${architecture === "onchain" ? "10 KB" : "10 MB"}`}>
                Select File
              </Label>

              <div className="rounded-lg border-2 border-dashed border-line-strong bg-surface-muted/60 p-6 text-center transition-colors hover:border-subtle">
                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-surface text-muted shadow-card ring-1 ring-line">
                  <Upload size={20} aria-hidden />
                </div>

                <input
                  type="file"
                  aria-label="Select file to upload"
                  onChange={(event) => {
                    setFile(event.target.files?.[0] ?? null);
                    setResult(null);
                    setError(null);
                  }}
                  className="mx-auto block w-full max-w-sm text-sm text-muted file:mr-3 file:h-9 file:cursor-pointer file:rounded-lg file:border file:border-line-strong file:bg-surface file:px-3.5 file:text-sm file:font-semibold file:text-ink-soft file:shadow-sm hover:file:bg-surface-muted"
                />

                {file ? (
                  <p className="mt-3 inline-flex max-w-full items-center gap-2 rounded-md bg-surface px-2.5 py-1 text-sm text-ink ring-1 ring-line">
                    <span className="truncate font-medium">{file.name}</span>
                    <span className="tabular shrink-0 text-muted">{(file.size / 1024).toFixed(2)} KB</span>
                  </p>
                ) : (
                  <p className="mt-3 text-xs text-muted">
                    Target: <span className={cn("font-medium", activeColors.text)}>{architectureLabels[architecture]}</span>
                  </p>
                )}
              </div>
            </div>

            <button
              onClick={handleUpload}
              disabled={!file || loading}
              className={buttonClass("primary", "lg", "w-full")}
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

            {result && (
              <div className="rounded-lg border border-success-line bg-surface">
                <div className="flex items-center justify-between gap-3 rounded-t-lg border-b border-success-line bg-success-soft px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="text-success" size={20} aria-hidden />
                    <h3 className="text-sm font-semibold text-[#065f46]">
                      Upload Successful
                    </h3>
                  </div>
                  <ArchBadge arch={activeVisual.key} label={architectureLabels[architecture]} size="sm" />
                </div>

                <div className="grid gap-4 p-4 sm:grid-cols-2">
                  <Field label="File Name" value={result.fileName} />
                  <Field label="File Size" value={`${result.fileSize} bytes`} />
                  <Field
                    label="API Upload Duration"
                    value={uploadDuration !== null ? `${uploadDuration} ms` : "—"}
                    valueClassName="text-primary"
                  />

                  {result.gasUsed && (
                    <Field label="Gas Used" value={result.gasUsed} />
                  )}

                  {result.blockNumber !== undefined && (
                    <Field label="Block Number" value={result.blockNumber} />
                  )}

                  {result.pinned !== undefined && (
                    <Field
                      label="IPFS Pinning"
                      value={result.pinned ? "Pinned" : "Not pinned"}
                      valueClassName={result.pinned ? "text-success" : "text-warning"}
                    />
                  )}

                  {(result.dataId || result.fileId || result.cid) && (
                    <Field
                      className="sm:col-span-2"
                      label={architecture === "ipfs" ? "IPFS CID" : "Storage ID"}
                      value={result.dataId ?? result.fileId ?? result.cid}
                      mono
                      valueClassName={cn("rounded-md bg-surface-muted px-2 py-1.5 ring-1 ring-line", activeColors.text)}
                    />
                  )}

                  {result.sha256 && (
                    <Field
                      className="sm:col-span-2"
                      label="SHA-256"
                      value={result.sha256}
                      mono
                      valueClassName="rounded-md bg-surface-muted px-2 py-1.5 ring-1 ring-line"
                    />
                  )}

                  {result.transactionHash && (
                    <Field
                      className="sm:col-span-2"
                      label="Transaction Hash"
                      value={result.transactionHash}
                      mono
                      valueClassName="rounded-md bg-surface-muted px-2 py-1.5 ring-1 ring-line"
                    />
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ── Retrieve ───────────────────────────── */}
          <div className="min-w-0 space-y-4 border-t border-line pt-6 xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0">
            <div className="flex items-start gap-3">
              <IconTile size="sm" className="bg-surface-muted text-muted ring-1 ring-line">
                <FileSearch size={16} aria-hidden />
              </IconTile>
              <div>
                <h3 className="text-[15px] font-semibold text-ink">
                  Retrieve a File
                </h3>
                <p className="mt-0.5 text-sm text-muted">
                  Enter the identifier returned after uploading your file.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={retrievalId}
                aria-label={architecture === "ipfs" ? "IPFS CID" : "File ID"}
                onChange={(event) => {
                  setRetrievalId(event.target.value);
                  setRetrievedFile(null);
                }}
                placeholder={
                  architecture === "ipfs"
                    ? "Enter IPFS CID"
                    : "Enter File ID"
                }
                className={cn(inputClass, "min-w-0 flex-1 font-mono text-[13px]")}
              />

              <button
                onClick={handleRetrieve}
                disabled={!retrievalId.trim() || retrievalLoading}
                className={buttonClass("secondary", "md", "shrink-0")}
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
              <div className="rounded-lg border border-line bg-surface">
                <div className="flex items-center gap-2.5 rounded-t-lg border-b border-line bg-surface-muted px-4 py-3">
                  <CheckCircle2 size={18} className="text-success" aria-hidden />
                  <span className="text-sm font-semibold text-ink">File retrieved successfully</span>
                </div>

                <div className="space-y-4 p-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="File size" value={`${retrievedFile.fileSize} bytes`} />
                    <Field
                      label="API Retrieval Duration"
                      value={retrievalDuration !== null ? `${retrievalDuration} ms` : "—"}
                      valueClassName="text-primary"
                    />
                  </div>

                  {retrievedFile.sha256 && (
                    <Field
                      label="SHA-256"
                      value={retrievedFile.sha256}
                      mono
                      valueClassName="rounded-md bg-surface-muted px-2 py-1.5 ring-1 ring-line"
                    />
                  )}

                  {integrityStatus && (
                    <div
                      className={cn(
                        "rounded-lg border p-3 text-sm",
                        integrityStatus === "verified"
                          ? "border-success-line bg-success-soft text-[#065f46]"
                          : "border-danger-line bg-danger-soft text-[#991b1b]",
                      )}
                    >
                      <div className="flex items-center gap-2 font-semibold">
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
                        <p className="mt-2 break-all font-mono text-xs leading-5 opacity-80">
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
                    className={buttonClass("success", "md")}
                  >
                    <Download size={16} />
                    Download Retrieved File
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
