"use client";

import { useId, useRef, useState } from "react";
import { FileText, FolderOpen, Upload, X } from "lucide-react";
import { cn, formatBytes } from "@/lib/utils";
import { buttonClass } from "@/components/ui/button";

interface FileDropzoneProps {
  file: File | null;
  disabled?: boolean;
  onSelect: (file: File) => void;
  onClear: () => void;
}

export default function FileDropzone({ file, disabled, onSelect, onClear }: FileDropzoneProps) {
  const inputId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);

  function pick(files: FileList | null | undefined) {
    const next = files?.[0];
    if (next) onSelect(next);
  }

  function resetDrag() {
    dragDepth.current = 0;
    setDragging(false);
  }

  return (
    <div>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-label="Select a file to benchmark"
        aria-describedby={hintId}
        disabled={disabled}
        onChange={(event) => {
          pick(event.target.files);
          // Allow re-selecting the same file after removing it.
          event.target.value = "";
        }}
      />

      <div
        onDragEnter={(event) => {
          event.preventDefault();
          if (disabled) return;
          dragDepth.current += 1;
          setDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = disabled ? "none" : "copy";
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          resetDrag();
          if (!disabled) pick(event.dataTransfer.files);
        }}
        className={cn(
          "rounded-lg border-2 border-dashed p-6 text-center transition-colors sm:p-8",
          dragging
            ? "border-primary bg-primary-soft"
            : "border-line-strong bg-surface-muted/60 hover:border-subtle",
          disabled && "opacity-60",
        )}
      >
        <div
          className={cn(
            "mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-surface shadow-card ring-1 ring-line",
            dragging ? "text-primary" : "text-muted",
          )}
        >
          <Upload size={20} aria-hidden />
        </div>

        <p className="text-sm font-medium text-ink">
          {dragging ? "Drop the file to select it" : "Drag and drop a file here"}
        </p>
        <p id={hintId} className="mt-1 text-xs text-muted">
          Any file type · Maximum 10 MB (backend limit)
        </p>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          aria-controls={inputId}
          aria-describedby={hintId}
          className={buttonClass("secondary", "md", "mt-4")}
        >
          <FolderOpen size={16} aria-hidden />
          {file ? "Choose another file" : "Browse files"}
        </button>
      </div>

      {file && (
        <div className="mt-3 flex items-center gap-3 rounded-lg border border-line bg-surface px-3.5 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
            <FileText size={18} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink" title={file.name}>
              {file.name}
            </p>
            <p className="tabular mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted">
              <span>{formatBytes(file.size)}</span>
              <span aria-hidden>·</span>
              <span>{file.size.toLocaleString()} bytes</span>
              <span aria-hidden>·</span>
              <span className="truncate">{file.type || "Unknown type"}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClear}
            disabled={disabled}
            className="shrink-0 rounded-md p-1.5 text-muted transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={`Remove ${file.name}`}
          >
            <X size={16} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
