"use client";

import { useState, type DragEvent } from "react";
import { Check, FileText, Loader2, Upload } from "lucide-react";

export type IndexedBatch = {
  id: string;
  files: string[];
  summary: string;
};

type DocumentBarProps = {
  batches: IndexedBatch[];
  isUploading: boolean;
  isOffline: boolean;
  onSelectFiles: (files: File[]) => void;
  onTriggerFilePicker: () => void;
  onLoadSample: () => void;
};

export function DocumentBar({
  batches,
  isUploading,
  isOffline,
  onSelectFiles,
  onTriggerFilePicker,
  onLoadSample,
}: DocumentBarProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const next = event.relatedTarget as Node | null;
    if (next && event.currentTarget.contains(next)) return;
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    const dropped = Array.from(event.dataTransfer.files);
    if (dropped.length > 0) {
      onSelectFiles(dropped);
    }
  };

  return (
    <section aria-label="Documents" className="space-y-2.5">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex flex-col gap-3 rounded-xl border border-dashed px-4 py-3 transition-colors sm:flex-row sm:items-center sm:justify-between ${
          isDragging
            ? "border-accent bg-accent-soft"
            : "border-rule-strong bg-surface/75 hover:border-ink-tertiary"
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-ink-secondary">
            {isUploading ? (
              <Loader2 className="h-4 w-4 animate-spin text-accent" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-ink">
              {isUploading
                ? "Indexing your files..."
                : isDragging
                  ? "Drop files to add them"
                  : "Add source documents"}
            </p>
            <p className="text-[12px] text-ink-secondary">
              Drop <span className="font-mono text-[11px]">.txt</span>,{" "}
              <span className="font-mono text-[11px]">.pdf</span>, or{" "}
              <span className="font-mono text-[11px]">.md</span> files here, or browse.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            disabled={isUploading || isOffline}
            className="min-h-[36px] rounded-lg border border-rule bg-surface px-3 text-[12px] font-medium text-ink-secondary transition-colors hover:border-rule-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            Try sample
          </button>
          <button
            type="button"
            onClick={onTriggerFilePicker}
            disabled={isUploading || isOffline}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-accent px-3 text-[12px] font-medium text-[#fcfbf7] transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload
          </button>
        </div>
      </div>

      {batches.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Indexed documents">
          {batches.map((batch) => (
            <li
              key={batch.id}
              className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-rule bg-surface px-2.5 py-1 text-[12px] text-ink-secondary"
            >
              <Check className="h-3.5 w-3.5 shrink-0 text-accent" />
              <span className="truncate font-mono text-[11px] text-ink">
                {batch.files.join(", ")}
              </span>
              <span className="text-ink-tertiary">·</span>
              <span className="shrink-0 text-[11px]">{batch.summary}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
