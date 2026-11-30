
"use client";

import { useEffect, useState } from "react";
import {
  HardDrive,
  Activity,
  Blocks,
  FileCode2,
} from "lucide-react";

import {
  getIpfsStatus,
  getBlockchainStatus,
  getContractAddresses,
  type BlockchainStatus,
  type ContractAddresses,
  type IpfsStatus
} from "@/lib/api";
import { Card, CardHeader, Field, IconTile } from "@/components/ui/card";
import StatusDot from "@/components/ui/status-dot";
import LoadingSpinner from "@/components/ui/loading-spinner";
import ErrorAlert from "@/components/ui/error-alert";
import ArchBadge from "@/components/ui/arch-badge";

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
    <Card padding="lg">
      <CardHeader
        title="Infrastructure Status"
        description="Live information from the NestJS API"
        icon={
          <IconTile className="bg-primary-soft text-primary">
            <Activity size={19} aria-hidden />
          </IconTile>
        }
      />

      {loading && <LoadingSpinner label="Connecting to infrastructure..." />}

      {error && <ErrorAlert message={error} />}

      {status && contracts && (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Blockchain */}
          <div className="rounded-lg border border-line bg-surface-muted/60 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <IconTile size="md" className="bg-onchain-soft text-onchain">
                  <Blocks size={19} aria-hidden />
                </IconTile>
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Hardhat Blockchain
                  </p>
                  <p className="tabular text-xs text-muted">
                    Chain ID: {status.chainId}
                  </p>
                </div>
              </div>

              <StatusDot
                connected={status.connected}
                label={status.connected ? "Connected" : "Disconnected"}
              />
            </div>

            <div className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
              <Field label="Wallet Balance" value={status.balance} />
              <Field label="Wallet Address" value={status.wallet} mono />
            </div>
          </div>

          {/* IPFS */}
          <div className="rounded-lg border border-line bg-surface-muted/60 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <IconTile size="md" className="bg-ipfs-soft text-ipfs">
                  <HardDrive size={19} aria-hidden />
                </IconTile>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">IPFS Storage</p>
                  <p className="truncate text-xs text-muted">
                    {ipfsStatus?.agentVersion ?? "Unknown"}
                  </p>
                </div>
              </div>

              <StatusDot
                connected={Boolean(ipfsStatus?.connected)}
                label={ipfsStatus?.connected ? "Connected" : "Disconnected"}
              />
            </div>

            <div className="mt-4 border-t border-line pt-4">
              <Field label="Node ID" value={ipfsStatus?.nodeId ?? "Unavailable"} mono />
            </div>
          </div>

          {/* Contracts */}
          <div className="rounded-lg border border-line p-4 lg:col-span-2">
            <div className="mb-3 flex items-center gap-2">
              <FileCode2 size={16} className="text-muted" aria-hidden />
              <p className="text-sm font-semibold text-ink">
                Deployed Smart Contracts
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="min-w-0 rounded-md border border-line bg-surface-muted/60 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted">OnChainStorage</p>
                  <ArchBadge arch="ONCHAIN" size="sm" />
                </div>
                <p className="mt-1.5 break-all font-mono text-xs text-onchain-strong">
                  {contracts.onChainStorage}
                </p>
              </div>

              <div className="min-w-0 rounded-md border border-line bg-surface-muted/60 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted">IPFSStorage</p>
                  <ArchBadge arch="HYBRID" size="sm" />
                </div>
                <p className="mt-1.5 break-all font-mono text-xs text-hybrid-strong">
                  {contracts.ipfsStorage}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
