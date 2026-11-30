"use client";

import { useEffect, useRef, useState } from "react";
import { FlaskConical, Layers3, LoaderCircle, Play, RotateCcw } from "lucide-react";
import { runTripleBenchmark, type TripleBenchmarkResponse } from "@/lib/api";
import { cn, formatBytes } from "@/lib/utils";
import { Card, CardHeader, IconTile } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { Alert } from "@/components/ui/error-alert";
import SectionHeader from "@/components/ui/section-header";
import ArchBadge from "@/components/ui/arch-badge";
import FileDropzone from "./file-dropzone";
import ResultCards from "./result-cards";
import PerformanceSummary from "./performance-summary";
import IntegrityPanel from "./integrity-panel";
import {
  ARCH_META,
  ARCH_ORDER,
  MAX_FILE_BYTES,
  ONCHAIN_SOFT_LIMIT_BYTES,
  buildIntegrityReport,
  formatDuration,
  sha256OfFile,
  type IntegrityReport,
} from "./benchmark-model";

interface CompletedRun {
  data: TripleBenchmarkResponse;
  roundTripMs: number;
  integrity: IntegrityReport;
}

type RunState =
  | { status: "idle" }
  | { status: "running"; fileName: string; startedAt: number }
  | { status: "done"; run: CompletedRun }
  | { status: "error"; message: string };

