"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Info,
  Loader2,
  X,
} from "lucide-react";
import { OPENROUTER_KEY_PREFIX, type LlmMode } from "@/lib/rag";

type LlmSettingsPanelProps = {
  activeMode: LlmMode;
  activeModel: string | null;
  activeEmbedModel: string | null;
  isOffline: boolean;
  onModeApplied: (
    mode: LlmMode,
    modelLabel?: string | null,
    embedModelLabel?: string | null
  ) => void;
  onBackendOffline: () => void;
  onBackendOnline: () => void;
  onClose: () => void;
};

export function LlmSettingsPanel({
  activeMode,
  activeModel,
  activeEmbedModel,
  isOffline,
  onModeApplied,
  onBackendOffline,
  onBackendOnline,
  onClose,
}: LlmSettingsPanelProps) {
  const [selectedMode, setSelectedMode] = useState<LlmMode>(activeMode);
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(activeModel ?? "");
  const [embedModel, setEmbedModel] = useState(activeEmbedModel ?? "");
  const [showKey, setShowKey] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSwitchTab = (mode: LlmMode) => {
    setSelectedMode(mode);
    setError(null);
    setSuccess(null);
  };

  const applyDemoMode = async () => {
    setError(null);
    setSuccess(null);
    setIsSaving(true);

    try {
      const res = await fetch("/api/llm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "demo" }),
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
              : `Could not switch to demo mode (HTTP ${res.status}).`;
        setError(message);
        if (res.status >= 502) onBackendOffline();
        return;
      }

      onBackendOnline();
      onModeApplied("demo", null, null);
      setApiKey("");
      setSuccess("Switched to demo mode.");
    } catch {
      setError("Could not reach the backend server. Make sure it is running.");
      onBackendOffline();
    } finally {
      setIsSaving(false);
    }
  };

  const handlePersonalSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedKey = apiKey.trim();
    const trimmedModel = model.trim();
    const trimmedEmbed = embedModel.trim();

    if (!trimmedKey) {
      setError("Please enter your OpenRouter API key.");
      return;
    }

    if (!trimmedKey.startsWith(OPENROUTER_KEY_PREFIX)) {
      setError(
        "Only OpenRouter API keys are accepted here (they begin with sk-or-)."
      );
      return;
    }

    if (!trimmedModel) {
      setError("Please enter a text generation model name.");
      return;
    }

    if (!trimmedEmbed) {
      setError("Please enter an embedding model name.");
      return;
    }

    setIsSaving(true);

    try {
      const res = await fetch("/api/llm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "personal",
          api_key: trimmedKey,
          model: trimmedModel,
          embed_model: trimmedEmbed,
        }),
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
              : `Could not save settings (HTTP ${res.status}).`;
        setError(message);
        if (res.status >= 502) onBackendOffline();
        return;
      }

      onBackendOnline();
      onModeApplied("personal", trimmedModel, trimmedEmbed);
      setApiKey("");
      setShowKey(false);
      setSuccess(`Personal OpenRouter key applied (${trimmedModel}).`);
    } catch {
      setError("Could not reach the backend server. Make sure it is running.");
      onBackendOffline();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section
      aria-label="Model settings"
      className="mb-4 rounded-xl border border-rule bg-surface p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-[19px] font-medium leading-tight text-ink">
            Model settings
          </h2>
          <p className="mt-0.5 text-[12px] text-ink-secondary">
            Stay on the shared demo setup or test with your own OpenRouter key.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close model settings"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-tertiary transition-colors hover:bg-surface-muted hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Mode Switch */}
      <div
        role="tablist"
        aria-label="API key mode"
        className="mt-4 inline-grid w-full grid-cols-2 rounded-lg bg-surface-muted p-1 sm:w-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedMode === "demo"}
          onClick={() => handleSwitchTab("demo")}
          className={`min-h-[34px] rounded-md px-3.5 text-[12px] font-medium transition-colors ${
            selectedMode === "demo"
              ? "bg-surface text-ink shadow-[0_1px_2px_rgba(30,29,26,0.06)]"
              : "text-ink-secondary hover:text-ink"
          }`}
        >
          Demo mode
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={selectedMode === "personal"}
          onClick={() => handleSwitchTab("personal")}
          className={`min-h-[34px] rounded-md px-3.5 text-[12px] font-medium transition-colors ${
            selectedMode === "personal"
              ? "bg-surface text-ink shadow-[0_1px_2px_rgba(30,29,26,0.06)]"
              : "text-ink-secondary hover:text-ink"
          }`}
        >
          Personal API key
        </button>
      </div>

      {selectedMode === "demo" ? (
        <div className="mt-4 flex flex-col gap-3 border-t border-rule pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] leading-relaxed text-ink-secondary">
            Uses the built-in demo configuration with no API key required.
          </p>
          <button
            type="button"
            onClick={() => void applyDemoMode()}
            disabled={isSaving || isOffline}
            className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-accent px-3.5 text-[12px] font-medium text-[#fcfbf7] transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Applying...
              </>
            ) : activeMode === "demo" ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Use demo mode
              </>
            ) : (
              "Switch to demo mode"
            )}
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => void handlePersonalSubmit(e)}
          className="mt-4 space-y-3.5 border-t border-rule pt-4"
        >
          {/* OpenRouter-only notice */}
          <div
            role="note"
            className="flex items-start gap-2.5 rounded-lg border border-amber-border bg-amber-soft px-3.5 py-2.5 text-[12.5px] leading-relaxed text-amber-ink"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
            <p>
              <strong className="font-semibold">OpenRouter API key only.</strong>{" "}
              This project is built on OpenRouter—keys from other providers will
              not work. OpenRouter keys start with{" "}
              <span className="font-mono text-[11.5px]">sk-or-</span>.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="openrouter-api-key"
                className="block text-[12px] font-medium text-ink"
              >
                OpenRouter API key
              </label>
              <div className="relative mt-1">
                <input
                  id="openrouter-api-key"
                  type={showKey ? "text" : "password"}
                  autoComplete="off"
                  spellCheck={false}
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="sk-or-v1-..."
                  className="h-10 w-full rounded-lg border border-rule bg-paper/55 px-3 pr-10 font-mono text-[12.5px] text-ink placeholder:text-ink-tertiary focus:border-accent focus:bg-surface focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? "Hide API key" : "Show API key"}
                  className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-ink-tertiary transition-colors hover:text-ink"
                >
                  {showKey ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="generation-model"
                  className="block text-[12px] font-medium text-ink"
                >
                  Text generation model
                </label>
                <input
                  id="generation-model"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={model}
                  onChange={(e) => {
                    setModel(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="e.g. openai/gpt-4o-mini"
                  className="mt-1 h-10 w-full rounded-lg border border-rule bg-paper/55 px-3 font-mono text-[12.5px] text-ink placeholder:text-ink-tertiary focus:border-accent focus:bg-surface focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="embedding-model"
                  className="block text-[12px] font-medium text-ink"
                >
                  Embedding model
                </label>
                <input
                  id="embedding-model"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={embedModel}
                  onChange={(e) => {
                    setEmbedModel(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="e.g. openai/text-embedding-3-small"
                  className="mt-1 h-10 w-full rounded-lg border border-rule bg-paper/55 px-3 font-mono text-[12.5px] text-ink placeholder:text-ink-tertiary focus:border-accent focus:bg-surface focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-ink-tertiary">
              Sent directly to <span className="font-mono">/llm</span>; never saved in browser storage.
            </p>
            <button
              type="submit"
              disabled={isSaving || isOffline}
              className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-accent px-4 text-[12.5px] font-medium text-[#fcfbf7] transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Applying...
                </>
              ) : (
                "Save & apply"
              )}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-rust/20 bg-rust-soft px-3 py-2 text-[12.5px] text-rust"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="leading-relaxed">{error}</p>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mt-3 flex items-center gap-2 rounded-lg border border-accent/20 bg-accent-soft px-3 py-2 text-[12.5px] text-accent"
        >
          <Check className="h-4 w-4 shrink-0" />
          <p>{success}</p>
        </div>
      )}
    </section>
  );
}
