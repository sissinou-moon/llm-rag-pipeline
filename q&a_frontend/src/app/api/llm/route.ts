import { NextResponse } from "next/server";
import { getRagApiBase } from "@/lib/server-config";
import { OPENROUTER_KEY_PREFIX } from "@/lib/rag";

export const dynamic = "force-dynamic";

type IncomingBody = {
  mode?: unknown;
  api_key?: unknown;
  model?: unknown;
  embed_model?: unknown;
};

export async function POST(request: Request) {
  const base = getRagApiBase();
  try {
    const body = (await request.json()) as IncomingBody;
    const mode = body.mode;

    let outgoing: Record<string, string>;

    if (mode === "demo") {
      outgoing = { mode: "demo" };
    } else if (mode === "personal") {
      const apiKey = typeof body.api_key === "string" ? body.api_key.trim() : "";
      const model = typeof body.model === "string" ? body.model.trim() : "";
      const embedModel =
        typeof body.embed_model === "string" ? body.embed_model.trim() : "";

      if (!apiKey) {
        return NextResponse.json(
          { error: "Please enter your OpenRouter API key." },
          { status: 400 }
        );
      }

      if (!apiKey.startsWith(OPENROUTER_KEY_PREFIX)) {
        return NextResponse.json(
          {
            error:
              "Only OpenRouter API keys are supported (keys must start with sk-or-).",
          },
          { status: 400 }
        );
      }

      if (!model) {
        return NextResponse.json(
          { error: "Please enter a text generation model name." },
          { status: 400 }
        );
      }

      if (!embedModel) {
        return NextResponse.json(
          { error: "Please enter an embedding model name." },
          { status: 400 }
        );
      }

      outgoing = {
        mode: "personal",
        api_key: apiKey,
        model,
        embed_model: embedModel,
      };
    } else {
      return NextResponse.json(
        { error: 'Invalid mode. Expected "demo" or "personal".' },
        { status: 400 }
      );
    }

    const res = await fetch(`${base}/llm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(outgoing),
      signal: AbortSignal.timeout(15000),
    });

    const text = await res.text();
    let payload: unknown = text;
    try {
      payload = text ? JSON.parse(text) : {};
    } catch {
      payload = { message: text };
    }

    return NextResponse.json(payload, { status: res.status });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Could not update model settings. Check if the backend is running.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
