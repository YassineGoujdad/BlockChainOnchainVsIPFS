import { cn } from "@/lib/utils";

/** Scrollable, bordered table shell. */
export function TableShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-line bg-surface shadow-card",
        className,
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">{children}</table>
      </div>
    </div>
  );
}

interface CellProps {
  children?: React.ReactNode;
  align?: "left" | "right";
  className?: string;
}

export function Th({ children, align = "left", className }: CellProps) {
  return (
    <th
      scope="col"
      className={cn(
        "whitespace-nowrap border-b border-line bg-surface-muted px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted",
        align === "right" && "text-right",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, align = "left", className }: CellProps) {
  return (
    <td
      className={cn(
        "whitespace-nowrap border-b border-line px-4 py-3 text-ink-soft",
        align === "right" && "tabular text-right",
        className,
      )}
    >
      {children}
    </td>
  );
}

export const trClass = "transition-colors hover:bg-surface-muted [&:last-child>td]:border-b-0";

/** Renders missing values in a muted tone so they don't compete with real numbers. */
export function NA({ children = "N/A" }: { children?: React.ReactNode }) {
  return <span className="text-subtle">{children}</span>;
}
