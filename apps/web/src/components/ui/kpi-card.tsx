import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface KpiCardProps {
  title: string;
  value: React.ReactNode;
  unit?: string;
  description?: React.ReactNode;
  icon?: LucideIcon;
  /** Tailwind classes for the icon tile, e.g. "bg-primary-soft text-primary" */
  iconClassName?: string;
  /** Optional coloured accent bar on the left edge, e.g. "bg-onchain" */
  accentClassName?: string;
  loading?: boolean;
  className?: string;
}

export default function KpiCard({
  title,
  value,
  unit,
  description,
  icon: Icon,
  iconClassName = "bg-primary-soft text-primary",
  accentClassName,
  loading,
  className,
}: KpiCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-line bg-surface p-5 shadow-card",
        className,
      )}
    >
      {accentClassName && (
        <span className={cn("absolute inset-y-0 left-0 w-1", accentClassName)} aria-hidden />
      )}
      <div className="flex items-start justify-between gap-3">
        <p className="pt-0.5 text-sm font-medium text-muted">{title}</p>
        {Icon && (
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
              iconClassName,
            )}
          >
            <Icon size={18} strokeWidth={2} aria-hidden />
          </div>
        )}
      </div>

      <div className="mt-2">
        {loading ? (
          <div className="h-9 w-24 animate-pulse rounded-md bg-line/70" aria-label="Loading" />
        ) : (
          <p className="tabular text-[28px] font-semibold leading-9 tracking-tight text-ink">
            {value}
            {unit && <span className="ml-1 text-base font-medium text-muted">{unit}</span>}
          </p>
        )}
        {description && <p className="mt-1.5 text-xs leading-5 text-muted">{description}</p>}
      </div>
    </div>
  );
}
