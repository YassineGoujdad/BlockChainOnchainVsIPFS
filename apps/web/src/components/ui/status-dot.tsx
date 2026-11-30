import { cn } from "@/lib/utils";

interface StatusDotProps {
  connected: boolean;
  label?: string;
  className?: string;
}

export default function StatusDot({ connected, label, className }: StatusDotProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium",
        connected
          ? "border-success-line bg-success-soft text-[#047857]"
          : "border-danger-line bg-danger-soft text-[#b91c1c]",
        className,
      )}
    >
      <span className="relative flex h-1.5 w-1.5">
        {connected && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-40" />
        )}
        <span
          className={cn(
            "relative inline-flex h-1.5 w-1.5 rounded-full",
            connected ? "bg-success" : "bg-danger",
          )}
        />
      </span>
      {label ?? (connected ? "Online" : "Offline")}
    </span>
  );
}
