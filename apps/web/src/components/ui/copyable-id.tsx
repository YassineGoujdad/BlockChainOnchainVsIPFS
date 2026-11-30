"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn, shortenId } from "@/lib/utils";

interface CopyableIdProps {
  value: string;
  /** Accessible name of the value, e.g. "transaction hash". */
  label: string;
  head?: number;
  tail?: number;
  className?: string;
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy path */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

/** Shortened monospace identifier with a copy-to-clipboard button. Full value is in the tooltip. */
export default function CopyableId({ value, label, head = 8, tail = 6, className }: CopyableIdProps) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function handleCopy() {
    const ok = await writeClipboard(value);
    setState(ok ? "copied" : "failed");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 1600);
  }

  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-md bg-surface-muted py-0.5 pl-2 pr-0.5 ring-1 ring-line",
        className,
      )}
    >
      <span className="truncate font-mono text-xs text-ink-soft" title={value}>
        {shortenId(value, head, tail)}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className="shrink-0 rounded p-1 text-subtle transition-colors hover:bg-surface hover:text-ink"
        aria-label={`Copy ${label}`}
        title={state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : `Copy ${label}`}
      >
        {state === "copied" ? (
          <Check size={13} className="text-success" aria-hidden />
        ) : (
          <Copy size={13} aria-hidden />
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {state === "copied" ? `${label} copied` : state === "failed" ? `Could not copy ${label}` : ""}
      </span>
    </span>
  );
}
