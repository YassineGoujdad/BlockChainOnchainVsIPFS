import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

type AlertTone = "danger" | "success" | "info" | "warning";

const tones: Record<AlertTone, { box: string; icon: typeof AlertCircle }> = {
  danger: { box: "border-danger-line bg-danger-soft text-[#991b1b]", icon: AlertCircle },
  success: { box: "border-success-line bg-success-soft text-[#065f46]", icon: CheckCircle2 },
  info: { box: "border-info-line bg-info-soft text-[#075985]", icon: Info },
  warning: { box: "border-warning-line bg-warning-soft text-[#92400e]", icon: TriangleAlert },
};

interface AlertProps {
  tone?: AlertTone;
  title?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function Alert({ tone = "info", title, children, className }: AlertProps) {
  const t = tones[tone];
  const Icon = t.icon;
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex items-start gap-3 rounded-lg border p-3.5 text-sm", t.box, className)}
    >
      <Icon size={18} className="mt-px shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn("break-words", Boolean(title) && "mt-1")}>{children}</div>}
      </div>
    </div>
  );
}

export default function ErrorAlert({ message, className }: { message: string; className?: string }) {
  return (
    <Alert tone="danger" className={className}>
      {message}
    </Alert>
  );
}