export default function TripleBenchmark() {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [state, setState] = useState<RunState>({ status: "idle" });
  const [elapsedMs, setElapsedMs] = useState(0);

  // Ref guard: state updates are async, so a fast double click could otherwise start two requests.
  const inFlight = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const running = state.status === "running";

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (state.status !== "running") return;
    const { startedAt } = state;
    const id = setInterval(() => setElapsedMs(performance.now() - startedAt), 200);
    return () => clearInterval(id);
  }, [state]);

  function selectFile(next: File) {
    if (next.size === 0) {
      setFileError(`"${next.name}" is empty. Select a file with content.`);
      return;
    }
    if (next.size > MAX_FILE_BYTES) {
      setFileError(
        `"${next.name}" is ${formatBytes(next.size)}. The backend accepts files up to 10 MB.`,
      );
      return;
    }
    setFileError(null);
    setFile(next);
  }

  async function handleRun() {
    if (!file || inFlight.current) return;
    inFlight.current = true;

    const controller = new AbortController();
    abortRef.current = controller;
    const startedAt = performance.now();
    setElapsedMs(0);
    setState({ status: "running", fileName: file.name, startedAt });

    try {
      const [data, localSha256] = await Promise.all([
        runTripleBenchmark(file, controller.signal),
        sha256OfFile(file),
      ]);
      const roundTripMs = performance.now() - startedAt;
      setState({
        status: "done",
        run: { data, roundTripMs, integrity: buildIntegrityReport(data, localSha256) },
      });
    } catch (err) {
      if (controller.signal.aborted) return;
      setState({
        status: "error",
        message: err instanceof Error ? err.message : "The benchmark request failed.",
      });
    } finally {
      inFlight.current = false;
      if (abortRef.current === controller) abortRef.current = null;
    }
  }

  const run = state.status === "done" ? state.run : null;
  const successCount = run ? ARCH_ORDER.filter((a) => run.data.results[a].success).length : 0;

  return (
    <>
      {/* ── A. Upload ─────────────────────────────────────── */}
      <Card padding="lg">
        <CardHeader
          title="Upload a file"
          description="The same file is stored with all three architectures in a single request."
          icon={
            <IconTile className="bg-primary-soft text-primary">
              <Layers3 size={19} aria-hidden />
            </IconTile>
          }
          action={
            <div className="flex flex-wrap gap-1.5">
              {ARCH_ORDER.map((a) => (
                <ArchBadge key={a} arch={ARCH_META[a].key} size="sm" />
              ))}
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-3">
            <FileDropzone
              file={file}
              disabled={running}
              onSelect={selectFile}
              onClear={() => {
                setFile(null);
                setFileError(null);
              }}
            />
            {fileError && <Alert tone="danger">{fileError}</Alert>}
            {file && file.size > ONCHAIN_SOFT_LIMIT_BYTES && (
              <Alert tone="warning" title="On-chain upload may fail for this file">
                This file is larger than 10 KB, the on-chain limit used on the Storage page. It is
                still sent to all three architectures; IPFS and Hybrid results are reported
                independently.
              </Alert>
            )}
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-surface-muted p-4">
            <div>
              <p className="text-sm font-semibold text-ink">What happens</p>
              <ol className="mt-2 space-y-2 text-sm text-ink-soft">
                {ARCH_ORDER.map((a, i) => (
                  <li key={a} className="flex gap-2.5">
                    <span className="tabular flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface text-[11px] font-semibold text-muted ring-1 ring-line">
                      {i + 1}
                    </span>
                    <span className="leading-5">
                      <span className="font-medium text-ink">{ARCH_META[a].title}</span>
                      <span className="text-muted"> · {ARCH_META[a].description}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-xs leading-5 text-muted">
                The backend runs these one after another. A failure in one architecture does not
                stop the others.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRun}
              disabled={!file || running}
              aria-busy={running}
              className={buttonClass("primary", "lg", "w-full")}
            >
              {running ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" aria-hidden />
                  Benchmarking…
                </>
              ) : run ? (
                <>
                  <RotateCcw size={18} aria-hidden />
                  Run benchmark again
                </>
              ) : (
                <>
                  <Play size={18} aria-hidden />
                  Upload &amp; benchmark
                </>
              )}
            </button>
          </div>
        </div>
      </Card>

      {/* ── B/C. Execution + results ──────────────────────── */}
      <section aria-label="Architecture results">
        <SectionHeader
          title="Architecture results"
          description={
            run ? (
              <>
                Results for <span className="font-medium text-ink">{run.data.fileName}</span>
                {" · "}
                <span className={cn("font-medium", successCount === 3 ? "text-success" : successCount === 0 ? "text-danger" : "text-warning")}>
                  {successCount}/3 succeeded
                </span>
              </>
            ) : (
              "Each architecture is reported independently."
            )
          }
        />

        {state.status === "idle" && (
          <Card className="flex flex-col items-center justify-center py-12 text-center">
            <IconTile size="lg" className="bg-surface-muted text-muted ring-1 ring-line">
              <FlaskConical size={20} aria-hidden />
            </IconTile>
            <p className="mt-4 text-sm font-semibold text-ink">No benchmark run yet</p>
            <p className="mt-1 max-w-md text-sm text-muted">
              Select a file and start the benchmark to compare On-chain, IPFS and Hybrid storage
              side by side.
            </p>
          </Card>
        )}

        {state.status === "error" && (
          <Alert tone="danger" title="Benchmark request failed">
            {state.message}
            <span className="mt-1 block text-xs opacity-80">
              No architecture results were received for this attempt.
            </span>
          </Alert>
        )}

        {running && (
          <div className="space-y-4">
            <div
              role="status"
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-info-line bg-info-soft px-4 py-3 text-sm text-[#075985]"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <LoaderCircle size={16} className="shrink-0 animate-spin" aria-hidden />
                <span className="min-w-0">
                  Testing On-chain, IPFS and Hybrid storage for{" "}
                  <span className="font-semibold">{state.fileName}</span>…
                </span>
              </span>
              <span className="tabular text-xs font-medium" aria-hidden>
                Elapsed {formatDuration(elapsedMs)}
              </span>
            </div>
            <ResultCards running />
          </div>
        )}

        {run && <ResultCards running={false} results={run.data.results} />}
      </section>

      {/* ── D. Performance ────────────────────────────────── */}
      {run && (
        <section>
          <SectionHeader
            title="Performance comparison"
            description="Measured values from this run only. No estimated or simulated data."
          />
          <PerformanceSummary data={run.data} roundTripMs={run.roundTripMs} />
        </section>
      )}

      {/* ── E. Integrity ──────────────────────────────────── */}
      {run && (
        <section>
          <SectionHeader
            title="Integrity verification"
            description="Checks that every architecture stored exactly the same bytes."
          />
          <IntegrityPanel report={run.integrity} />
        </section>
      )}
    </>
  );
}
