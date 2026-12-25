from pydantic import BaseModel

class IngestResponse(BaseModel):
    files_processed: int
    chunks_added: int
    collection_size: int

class QueryRequest(BaseModel):
    question: str
    top_k: int | None = None

class Source(BaseModel):
    file: str
    page: int | None = None
    chunk_id: int
    score: float

class QueryResponse(BaseModel):
    answer: str
    sources: list[Source]