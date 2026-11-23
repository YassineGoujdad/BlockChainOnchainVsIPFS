"use client";

import {
  LayoutDashboard,
  Database,
  GitCompareArrows,
  ChartNoAxesCombined,
  Settings,
  Blocks,
  HardDrive,
  Activity,
} from "lucide-react";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  { name: "Overview", icon: LayoutDashboard, href: "/" },
  { name: "Storage", icon: Database, href: "/storage" },
  { name: "Comparison", icon: GitCompareArrows, href: "/comparison" },
  { name: "Benchmarks", icon: ChartNoAxesCombined, href: "/benchmarks" },
];

export default function Sidebar() {
  
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-white/10 bg-[#0b1120] text-white">
      <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600">
          <Blocks size={22} />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight">DAppStorageLab</h1>
          <p className="text-xs text-slate-400">Storage Benchmark Platform</p>
        </div>
      </div>

      <div className="px-4 pt-8">
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Workspace
        </p>

        <nav className="space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active =item.href === "/"? pathname === "/": pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${active
                    ? "bg-blue-600/15 text-blue-400"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                  }`}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-8 px-4">
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Infrastructure
        </p>

        <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <Blocks size={17} className="text-blue-400" />
            <span>Blockchain</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <HardDrive size={17} className="text-purple-400" />
            <span>IPFS Node</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <Activity size={17} className="text-emerald-400" />
            <span>Benchmark Engine</span>
          </div>
        </div>
      </div>

      <div className="mt-auto border-t border-white/10 p-4">
        <Link
          href="#settings"
          className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-400 hover:bg-white/5 hover:text-white"
        >
          <Settings size={19} />
          Settings
        </Link>
        <p className="px-3 pt-2 text-xs text-slate-600">Version 1.0.0</p>
      </div>
    </aside>
  );
}
