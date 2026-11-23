
"use client";

import { useEffect, useState } from "react";
import {
  HardDrive,
  Activity,
  Blocks,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import {
  getIpfsStatus,
  getBlockchainStatus,
  getContractAddresses,
  type BlockchainStatus,
  type ContractAddresses,
  type IpfsStatus
} from "@/lib/api";

export default function SystemStatus() {
  const [status, setStatus] = useState<BlockchainStatus | null>(null);
  const [contracts, setContracts] = useState<ContractAddresses | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ipfsStatus, setIpfsStatus] = useState<IpfsStatus | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        setLoading(true);
        setError(null);

        const [blockchain, addresses, ipfs] = await Promise.all([
          getBlockchainStatus(),
          getContractAddresses(),
          getIpfsStatus()
        ]);

        if (!cancelled) {
          setStatus(blockchain);
          setContracts(addresses);
          setIpfsStatus(ipfs)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to connect to API",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="rounded-xl border border-white/10 bg-[#111a2e] p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Infrastructure Status
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Live information from the NestJS API
          </p>
        </div>
        <Activity className="text-blue-400" size={22} />
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <LoaderCircle size={18} className="animate-spin" />
          Connecting to infrastructure...
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-500/10 p-4 text-sm text-red-400">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {status && contracts && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Blocks className="text-blue-400" size={20} />
              <div>
                <p className="text-sm font-medium text-white">
                  Hardhat Blockchain
                </p>
                <p className="text-xs text-slate-500">
                  Chain ID: {status.chainId}
                </p>
              </div>
            </div>

            <span className="flex items-center gap-1.5 text-xs text-emerald-400">
              <CheckCircle2 size={15} />
              {status.connected ? "Connected" : "Disconnected"}
            </span>
          </div>

          <div className="grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500">Wallet Balance</p>
              <p className="mt-1 font-semibold text-white">
                {status.balance}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Wallet Address</p>
              <p className="mt-1 break-all font-mono text-xs text-slate-300">
                {status.wallet}
              </p>
            </div>
          </div>

          <div className="border-t border-white/10 pt-5">
            <p className="mb-3 text-sm font-medium text-white">
              Deployed Smart Contracts
            </p>

            <div className="space-y-3">
              <div>
                <p className="text-xs text-slate-500">OnChainStorage</p>
                <p className="mt-1 break-all font-mono text-xs text-blue-400">
                  {contracts.onChainStorage}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">IPFSStorage</p>
                <p className="mt-1 break-all font-mono text-xs text-purple-400">
                  {contracts.ipfsStorage}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-lg border border-white/5 bg-[#0b1324] p-4">
            <div className="rounded-lg bg-cyan-500/10 p-3">
              <HardDrive className="text-cyan-400" size={22} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-medium text-white">IPFS Storage</p>
              <p className="text-sm text-slate-400">
                {ipfsStatus?.agentVersion ?? "Unknown"}
              </p>
              <p className="mt-1 break-all text-xs text-slate-500">
                Node ID: {ipfsStatus?.nodeId ?? "Unavailable"}
              </p>
            </div>

            <span
              className={`text-sm font-medium ${ipfsStatus?.connected ? "text-emerald-400" : "text-red-400"
                }`}
            >
              {ipfsStatus?.connected ? "Connected" : "Disconnected"}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
