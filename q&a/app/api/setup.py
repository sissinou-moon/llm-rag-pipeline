from fastapi import APIRouter
from app.llm_config import APIMode, LLMConfig

router = APIRouter()

@router.post("/llm")
async def configure_llm(config: LLMConfig):

    if config.mode == APIMode.PERSONAL and not config.api_key:
        raise HTTPException(
            status_code=400,
            detail="API key required"
        )


    return {"message": "Configuration received"}