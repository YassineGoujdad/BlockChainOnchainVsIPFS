import { CircleCheck, CircleX, LoaderCircle } from "lucide-react";
import type {
  TripleBenchmarkResults,
  TripleHybridResult,
  TripleIpfsResult,
  TripleOnChainResult,
} from "@/lib/api";
import { ARCH_COLORS } from "@/lib/design-tokens";
import { cn, formatBytes } from "@/lib/utils";
import { Card, DataRow, IconTile } from "@/components/ui/card";
import Badge from "@/components/ui/badge";
import CopyableId from "@/components/ui/copyable-id";
import { NA } from "@/components/ui/table";
import { ARCH_META, ARCH_ORDER, formatMs, parseGas, type ArchId } from "./benchmark-model";

type CardState = "running" | "success" | "failed";

/* ── Value renderers: every field tolerates being absent ───── */

const missing = <NA>Not returned</NA>;

function idValue(value: string | undefined, label: string) {
  return value ? <CopyableId value={value} label={label} /> : missing;
}

function gasValue(value: string | undefined) {
  const gas = parseGas(value);
  return gas === null ? missing : gas.toLocaleString();
}

function numberValue(value: number | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? value.toLocaleString() : missing;
}

function sizeValue(bytes: number | undefined) {
  return typeof bytes === "number" ? (
    <span title={`${bytes.toLocaleString()} bytes`}>{formatBytes(bytes)}</span>
  ) : (
    missing
  );
}

function durationValue(ms: number | undefined) {
  return typeof ms === "number" ? (
    <span className="font-semibold tabular-nums text-ink" title={`${ms.toFixed(2)} ms (server-side)`}>
      {formatMs(ms)}
    </span>
  ) : (
    missing
  );
}

function pinnedValue(pinned: boolean | undefined) {
  if (pinned === undefined) return missing;
  return (
    <Badge tone={pinned ? "success" : "warning"}>
      {pinned ? "Pinned" : "Not pinned"}
    </Badge>
  );
}

function onChainRows(r: TripleOnChainResult) {
  return [
    ["Duration", durationValue(r.durationMs)],
    ["Data ID", idValue(r.dataId, "data ID")],
    ["Transaction hash", idValue(r.transactionHash, "transaction hash")],
    ["Gas used", gasValue(r.gasUsed)],
    ["Block number", numberValue(r.blockNumber)],
    ["File size", sizeValue(r.fileSize)],
    ["SHA-256", idValue(r.sha256, "SHA-256 hash")],
  ] as const;
}

function ipfsRows(r: TripleIpfsResult) {
  return [
    ["Duration", durationValue(r.durationMs)],
    ["CID", idValue(r.cid, "IPFS CID")],
    ["Pinned", pinnedValue(r.pinned)],
    ["File size", sizeValue(r.fileSize)],
    ["SHA-256", idValue(r.sha256, "SHA-256 hash")],
  ] as const;
}

function hybridRows(r: TripleHybridResult) {
  return [
    ["Duration", durationValue(r.durationMs)],
    ["File ID", idValue(r.fileId, "file ID")],
    ["CID", idValue(r.cid, "IPFS CID")],
    ["Transaction hash", idValue(r.transactionHash, "transaction hash")],
    ["Gas used", gasValue(r.gasUsed)],
    ["Block number", numberValue(r.blockNumber)],
    ["Pinned", pinnedValue(r.pinned)],
    ["SHA-256", idValue(r.sha256, "SHA-256 hash")],
  ] as const;
}

const ROW_LABELS: Record<ArchId, string[]> = {
  onchain: ["Duration", "Data ID", "Transaction hash", "Gas used", "Block number", "File size", "SHA-256"],
  ipfs: ["Duration", "CID", "Pinned", "File size", "SHA-256"],
  hybrid: ["Duration", "File ID", "CID", "Transaction hash", "Gas used", "Block number", "Pinned", "SHA-256"],
};

/* ── Card ──────────────────────────────────────────────────── */

