import hashlib
import chromadb
from app.config import settings

_client = None

def _get_client():
    global _client
    if _client is None:
        _client = chromadb.PersistentClient(path=settings.chroma_path)
    return _client

def get_collection():
    return _get_client().get_or_create_collection(
        name="rag_docs",
        metadata={"hnsw:space": "cosine"}, # sus line
    )

def file_hash(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()[:16]

def add_chunks(chunks: list[dict], embeddings: list[list[float]], prefix: str) -> int:
    collection = get_collection()
    ids = [f"{prefix}_{c['metadata']['chunk_index']}" for c in chunks]
    collection.upsert(
        ids=ids,
        embeddings=embeddings,
        documents=[c["text"] for c in chunks],
        metadatas=[c["metadata"] for c in chunks],
    )
    return len(chunks)

def collection_count() -> int:
    return get_collection().count()