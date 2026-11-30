import { cn } from "@/lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: "none" | "sm" | "md" | "lg";
  interactive?: boolean;
}

const paddings = {
  none: "",
  sm: "p-4",
  md: "p-5",
  lg: "p-5 sm:p-6",
};

/** Base white surface used by every panel in the app. */
export function Card({
  padding = "md",
  interactive,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-line bg-surface shadow-card",
        interactive &&
          "transition-[box-shadow,border-color] duration-200 hover:border-line-strong hover:shadow-card-hover",
        paddings[padding],
        className,
      )}
      {...props}
    />
  );
}

interface CardHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function CardHeader({
  title,
  description,
  icon,
  action,
  className,
}: CardHeaderProps) {
  return (
    <div className={cn("mb-5 flex flex-wrap items-start justify-between gap-3", className)}>
      <div className="flex min-w-0 items-start gap-3">
        {icon && <div className="shrink-0">{icon}</div>}
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold leading-6 text-ink">{title}</h3>
          {description && (
            <p className="mt-0.5 text-sm leading-5 text-muted">{description}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Rounded square holding an icon, tinted by the caller. */
export function IconTile({
  children,
  className,
  size = "md",
}: {
  children: React.ReactNode;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg",
        size === "sm" && "h-8 w-8",
        size === "md" && "h-10 w-10",
        size === "lg" && "h-11 w-11",
        className,
      )}
    >
      {children}
    </div>
  );
}

interface DataRowProps {
  label: React.ReactNode;
  value: React.ReactNode;
  mono?: boolean;
  className?: string;
  valueClassName?: string;
}

/** Label / value pair with a hairline divider, for detail lists. */
export function DataRow({ label, value, mono, className, valueClassName }: DataRowProps) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-4 border-b border-line py-2.5 last:border-b-0",
        className,
      )}
    >
      <span className="shrink-0 text-sm text-muted">{label}</span>
      <span
        className={cn(
          "tabular min-w-0 break-all text-right text-sm font-medium text-ink",
          mono && "font-mono text-xs",
          valueClassName,
        )}
      >
        {value}
      </span>
    </div>
  );
}

interface FieldProps {
  label: React.ReactNode;
  value: React.ReactNode;
  mono?: boolean;
  className?: string;
  valueClassName?: string;
}

/** Stacked label above value, for result grids. */
export function Field({ label, value, mono, className, valueClassName }: FieldProps) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="text-xs font-medium text-muted">{label}</p>
      <p
        className={cn(
          "tabular mt-1 break-all text-sm font-medium text-ink",
          mono && "font-mono text-xs font-normal leading-5 text-ink-soft",
          valueClassName,
        )}
      >
        {value}
      </p>
    </div>
  );
}
