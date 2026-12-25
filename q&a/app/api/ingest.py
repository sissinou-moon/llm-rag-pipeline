import os
from typing import List
from fastapi import APIRouter, UploadFile, File, HTTPException

from app.config import settings
from app.core.loader import load_file
from app.core.splitter import split_documents
from app.core.embedder import embed_texts
from app.core.vectorstore import add_chunks, file_hash, collection_count
from app.schemas.rag import IngestResponse

router = APIRouter()

@router.post("/ingest", response_model=IngestResponse)
async def ingest(files: List[UploadFile] = File(...)):
    os.makedirs(settings.upload_dir, exist_ok=True)
    total_chunks = 0
    files_processed = 0

    for file in files:
        content = await file.read()
        if not content:
            continue

        safe_name = os.path.basename(file.filename)
        with open(os.path.join(settings.upload_dir, safe_name), "wb") as f:
            f.write(content)

        try:
            docs = load_file(content, safe_name)
            chunks = split_documents(docs)
            if not chunks:
                continue

            embeddings = embed_texts([c["text"] for c in chunks])
            prefix = file_hash(content)
            total_chunks += add_chunks(chunks, embeddings, prefix)
            files_processed += 1
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"{safe_name}: {e}")

    return IngestResponse(
        files_processed=files_processed,
        chunks_added=total_chunks,
        collection_size=collection_count(),
    )