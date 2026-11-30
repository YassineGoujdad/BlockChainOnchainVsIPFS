import { cn } from "@/lib/utils";

export type Tone = "neutral" | "primary" | "success" | "danger" | "warning" | "info";

const tones: Record<Tone, string> = {
  neutral: "border-line bg-surface-muted text-ink-soft",
  primary: "border-onchain-line bg-primary-soft text-primary-hover",
  success: "border-success-line bg-success-soft text-[#047857]",
  danger: "border-danger-line bg-danger-soft text-[#b91c1c]",
  warning: "border-warning-line bg-warning-soft text-[#b45309]",
  info: "border-info-line bg-info-soft text-[#0369a1]",
};

export default function Badge({
  tone = "neutral",
  icon,
  children,
  className,
}: {
  tone?: Tone;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
