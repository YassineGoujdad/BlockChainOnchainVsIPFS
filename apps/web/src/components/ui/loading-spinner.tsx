import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoadingSpinnerProps {
  label?: string;
  className?: string;
}

export default function LoadingSpinner({ label = "Loading…", className }: LoadingSpinnerProps) {
  return (
    <div role="status" className={cn("flex items-center gap-2.5 text-sm text-muted", className)}>
      <LoaderCircle size={16} className="animate-spin text-primary" aria-hidden />
      <span>{label}</span>
    </div>
  );
}
