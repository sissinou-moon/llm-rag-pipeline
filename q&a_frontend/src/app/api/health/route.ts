import { NextResponse } from "next/server";
import { getRagApiBase } from "@/lib/server-config";

export const dynamic = "force-dynamic";

export async function GET() {
  const base = getRagApiBase();
  try {
    const res = await fetch(`${base}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    const text = await res.text();
    let payload: unknown = text;
    try {
      payload = text ? JSON.parse(text) : {};
    } catch {
      payload = { status: text || (res.ok ? "ok" : "error") };
    }

    return NextResponse.json(payload, { status: res.status });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not reach backend service.";
    return NextResponse.json(
      { status: "offline", error: message },
      { status: 503 }
    );
  }
}
