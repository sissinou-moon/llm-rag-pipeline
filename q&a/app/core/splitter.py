from langchain_text_splitters import RecursiveCharacterTextSplitter
from app.config import settings

def split_documents(docs: list[dict]) -> list[dict]:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.chunk_size,
        chunk_overlap=settings.chunk_overlap
    )

    chunks = []
    global_idx = 0
    for doc in docs:
        print("-----------------------------------------")
        print(doc)
        for text in splitter.split_text(doc["text"]):
            chunks.append({
                "text": text,
                "metadata": {
                    **doc["metadata"],
                    "chunk_index": global_idx,
                },
            })
            global_idx += 1
    return chunks