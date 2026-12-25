from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    openrouter_api_key: str
    openrouter_base_url: str = "https://openrouter.ai/api/v1"
    embedding_model: str = "openai/text-embedding-3-small"
    chat_model: str = "openai/gpt-4o-mini"
    chroma_path: str = "./data/chroma_db"
    upload_dir: str = "./data/uploads"
    chunk_size: int = 512
    chunk_overlap: int = 50
    top_k: int = 5

settings = Settings()
    