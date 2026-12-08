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

        <a
          href="https://github.com/YassineGoujdad/BlockChainOnchainVsIPFS"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-muted hover:text-ink"
          aria-label="GitHub"
        >
          <Code2 size={18} />
        </a>
      </div>
    </header>
  );
}
