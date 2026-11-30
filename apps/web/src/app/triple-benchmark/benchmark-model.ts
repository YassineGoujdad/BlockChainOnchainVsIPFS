import { Blocks, HardDrive, Network, type LucideIcon } from "lucide-react";
import type { TripleBenchmarkResponse, TripleBenchmarkResults } from "@/lib/api";
import type { ArchitectureKey } from "@/lib/design-tokens";

export type ArchId = keyof TripleBenchmarkResults;

export const ARCH_ORDER: readonly ArchId[] = ["onchain", "ipfs", "hybrid"];

export const ARCH_META: Record<
  ArchId,
  { key: ArchitectureKey; title: string; icon: LucideIcon; description: string }
> = {
  onchain: {
    key: "ONCHAIN",
    title: "On-chain",
    icon: Blocks,
    description: "Full file content stored in a Solidity contract",
  },
  ipfs: {
    key: "IPFS",
    title: "IPFS",
    icon: HardDrive,
    description: "File stored and pinned on IPFS, addressed by CID",
  },
  hybrid: {
    key: "HYBRID",
    title: "Hybrid",
    icon: Network,
    description: "File on IPFS, CID registered on the blockchain",
  },
};

/** Backend multer limit on /triple-benchmark/upload. */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
/** Limit the Storage page applies to on-chain uploads; larger files are likely to fail on-chain. */
export const ONCHAIN_SOFT_LIMIT_BYTES = 10 * 1024;

/** SHA-256 of a file computed in the browser, or null when Web Crypto is unavailable (non-secure context). */
export async function sha256OfFile(file: File): Promise<string | null> {
  if (typeof crypto === "undefined" || !crypto.subtle) return null;
  try {
    const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}

export function parseGas(value: string | undefined): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms)) return "—";
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${ms.toFixed(0)} ms`;
}

/** Always in milliseconds (e.g. "1,234 ms"), so per-architecture timings compare at a glance. */
export function formatMs(ms: number): string {
  if (!Number.isFinite(ms)) return "—";
  return `${Math.round(ms).toLocaleString()} ms`;
}

export interface ArchTiming {
  arch: ArchId;
  success: boolean;
  /** Duration returned by the backend, or null when it was not returned. */
  durationMs: number | null;
}

/** Per-architecture timings in display order, straight from the API response. */
export function getArchTimings(results: TripleBenchmarkResults): ArchTiming[] {
  return ARCH_ORDER.map((arch) => {
    const { success, durationMs } = results[arch];
    return { arch, success, durationMs: typeof durationMs === "number" ? durationMs : null };
  });
}

/* ── Integrity verification ─────────────────────────────────── */

export type IntegrityEntryStatus = "match" | "mismatch" | "missing" | "not-compared";
export type IntegrityOverall = "verified" | "mismatch" | "partial" | "unavailable";

export interface IntegrityEntry {
  arch: ArchId;
  status: IntegrityEntryStatus;
  sha256?: string;
}

export interface IntegrityReport {
  overall: IntegrityOverall;
  /** Hash every entry is compared against: the browser hash when available, otherwise the most common backend hash. */
  reference: string | null;
  referenceSource: "local" | "backend" | null;
  localSha256: string | null;
  localMatches: boolean | null;
  entries: IntegrityEntry[];
  comparedCount: number;
}

const normaliseHash = (h: unknown) =>
  typeof h === "string" && h.trim() ? h.trim().toLowerCase() : undefined;

/**
 * Compares the SHA-256 returned by every *successful* architecture with each other and,
 * when available, with a hash computed locally from the selected file.
 * A successful upload is never treated as verified unless its hash is present and matches.
 */
export function buildIntegrityReport(
  data: TripleBenchmarkResponse,
  localSha256: string | null,
): IntegrityReport {
  const local = normaliseHash(localSha256) ?? null;

  const raw = ARCH_ORDER.map((arch) => {
    const result = data.results[arch];
    return { arch, success: result.success, sha256: result.success ? normaliseHash(result.sha256) : undefined };
  });

  const backendHashes = raw.flatMap((r) => (r.sha256 ? [r.sha256] : []));

  let reference: string | null = local;
  let referenceSource: IntegrityReport["referenceSource"] = local ? "local" : null;
  if (!reference && backendHashes.length > 0) {
    const counts = new Map<string, number>();
    for (const h of backendHashes) counts.set(h, (counts.get(h) ?? 0) + 1);
    reference = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    referenceSource = "backend";
  }

  const entries: IntegrityEntry[] = raw.map((r) => {
    if (!r.success) return { arch: r.arch, status: "not-compared" };
    if (!r.sha256) return { arch: r.arch, status: "missing" };
    return { arch: r.arch, sha256: r.sha256, status: r.sha256 === reference ? "match" : "mismatch" };
  });

  const distinct = new Set([...backendHashes, ...(local ? [local] : [])]);
  const sources = backendHashes.length + (local ? 1 : 0);
  const anyMissing = entries.some((e) => e.status === "missing");

  let overall: IntegrityOverall;
  if (backendHashes.length === 0 || sources < 2) overall = "unavailable";
  else if (distinct.size > 1) overall = "mismatch";
  else if (anyMissing) overall = "partial";
  else overall = "verified";

  return {
    overall,
    reference,
    referenceSource,
    localSha256: local,
    localMatches: local && backendHashes.length > 0 ? backendHashes.every((h) => h === local) : null,
    entries,
    comparedCount: backendHashes.length,
  };
}
