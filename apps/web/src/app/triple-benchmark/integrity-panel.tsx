import { CircleCheck, CircleMinus, CircleX, Monitor, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardHeader, IconTile } from "@/components/ui/card";
import Badge from "@/components/ui/badge";
import ArchBadge from "@/components/ui/arch-badge";
import CopyableId from "@/components/ui/copyable-id";
import { NA } from "@/components/ui/table";
import { ARCH_META, type IntegrityEntryStatus, type IntegrityReport } from "./benchmark-model";

const OVERALL = {
  verified: {
    icon: ShieldCheck,
    title: "Integrity verified",
    tile: "bg-success-soft text-success",
    box: "border-success-line bg-success-soft text-[#065f46]",
  },
  partial: {
    icon: ShieldQuestion,
    title: "Partially verified",
    tile: "bg-warning-soft text-warning",
    box: "border-warning-line bg-warning-soft text-[#92400e]",
  },
  mismatch: {
    icon: ShieldAlert,
    title: "Integrity mismatch",
    tile: "bg-danger-soft text-danger",
    box: "border-danger-line bg-danger-soft text-[#991b1b]",
  },
  unavailable: {
    icon: ShieldQuestion,
    title: "Verification unavailable",
    tile: "bg-surface-muted text-muted ring-1 ring-line",
    box: "border-line bg-surface-muted text-ink-soft",
  },
} as const;

function overallMessage(report: IntegrityReport): string {
  const n = report.comparedCount;
  switch (report.overall) {
    case "verified":
      return report.localSha256
        ? `All ${n} returned SHA-256 hash${n > 1 ? "es" : ""} match the hash computed from your file in the browser.`
        : `All ${n} returned SHA-256 hashes are identical. (A browser-side reference hash could not be computed.)`;
    case "partial":
      return "Every hash returned matches, but at least one successful architecture did not return a SHA-256, so it could not be checked.";
    case "mismatch":
      return report.localMatches === false && report.localSha256
        ? "At least one returned SHA-256 differs from the hash of your file. The stored content may not be identical to the original."
        : "The SHA-256 hashes returned by the architectures are not all identical.";
    case "unavailable":
      return n === 0
        ? "No successful architecture returned a SHA-256 hash, so integrity cannot be verified."
        : "Only one SHA-256 hash is available and there is no reference to compare it with.";
  }
}

const ENTRY: Record<IntegrityEntryStatus, { tone: "success" | "danger" | "warning" | "neutral"; label: string; icon: typeof CircleCheck }> = {
  match: { tone: "success", label: "Match", icon: CircleCheck },
  mismatch: { tone: "danger", label: "Mismatch", icon: CircleX },
  missing: { tone: "warning", label: "Hash missing", icon: CircleMinus },
  "not-compared": { tone: "neutral", label: "Upload failed", icon: CircleMinus },
};

export default function IntegrityPanel({ report }: { report: IntegrityReport }) {
  const o = OVERALL[report.overall];
  const OverallIcon = o.icon;

  return (
    <Card padding="lg">
      <CardHeader
        title="SHA-256 comparison"
        description="Hashes returned by each successful architecture, compared with each other and with your original file."
        icon={
          <IconTile className={o.tile}>
            <OverallIcon size={19} aria-hidden />
          </IconTile>
        }
      />

      <div role="status" className={cn("mb-5 rounded-lg border p-3.5 text-sm", o.box)}>
        <p className="font-semibold">{o.title}</p>
        <p className="mt-1 leading-5">{overallMessage(report)}</p>
      </div>

      <ul className="divide-y divide-line rounded-lg border border-line">
        <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <span className="inline-flex items-center gap-2 text-sm font-medium text-ink-soft">
            <Monitor size={15} className="text-muted" aria-hidden />
            Original file (browser)
          </span>
          <span className="flex min-w-0 items-center gap-2">
            {report.localSha256 ? (
              <CopyableId value={report.localSha256} label="local SHA-256 hash" head={10} tail={8} />
            ) : (
              <NA>Not available in this browser context</NA>
            )}
            <Badge tone="info">Reference</Badge>
          </span>
        </li>

        {report.entries.map((entry) => {
          const e = ENTRY[entry.status];
          const Icon = e.icon;
          return (
            <li key={entry.arch} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
              <ArchBadge arch={ARCH_META[entry.arch].key} />
              <span className="flex min-w-0 items-center gap-2">
                {entry.sha256 ? (
                  <CopyableId
                    value={entry.sha256}
                    label={`${ARCH_META[entry.arch].title} SHA-256 hash`}
                    head={10}
                    tail={8}
                  />
                ) : (
                  <NA>—</NA>
                )}
                <Badge tone={e.tone} icon={<Icon size={12} aria-hidden />}>
                  {e.label}
                </Badge>
              </span>
            </li>
          );
        })}
      </ul>

      {report.referenceSource === "backend" && (
        <p className="mt-3 text-xs leading-5 text-muted">
          No browser hash was available, so the most common backend hash was used as the reference.
        </p>
      )}
    </Card>
  );
}
