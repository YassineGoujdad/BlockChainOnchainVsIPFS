
import {
  Blocks,
  HardDrive,
  Network,
  Check,
  CheckCircle2,
} from "lucide-react";

import { ARCH_COLORS } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import Badge from "@/components/ui/badge";
import SectionHeader from "@/components/ui/section-header";

const storageOptions = [
  {
    id: "onchain",
    title: "On-chain Storage",
    description:
      "Store file content directly inside an Ethereum smart contract.",
    details: ["Solidity Smart Contract", "Permanent blockchain record"],
    icon: Blocks,
    architecture: "ONCHAIN" as const,
  },
  {
    id: "ipfs",
    title: "IPFS Storage",
    description:
      "Store files on IPFS and retrieve them using their Content Identifier.",
    details: ["Distributed file storage", "Content Addressing (CID)"],
    icon: HardDrive,
    architecture: "IPFS" as const,
  },
  {
    id: "hybrid",
    title: "Hybrid Storage",
    description:
      "Combine IPFS file storage with blockchain-based CID registration.",
    details: ["IPFS + Blockchain", "Verifiable CID registration"],
    icon: Network,
    architecture: "HYBRID" as const,
  },
];

export default function StorageOptions() {
  return (
    <section>
      <SectionHeader
        title="Choose Storage Architecture"
        description="Select an architecture to upload and retrieve your files."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {storageOptions.map((option) => {
          const Icon = option.icon;
          const arch = ARCH_COLORS[option.architecture];

          return (
            <Card
              key={option.id}
              interactive
              className={cn("relative overflow-hidden", arch.hoverBorder)}
            >
              <span className={cn("absolute inset-x-0 top-0 h-1", arch.solid)} aria-hidden />

              <div className="flex items-center justify-between gap-3">
                <div className={cn("flex h-11 w-11 items-center justify-center rounded-lg", arch.bg, arch.text)}>
                  <Icon size={22} aria-hidden />
                </div>
                <Badge tone="success" icon={<CheckCircle2 size={12} aria-hidden />}>
                  Available
                </Badge>
              </div>

              <h3 className="mt-4 text-base font-semibold text-ink">
                {option.title}
              </h3>

              <p className="mt-1 min-h-10 text-sm leading-5 text-muted">
                {option.description}
              </p>

              <ul className="mt-4 space-y-1.5 border-t border-line pt-4">
                {option.details.map((detail) => (
                  <li key={detail} className="flex items-center gap-2 text-sm text-ink-soft">
                    <Check size={14} className={arch.text} aria-hidden />
                    {detail}
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
