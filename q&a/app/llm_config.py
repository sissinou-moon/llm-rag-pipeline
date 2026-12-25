from pydantic import BaseModel
from enum import Enum

class APIMode(str, Enum):
    DEMO = "demo"
    PERSONAL = "personal"

class LLMConfig(BaseModel):
    mode: APIMode = APIMode.DEMO
    api_key: str | None = None
    model: str | None = None
    embed_model: str | None = None
    