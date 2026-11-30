"use client";

import {
  LayoutDashboard,
  Database,
  GitCompareArrows,
  ChartNoAxesCombined,
  Settings,
  Blocks,
  HardDrive,
  Network,
  Layers3,
  X,
} from "lucide-react";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export const navigation = [
  { name: "Overview", icon: LayoutDashboard, href: "/" },
  { name: "Storage", icon: Database, href: "/storage" },
  { name: "Triple Benchmark", icon: Layers3, href: "/triple-benchmark" },
  { name: "Comparison", icon: GitCompareArrows, href: "/comparison" },
  { name: "Benchmarks", icon: ChartNoAxesCombined, href: "/benchmarks" },
];

const infrastructure = [
  { name: "Blockchain", icon: Blocks, tile: "bg-onchain-soft text-onchain" },
  { name: "IPFS Node", icon: HardDrive, tile: "bg-ipfs-soft text-ipfs" },
  { name: "Benchmark Engine", icon: Network, tile: "bg-hybrid-soft text-hybrid" },
];

interface SidebarProps {
  open?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ open = false, onClose }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-line bg-surface",
        "transition-transform duration-200 ease-out lg:translate-x-0",
        open ? "translate-x-0 shadow-pop" : "-translate-x-full",
      )}
      aria-label="Main navigation"
    >
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-line px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white shadow-sm">
          <Blocks size={19} aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold tracking-tight text-ink">
            DAppStorageLab
          </p>
          <p className="truncate text-xs text-muted">Storage Benchmark Platform</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1.5 text-muted hover:bg-surface-muted hover:text-ink lg:hidden"
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-6">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-subtle">
          Workspace
        </p>

        <nav className="space-y-0.5">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary-soft text-primary"
                    : "text-ink-soft hover:bg-surface-muted hover:text-ink",
                )}
              >
                {active && (
                  <span
                    className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-primary"
                    aria-hidden
                  />
                )}
                <Icon
                  size={18}
                  className={cn(active ? "text-primary" : "text-subtle group-hover:text-muted")}
                  aria-hidden
                />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <p className="mb-2 mt-8 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-subtle">
          Infrastructure
        </p>

        <div className="space-y-1 rounded-xl border border-line bg-surface-muted p-2">
          {infrastructure.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.name}
                className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm text-ink-soft"
              >
                <span
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-md",
                    item.tile,
                  )}
                >
                  <Icon size={15} aria-hidden />
                </span>
                <span>{item.name}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="shrink-0 border-t border-line p-3">
        <Link
          href="#settings"
          className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink"
        >
          <Settings size={18} className="text-subtle" aria-hidden />
          Settings
        </Link>
        <p className="px-3 pt-2 text-xs text-subtle">Version 1.0.0</p>
      </div>
    </aside>
  );
}
