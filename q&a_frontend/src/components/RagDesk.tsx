"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  Paperclip,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import {
  SAMPLE_FILE_CONTENT,
  SAMPLE_FILE_NAME,
  SAMPLE_QUESTIONS,
  parseIngestResponse,
  parseQueryResponse,
  type LlmMode,
} from "@/lib/rag";
import { AnswerEntry, type ConversationEntry } from "@/components/AnswerEntry";
import { DocumentBar, type IndexedBatch } from "@/components/DocumentBar";
import { LlmSettingsPanel } from "@/components/LlmSettingsPanel";

type HealthState = "checking" | "online" | "offline";

const ACCEPT_EXTENSIONS = ".txt,.md,.pdf,.csv,.json,.doc,.docx";

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function RagDesk() {
  const [health, setHealth] = useState<HealthState>("checking");
  const [llmMode, setLlmMode] = useState<LlmMode>("demo");
  const [personalModel, setPersonalModel] = useState<string | null>(null);
  const [personalEmbedModel, setPersonalEmbedModel] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [batches, setBatches] = useState<IndexedBatch[]>([]);
  const [entries, setEntries] = useState<ConversationEntry[]>([]);
  const [question, setQuestion] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isQuerying, setIsQuerying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomAnchorRef = useRef<HTMLDivElement>(null);

  const checkHealth = useCallback(async () => {
    setHealth("checking");
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (res.ok) {
        setHealth("online");
      } else {
        setHealth("offline");
      }
    } catch {
      setHealth("offline");
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  useEffect(() => {
    if (entries.length > 0) {
      bottomAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [entries]);

  const resizeTextarea = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  const uploadFiles = async (files: File[]) => {
    if (files.length === 0 || isUploading) return;
    setNotice(null);
    setIsUploading(true);

    try {
      const formData = new FormData();
      for (const file of files) {
        formData.append("files", file, file.name);
      }

      const res = await fetch("/api/ingest", {
        method: "POST",
        body: formData,
      });

      const payload = (await res.json().catch(() => null)) as
        | Record<string, unknown>
        | null;

      if (!res.ok) {
        const message =
          payload && typeof payload.error === "string"
            ? payload.error
            : payload && typeof payload.detail === "string"
              ? payload.detail
              : `Could not index files (HTTP ${res.status}).`;
        setNotice(message);
        if (res.status >= 502) {
          setHealth("offline");
        }
        return;
      }

      const parsed = parseIngestResponse(
        payload,
        files.map((file) => file.name)
      );

      setBatches((prev) => [
        ...prev,
        {
          id: createId(),
          files: parsed.files,
          summary: parsed.summary,
        },
      ]);
      setHealth("online");
    } catch {
      setNotice("Could not reach the backend server. Make sure it is running on port 8000.");
      setHealth("offline");
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selected.length > 0) {
      void uploadFiles(selected);
    }
  };

  const handleLoadSample = () => {
    const sampleFile = new File([SAMPLE_FILE_CONTENT], SAMPLE_FILE_NAME, {
      type: "text/plain",
    });
    void uploadFiles([sampleFile]);
  };

  const askQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isQuerying) return;

    setNotice(null);
    setQuestion("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    const entryId = createId();
    setEntries((prev) => [
      ...prev,
      { id: entryId, question: trimmed, isLoading: true },
    ]);
    setIsQuerying(true);

    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });

      const payload = (await res.json().catch(() => null)) as
        | Record<string, unknown>
        | null;

      if (!res.ok) {
        const message =
          payload && typeof payload.error === "string"
            ? payload.error
            : payload && typeof payload.detail === "string"
              ? payload.detail
              : `Request failed (HTTP ${res.status}).`;

        setEntries((prev) =>
          prev.map((item) =>
            item.id === entryId
              ? { ...item, isLoading: false, error: message }
              : item
          )
        );
        if (res.status >= 502) {
          setHealth("offline");
        }
        return;
      }

      const parsed = parseQueryResponse(payload);
      setEntries((prev) =>
        prev.map((item) =>
          item.id === entryId
            ? {
                ...item,
                isLoading: false,
                answer: parsed.answer,
                sources: parsed.sources,
              }
            : item
        )
      );
      setHealth("online");
    } catch {
      setEntries((prev) =>
        prev.map((item) =>
          item.id === entryId
            ? {
                ...item,
                isLoading: false,
                error:
                  "Unable to connect to the API server. Confirm it is running and try again.",
              }
            : item
        )
      );
      setHealth("offline");
    } finally {
      setIsQuerying(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void askQuestion(question);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void askQuestion(question);
    }
  };

  const statusMeta =
    health === "online"
      ? { dot: "bg-accent", label: "Connected", text: "text-accent" }
      : health === "offline"
        ? { dot: "bg-rust", label: "Offline", text: "text-rust" }
        : { dot: "bg-amber animate-gentle-pulse", label: "Checking", text: "text-ink-secondary" };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[680px] flex-col px-4 sm:px-6">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={ACCEPT_EXTENSIONS}
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
      />

      {/* Header */}
      <header className="flex flex-col gap-3 border-b border-rule pb-5 pt-8 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:pt-12">
        <div className="min-w-0">
          <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.015em] text-ink sm:text-[32px]">
            Document Q&amp;A
          </h1>
          <p className="mt-1 text-[14px] text-ink-secondary">
            Ask questions grounded in your uploaded files.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:mt-1.5">
          <button
            type="button"
            onClick={() => setIsSettingsOpen((prev) => !prev)}
            aria-expanded={isSettingsOpen}
            title="Configure demo mode or personal OpenRouter API key"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
              isSettingsOpen
                ? "border-accent bg-accent-soft text-accent"
                : "border-rule bg-surface text-ink-secondary hover:border-rule-strong hover:text-ink"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{llmMode === "personal" ? "Own key" : "Demo"}</span>
          </button>

          <button
            type="button"
            onClick={() => void checkHealth()}
            title="Click to check backend status"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-rule bg-surface px-3 py-1.5 text-[12px] font-medium transition-colors hover:border-rule-strong"
          >
            <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} />
            <span className={statusMeta.text}>{statusMeta.label}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 flex-col pt-5">
        {isSettingsOpen && (
          <LlmSettingsPanel
            activeMode={llmMode}
            activeModel={personalModel}
            activeEmbedModel={personalEmbedModel}
            isOffline={health === "offline"}
            onModeApplied={(mode, modelLabel, embedModelLabel) => {
              setLlmMode(mode);
              setPersonalModel(mode === "personal" ? (modelLabel ?? null) : null);
              setPersonalEmbedModel(
                mode === "personal" ? (embedModelLabel ?? null) : null
              );
            }}
            onBackendOffline={() => setHealth("offline")}
            onBackendOnline={() => setHealth("online")}
            onClose={() => setIsSettingsOpen(false)}
          />
        )}

        <DocumentBar
          batches={batches}
          isUploading={isUploading}
          isOffline={health === "offline"}
          onSelectFiles={(files) => void uploadFiles(files)}
          onTriggerFilePicker={() => fileInputRef.current?.click()}
          onLoadSample={handleLoadSample}
        />

        {notice && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-lg border border-rust/20 bg-rust-soft px-3.5 py-2.5 text-[13px] text-rust"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="leading-relaxed">{notice}</p>
          </div>
        )}

        {health === "offline" && !notice && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rule bg-surface px-3.5 py-2.5 text-[13px] text-ink-secondary">
            <p>
              Backend not detected on{" "}
              <span className="font-mono text-[12px] text-ink">localhost:8000</span>. Start
              the API server, then retry.
            </p>
            <button
              type="button"
              onClick={() => void checkHealth()}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Conversation or Empty State */}
        {entries.length === 0 ? (
          <section className="flex flex-1 flex-col justify-center py-10 sm:py-12">
            <p className="font-serif text-[19px] leading-snug text-ink">
              {batches.length > 0
                ? "Your files are ready. What would you like to know?"
                : "Upload a document above—or load the sample—to test retrieval."}
            </p>

            <div className="mt-5 divide-y divide-rule border-y border-rule">
              {SAMPLE_QUESTIONS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  disabled={isQuerying}
                  onClick={() => void askQuestion(sample)}
                  className="group flex w-full items-center justify-between gap-4 py-3 text-left text-[14px] text-ink-secondary transition-colors hover:text-ink disabled:opacity-50"
                >
                  <span>{sample}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-tertiary transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section aria-label="Conversation" className="mt-4 flex-1 pb-4">
            {entries.map((entry) => (
              <AnswerEntry key={entry.id} entry={entry} />
            ))}
            <div ref={bottomAnchorRef} />
          </section>
        )}
      </main>

      {/* Composer */}
      <footer
        className="sticky bottom-0 z-10 mt-auto pt-3"
        style={{
          background:
            "linear-gradient(to top, #f6f3ec 78%, rgba(246, 243, 236, 0))",
          paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
        }}
      >
        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2 rounded-xl border border-rule bg-surface p-2 transition-colors focus-within:border-accent"
        >
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading || health === "offline"}
            aria-label="Attach documents"
            title="Upload documents"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Paperclip className="h-4 w-4" />
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={question}
            onChange={(e) => {
              setQuestion(e.target.value);
              resizeTextarea(e.target);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question about your documents..."
            disabled={isQuerying}
            className="max-h-[160px] min-h-[40px] flex-1 resize-none bg-transparent py-2 text-[15px] leading-relaxed text-ink placeholder:text-ink-tertiary focus:outline-none disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={!question.trim() || isQuerying}
            aria-label="Send question"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-[#fcfbf7] transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-tertiary"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-ink-tertiary">
          <span className="hidden sm:inline">
            Enter to ask &middot; Shift + Enter for new line
          </span>
          <span className="sm:hidden">RAG demo interface</span>

          {entries.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setEntries([]);
                setNotice(null);
              }}
              className="text-ink-secondary transition-colors hover:text-ink"
            >
              Clear conversation
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
