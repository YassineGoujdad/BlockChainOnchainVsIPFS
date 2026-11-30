import { cn } from "@/lib/utils";
import { ARCH_COLORS, type ArchitectureKey } from "@/lib/design-tokens";

interface ArchBadgeProps {
  arch: ArchitectureKey;
  size?: "sm" | "md";
  className?: string;
  label?: string;
}

/** Colour-coded architecture pill — the single source of architecture colour in text. */
export default function ArchBadge({ arch, size = "md", className, label }: ArchBadgeProps) {
  const c = ARCH_COLORS[arch];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border font-semibold",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs",
        c.text,
        c.bg,
        c.border,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", c.solid)} aria-hidden />
      {label ?? c.label}
    </span>
  );
}

/** Small coloured square used in legends and table headers. */
export function ArchSwatch({ arch, className }: { arch: ArchitectureKey; className?: string }) {
  return (
    <span
      className={cn("inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]", ARCH_COLORS[arch].solid, className)}
      aria-hidden
    />
  );
}
