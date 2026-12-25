import requests
from app.config import settings
from app.core.embedder import embed_texts
from app.core.vectorstore import get_collection
from app.llm_config import APIMode, LLMConfig

SYSTEM_PROMPT = """
You are a helpful assistant.
Answer using ONLY the provided context. Cite sources inline like [1], [2].
If context is insufficient, say so and do not hallucinate.
"""

def query_rag(question: str, top_k: int | None = None) -> dict:
    top_k = top_k or settings.top_k
    collection = get_collection()
    config = LLMConfig()

    q_emb = embed_texts([question])[0]
    results = collection.query(
        query_embeddings=[q_emb],
        n_results=top_k,
        include=["documents", "metadatas", "distances"],
    )

    docs = results["documents"][0] if results["documents"] else []
    metas = results["metadatas"][0] if results["metadatas"] else []
    dists = results["distances"][0] if results["distances"] else []

    if not docs:
        return {
            "answer": "No documents are indexed yet. Upload files first via /ingest.",
            "sources": [],
            "contexts": [],
        }

    # Build numbered context + sources list
    context_parts, sources = [], []
    for i, (doc, meta, dist) in enumerate(zip(docs, metas, dists)):
        context_parts.append(
            f"[{i+1}] (source: {meta.get('source')}, page: {meta.get('page')})\n{doc}"
        )
        sources.append({
            "file": meta.get("source", "unknown"),
            "page": meta.get("page"),
            "chunk_id": meta.get("chunk_index", i),
            "score": round(1.0 - float(dist), 4),
        })

    context = "\n\n".join(context_parts)

    resp = requests.post(
        f"{settings.openrouter_base_url}/chat/completions",
        headers={
            "Authorization": f"Bearer {settings.openrouter_api_key if config.mode == APIMode.DEMO else config.api_key}",
            "Content-Type": "application/json",
        },
        json={
            "model": settings.chat_model if config.mode == APIMode.DEMO else config.model,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": f"Context:\n{context}\n\nQuestion: {question}"},
            ],
            "temperature": 0.1,
        },
        timeout=60,
    )
    resp.raise_for_status()
    answer = resp.json()["choices"][0]["message"]["content"]

    return {"answer": answer, "sources": sources, "contexts": docs}