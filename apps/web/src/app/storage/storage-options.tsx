
import {
  Blocks,
  HardDrive,
  Network,
  ArrowRight,
} from "lucide-react";

const storageOptions = [
  {
    id: "onchain",
    title: "On-chain Storage",
    description:
      "Store file content directly inside an Ethereum smart contract.",
    details: ["Solidity Smart Contract", "Permanent blockchain record"],
    icon: Blocks,
    color: "blue",
  },
  {
    id: "ipfs",
    title: "IPFS Storage",
    description:
      "Store files on IPFS and retrieve them using their Content Identifier.",
    details: ["Distributed file storage", "Content Addressing (CID)"],
    icon: HardDrive,
    color: "cyan",
  },
  {
    id: "hybrid",
    title: "Hybrid Storage",
    description:
      "Combine IPFS file storage with blockchain-based CID registration.",
    details: ["IPFS + Blockchain", "Verifiable CID registration"],
    icon: Network,
    color: "purple",
  },
];

const colors = {
  blue: {
    icon: "bg-blue-500/10 text-blue-400",
    border: "hover:border-blue-500/40",
    button: "text-blue-400",
  },
  cyan: {
    icon: "bg-cyan-500/10 text-cyan-400",
    border: "hover:border-cyan-500/40",
    button: "text-cyan-400",
  },
  purple: {
    icon: "bg-purple-500/10 text-purple-400",
    border: "hover:border-purple-500/40",
    button: "text-purple-400",
  },
};

export default function StorageOptions() {
  return (
    <section>
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-white">
          Choose Storage Architecture
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Select an architecture to upload and retrieve your files.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {storageOptions.map((option) => {
          const Icon = option.icon;
          const style = colors[option.color as keyof typeof colors];

          return (
            <div
              key={option.id}
              className={`rounded-xl border border-white/10 bg-[#111a2e] p-6 transition ${style.border}`}
            >
              <div className="flex items-center justify-between">
                <div className={`rounded-lg p-3 ${style.icon}`}>
                  <Icon size={24} />
                </div>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                  Available
                </span>
              </div>

              <h3 className="mt-5 text-lg font-semibold text-white">
                {option.title}
              </h3>

              <p className="mt-2 min-h-12 text-sm leading-6 text-slate-400">
                {option.description}
              </p>

              <div className="mt-5 space-y-2">
                {option.details.map((detail) => (
                  <p key={detail} className="text-xs text-slate-500">
                    • {detail}
                  </p>
                ))}
              </div>

              <div className={`mt-6 flex items-center gap-2 text-sm font-medium ${style.button}`}>
                Select architecture
                <ArrowRight size={16} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
