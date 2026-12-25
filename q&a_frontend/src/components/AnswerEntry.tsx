"use client";

import { useState } from "react";
import { AlertCircle, Check, ChevronDown, Copy } from "lucide-react";
import type { SourceItem } from "@/lib/rag";

export type ConversationEntry = {
  id: string;
  question: string;
  answer?: string;
  sources?: SourceItem[];
  error?: string;
  isLoading?: boolean;
};

type AnswerEntryProps = {
  entry: ConversationEntry;
};

export function AnswerEntry({ entry }: AnswerEntryProps) {
  const [showSources, setShowSources] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!entry.answer) return;
    try {
      await navigator.clipboard.writeText(entry.answer);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  };

  const sources = entry.sources ?? [];

  return (
    <article className="border-b border-rule py-6 first:pt-2 last:border-b-0">
      <div className="grid grid-cols-[1.5rem_1fr] items-baseline gap-x-3 gap-y-3">
        <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-ink-tertiary">
          Q
        </span>
        <p className="text-[15px] font-medium leading-relaxed text-ink">
          {entry.question}
        </p>

        <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-accent">
          A
        </span>

        <div className="min-w-0">
          {entry.isLoading ? (
            <p className="animate-gentle-pulse font-serif text-[16px] italic text-ink-secondary">
              Searching your documents&hellip;
            </p>
          ) : entry.error ? (
            <div className="flex items-start gap-2 rounded-lg border border-rust/20 bg-rust-soft px-3 py-2.5 text-[13px] text-rust">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="leading-relaxed">{entry.error}</p>
            </div>
          ) : (
            <>
              <div className="whitespace-pre-wrap font-serif text-[17px] leading-[1.68] text-ink">
                {entry.answer}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                {sources.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowSources((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-secondary transition-colors hover:text-ink"
                  >
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-150 ${
                        showSources ? "rotate-180" : ""
                      }`}
                    />
                    {showSources ? "Hide" : "View"} {sources.length}{" "}
                    {sources.length === 1 ? "source" : "sources"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 text-[12px] text-ink-tertiary transition-colors hover:text-ink"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-accent" />
                      <span className="text-accent">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              {showSources && sources.length > 0 && (
                <div className="mt-3 space-y-2.5 border-l-2 border-rule pl-3.5">
                  {sources.map((src, idx) => (
                    <div key={`${entry.id}-src-${idx}`} className="text-[13px]">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-mono text-[11px] font-medium text-accent">
                          {src.label}
                        </span>
                        {src.score !== undefined && (
                          <span className="font-mono text-[10px] text-ink-tertiary">
                            score {src.score.toFixed(2)}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-4 leading-relaxed text-ink-secondary">
                        {src.excerpt}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}
