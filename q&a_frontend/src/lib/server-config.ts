export function getRagApiBase(): string {
  const configured = process.env.RAG_API_URL?.trim();
  if (!configured) {
    return "http://localhost:8000";
  }
  return configured.replace(/\/+$/, "");
}
