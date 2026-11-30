"use client";

import { Bell, Search, Code2, Menu, ChevronRight } from "lucide-react";
import { usePathname } from "next/navigation";
import { navigation } from "./sidebar";

interface HeaderProps {
  onMenuClick?: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const pathname = usePathname();
  const current =
    navigation.find((item) =>
      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href),
    )?.name ?? "Overview";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-surface/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="-ml-1.5 rounded-md p-1.5 text-muted hover:bg-surface-muted hover:text-ink lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
          <span className="hidden text-muted sm:inline">Workspace</span>
          <ChevronRight size={14} className="hidden text-subtle sm:inline" aria-hidden />
          <span className="truncate font-semibold text-ink">{current}</span>
        </nav>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <div className="hidden h-9 items-center gap-2 rounded-lg border border-line bg-surface-muted px-3 md:flex">
          <Search size={15} className="text-subtle" aria-hidden />
          <span className="text-sm text-subtle">Search…</span>
          <kbd className="ml-8 rounded border border-line bg-surface px-1.5 py-px font-sans text-[11px] font-medium text-muted">
            Ctrl K
          </kbd>
        </div>

        <button
          type="button"
          className="relative rounded-lg p-2 text-muted transition-colors hover:bg-surface-muted hover:text-ink"
          aria-label="Notifications"
        >
          <Bell size={18} />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary ring-2 ring-surface" />
        </button>

        <a
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-muted hover:text-ink"
          aria-label="GitHub"
        >
          <Code2 size={18} />
        </a>

        <div className="ml-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary ring-1 ring-onchain-line">
          D
        </div>
      </div>
    </header>
  );
}
