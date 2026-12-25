export const OPENROUTER_KEY_PREFIX = "sk-or-";

export type LlmMode = "demo" | "personal";

export type LlmSettingsPayload =
  | { mode: "demo" }
  | {
      mode: "personal";
      api_key: string;
      model: string;
      embed_model: string;
    };

export const SAMPLE_FILE_NAME = "monuments.txt";

export const SAMPLE_FILE_CONTENT =
  "The Eiffel Tower is in Paris, France. It was built in 1889.\n\n" +
  "The Colosseum is in Rome, Italy. It was completed in 80 AD.\n\n" +
  "The Great Wall of China is one of the longest structures in the world.";

export const SAMPLE_QUESTIONS = [
  "Where is the Eiffel Tower and when was it built?",
  "When was the Colosseum completed?",
  "What is said about the Great Wall of China?",
];

export type SourceItem = {
  label: string;
  excerpt: string;
  score?: number;
};

export type IngestResult = {
  summary: string;
  chunks?: number;
  files: string[];
  raw: unknown;
};

export type QueryResult = {
  answer: string;
  sources: SourceItem[];
  raw: unknown;
};

export function parseIngestResponse(
  data: unknown,
  uploadedFileNames: string[]
): IngestResult {
  if (typeof data === "string") {
    return { summary: data, files: uploadedFileNames, raw: data };
  }

  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    const chunkCandidate =
      obj.chunks_added ??
      obj.num_chunks ??
      obj.chunk_count ??
      obj.chunks_indexed ??
      obj.indexed_chunks ??
      (typeof obj.chunks === "number" ? obj.chunks : undefined) ??
      (Array.isArray(obj.chunks) ? obj.chunks.length : undefined) ??
      (typeof obj.count === "number" ? obj.count : undefined) ??
      (typeof obj.indexed === "number" ? obj.indexed : undefined);

    const chunks =
      typeof chunkCandidate === "number" && Number.isFinite(chunkCandidate)
        ? chunkCandidate
        : undefined;

    const files = Array.isArray(obj.files)
      ? obj.files.map((item) =>
          typeof item === "string"
            ? item
            : item && typeof item === "object"
              ? String(
                  (item as Record<string, unknown>).filename ??
                    (item as Record<string, unknown>).name ??
                    uploadedFileNames[0] ??
                    "file"
                )
              : String(item)
        )
      : uploadedFileNames;

    if (typeof obj.message === "string" && obj.message.trim()) {
      return {
        summary: obj.message.trim(),
        chunks,
        files,
        raw: data,
      };
    }

    if (chunks !== undefined) {
      return {
        summary: `Indexed ${chunks} ${chunks === 1 ? "chunk" : "chunks"}`,
        chunks,
        files,
        raw: data,
      };
    }

    return {
      summary: "Ready for questions",
      files,
      raw: data,
    };
  }

  return {
    summary: "Ready for questions",
    files: uploadedFileNames,
    raw: data,
  };
}

function normalizeSource(item: unknown, index: number): SourceItem | null {
  if (typeof item === "string") {
    const trimmed = item.trim();
    if (!trimmed) return null;
    return { label: `Excerpt ${index + 1}`, excerpt: trimmed };
  }

  if (item && typeof item === "object") {
    const obj = item as Record<string, unknown>;
    const meta =
      obj.metadata && typeof obj.metadata === "object"
        ? (obj.metadata as Record<string, unknown>)
        : {};

    const rawLabel =
      obj.source ??
      obj.filename ??
      obj.file ??
      obj.name ??
      obj.title ??
      meta.source ??
      meta.filename ??
      meta.file;

    const page = obj.page ?? meta.page;
    const baseLabel =
      typeof rawLabel === "string" && rawLabel.trim()
        ? rawLabel.trim()
        : `Excerpt ${index + 1}`;
    const label =
      page !== undefined && page !== null ? `${baseLabel}, p. ${page}` : baseLabel;

    const rawExcerpt =
      obj.content ?? obj.text ?? obj.chunk ?? obj.page_content ?? obj.excerpt ?? obj.snippet;
    const excerpt = typeof rawExcerpt === "string" ? rawExcerpt.trim() : "";

    const rawScore = obj.score ?? obj.similarity ?? meta.score;
    const score =
      typeof rawScore === "number" && Number.isFinite(rawScore) ? rawScore : undefined;

    if (!excerpt && typeof rawLabel !== "string") {
      return null;
    }

    return {
      label,
      excerpt: excerpt || JSON.stringify(obj),
      score,
    };
  }

  return null;
}

export function parseQueryResponse(data: unknown): QueryResult {
  if (typeof data === "string") {
    return { answer: data, sources: [], raw: data };
  }

  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    const rawAnswer =
      obj.answer ?? obj.response ?? obj.result ?? obj.output ?? obj.text ?? obj.message;

    const answer =
      typeof rawAnswer === "string" && rawAnswer.trim()
        ? rawAnswer.trim()
        : JSON.stringify(data, null, 2);

    const rawSources =
      obj.sources ??
      obj.citations ??
      obj.context ??
      obj.documents ??
      obj.chunks ??
      obj.matches ??
      obj.retrieved;

    const sources: SourceItem[] = Array.isArray(rawSources)
      ? rawSources
          .map((item, idx) => normalizeSource(item, idx))
          .filter((item): item is SourceItem => item !== null)
      : typeof rawSources === "string" && rawSources.trim()
        ? [{ label: "Context", excerpt: rawSources.trim() }]
        : [];

    return { answer, sources, raw: data };
  }

  return {
    answer: String(data ?? "No answer returned."),
    sources: [],
    raw: data,
  };
}
