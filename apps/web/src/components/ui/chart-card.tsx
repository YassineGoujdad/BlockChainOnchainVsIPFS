import { cn } from "@/lib/utils";
import { Card, CardHeader } from "./card";

interface ChartCardProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
  /** Height of the plot area, e.g. "h-[360px]" */
  heightClassName?: string;
  footer?: React.ReactNode;
}

export default function ChartCard({
  title,
  description,
  children,
  className,
  action,
  heightClassName = "h-[340px]",
  footer,
}: ChartCardProps) {
  return (
    <Card padding="lg" className={cn("min-w-0", className)}>
      <CardHeader title={title} description={description} action={action} />
      <div className={cn("w-full min-w-0", heightClassName)}>{children}</div>
      {footer && (
        <div className="mt-4 border-t border-line pt-3 text-xs leading-5 text-muted">{footer}</div>
      )}
    </Card>
  );
}
