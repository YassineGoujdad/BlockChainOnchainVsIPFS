import { Bell, Search, Code2 } from "lucide-react";

export default function Header() {
  return (
    <header className="flex h-20 items-center justify-between border-b border-white/10 bg-[#0b1120] px-8">
      <div>
        <h2 className="text-xl font-semibold text-white">Dashboard Overview</h2>
        <p className="mt-1 text-sm text-slate-400">
          Monitor your decentralized storage experiments
        </p>
      </div>

      <div className="flex items-center gap-5">
        <div className="hidden items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 md:flex">
          <Search size={16} className="text-slate-500" />
          <span className="text-sm text-slate-500">Search...</span>
          <kbd className="ml-6 rounded border border-white/10 px-1.5 py-0.5 text-xs text-slate-500">
            Ctrl K
          </kbd>
        </div>

        <button className="relative rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white">
          <Bell size={20} />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-blue-500" />
        </button>

        <a
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
          aria-label="GitHub"
        >
          <Code2 size={20} />
        </a>

        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
          D
        </div>
      </div>
    </header>
  );
}
