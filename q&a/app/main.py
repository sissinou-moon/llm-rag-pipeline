import os
from fastapi import FastAPI

from app.api import ingest, query, setup
from app.config import settings
from app.core.vectorstore import collection_count

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="RAG API",
    description="Local RAG: OpenRouter + ChromaDB + FastAPI",
    version="1.0.0",
)

# ensure folders exist
os.makedirs(settings.upload_dir, exist_ok=True)
os.makedirs(settings.chroma_path, exist_ok=True)

# cors
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://172.18.0.3:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ingest.router, tags=["ingest"])
app.include_router(query.router, tags=["query"])
app.include_router(setup.router, tags=["setup"])

@app.get("/health")
async def health():
    return {"status": "ok", "collection_size": collection_count()}