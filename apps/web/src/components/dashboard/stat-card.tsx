
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  iconColor: string;
}

export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconColor,
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#111a2e] p-5 transition hover:border-white/20">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-400">{title}</p>
        <div className={`rounded-lg p-2 ${iconColor}`}>
          <Icon size={20} />
        </div>
      </div>

      <div className="mt-5">
        <h3 className="text-3xl font-bold tracking-tight text-white">
          {value}
        </h3>
        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
          <ArrowUpRight size={14} />
          <span>{description}</span>
        </div>
      </div>
    </div>
  );
}
