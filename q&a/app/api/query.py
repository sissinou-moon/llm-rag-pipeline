from fastapi import APIRouter

from app.core.rag_chain import query_rag
from app.schemas.rag import QueryRequest, QueryResponse, Source

router = APIRouter()

@router.post("/query", response_model=QueryResponse)
async def query(request: QueryRequest):
    result = query_rag(request.question, request.top_k)
    return QueryResponse(
        answer=result["answer"],
        sources=[Source(**s) for s in result["sources"]],
    )