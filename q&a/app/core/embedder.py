import requests
from app.config import settings
from app.llm_config import APIMode, LLMConfig

def embed_texts(texts: list[str], batch_size: int = 100) -> list[list[float]]:
    out: list[list[float]] = []

    config = LLMConfig()

    for i in range(0, len(texts), batch_size):
        batch = texts[i : i + batch_size]
        resp = requests.post(
            f"{settings.openrouter_base_url}/embeddings",
            headers={
                "Authorization": f"Bearer {settings.openrouter_api_key if config.mode == APIMode.DEMO else config.api_key}",
                "Content-Type": "application/json",
            },
            json={"model": settings.embedding_model if config.mode == APIMode.DEMO else config.embed_model, "input": batch},
            timeout=60,
        )
        resp.raise_for_status()
        data = sorted(resp.json()["data"], key=lambda x: x["index"])
        out.extend([d["embedding"] for d in data])
    return out