import { NextResponse } from "next/server";
import { getRagApiBase } from "@/lib/server-config";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const base = getRagApiBase();
  try {
    const incoming = await request.formData();
    const files = incoming.getAll("files");

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one file to upload." },
        { status: 400 }
      );
    }

    const outgoing = new FormData();
    for (const file of files) {
      if (file instanceof File) {
        outgoing.append("files", file, file.name);
      }
    }

    const res = await fetch(`${base}/ingest`, {
      method: "POST",
      body: outgoing,
      signal: AbortSignal.timeout(60000),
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
      err instanceof Error ? err.message : "Upload failed. Check if the backend is running.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
