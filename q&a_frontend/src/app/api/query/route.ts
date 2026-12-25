import { NextResponse } from "next/server";
import { getRagApiBase } from "@/lib/server-config";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const base = getRagApiBase();
  try {
    const body = (await request.json()) as { question?: unknown };
    const question =
      typeof body.question === "string" ? body.question.trim() : "";

    if (!question) {
      return NextResponse.json(
        { error: "Question cannot be empty." },
        { status: 400 }
      );
    }

    const res = await fetch(`${base}/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
      signal: AbortSignal.timeout(60000),
    });

    const text = await res.text();
    let payload: unknown = text;
    try {
      payload = text ? JSON.parse(text) : {};
    } catch {
      payload = { answer: text };
    }

    return NextResponse.json(payload, { status: res.status });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Query failed. Check if the backend is running.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