function StatusBadge({ state }: { state: CardState }) {
  if (state === "running")
    return (
      <Badge tone="info" icon={<LoaderCircle size={12} className="animate-spin" aria-hidden />}>
        Running
      </Badge>
    );
  if (state === "success")
    return (
      <Badge tone="success" icon={<CircleCheck size={12} aria-hidden />}>
        Success
      </Badge>
    );
  return (
    <Badge tone="danger" icon={<CircleX size={12} aria-hidden />}>
      Failed
    </Badge>
  );
}

function ErrorDetails({ message }: { message?: string }) {
  const text = message?.trim() || "The backend reported a failure without an error message.";
  const long = text.length > 180;
  return (
    <div className="rounded-lg border border-danger-line bg-danger-soft p-3 text-sm text-[#991b1b]">
      <p className="font-semibold">Upload failed</p>
      <p className={cn("mt-1 break-words text-[13px] leading-5", long && "line-clamp-3")}>{text}</p>
      {long && (
        <details className="mt-2">
          <summary className="cursor-pointer text-xs font-semibold hover:underline">
            Show full error
          </summary>
          <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-md bg-surface p-2 font-mono text-[11px] leading-4 text-ink-soft ring-1 ring-danger-line">
            {text}
          </pre>
        </details>
      )}
    </div>
  );
}

interface ArchitectureCardProps {
  arch: ArchId;
  state: CardState;
  results?: TripleBenchmarkResults;
}

function ArchitectureCard({ arch, state, results }: ArchitectureCardProps) {
  const meta = ARCH_META[arch];
  const colors = ARCH_COLORS[meta.key];
  const Icon = meta.icon;

  let rows: readonly (readonly [string, React.ReactNode])[] = [];
  let error: string | undefined;
  let durationMs: number | undefined;
  if (results && state !== "running") {
    if (arch === "onchain") rows = onChainRows(results.onchain);
    else if (arch === "ipfs") rows = ipfsRows(results.ipfs);
    else rows = hybridRows(results.hybrid);
    error = results[arch].error;
    durationMs = results[arch].durationMs;
  }

  return (
    <Card
      padding="none"
      className={cn("relative flex min-w-0 flex-col overflow-hidden", state === "failed" && "border-danger-line")}
      aria-busy={state === "running"}
    >
      <span className={cn("absolute inset-x-0 top-0 h-1", colors.solid)} aria-hidden />

      <div className="flex items-start justify-between gap-3 border-b border-line px-5 pb-4 pt-5">
        <div className="flex min-w-0 items-start gap-3">
          <IconTile className={cn(colors.bg, colors.text)}>
            <Icon size={19} aria-hidden />
          </IconTile>
          <div className="min-w-0">
            <h3 className={cn("text-[15px] font-semibold leading-6", colors.text)}>{meta.title}</h3>
            <p className="text-xs leading-5 text-muted">{meta.description}</p>
          </div>
        </div>
        <StatusBadge state={state} />
      </div>

      <div className="flex-1 px-5 py-3">
        {state === "running" ? (
          <div aria-hidden>
            {ROW_LABELS[arch].map((label) => (
              <div
                key={label}
                className="flex items-center justify-between gap-4 border-b border-line py-2.5 last:border-b-0"
              >
                <span className="text-sm text-subtle">{label}</span>
                <span className="h-4 w-24 animate-pulse rounded bg-line/70" />
              </div>
            ))}
          </div>
        ) : state === "failed" ? (
          <div className="py-2">
            <ErrorDetails message={error} />
            {typeof durationMs === "number" && (
              <p className="mt-2 text-xs leading-5 text-muted">
                Failed after <span className="tabular-nums">{formatMs(durationMs)}</span>. Not a
                completed-upload time, so it is excluded from the duration comparison.
              </p>
            )}
          </div>
        ) : (
          <div>
            {rows.map(([label, value]) => (
              <DataRow key={label} label={label} value={value} className="items-center" />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

interface ResultCardsProps {
  running: boolean;
  results?: TripleBenchmarkResults;
}

export default function ResultCards({ running, results }: ResultCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {ARCH_ORDER.map((arch) => {
        const state: CardState = running || !results ? "running" : results[arch].success ? "success" : "failed";
        return <ArchitectureCard key={arch} arch={arch} state={state} results={results} />;
      })}
    </div>
  );
}
