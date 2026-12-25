import io
from pypdf import PdfReader

def load_file(file_bytes: bytes, filename: str) -> list[dict]:
    ext = filename.lower().rsplit(".", 1)[-1]

    if ext == "pdf":
        reader = PdfReader(io.BytesIO(file_bytes))
        docs = []
        for i, page in enumerate(reader.pages):
            text = (page.extract_text() or "").strip()
            if text:
                docs.append({
                    "text": text,
                    "metadata": {"source": filename, "page": i + 1},
                })
        return docs

    if ext in ("txt", "md", "markdown"):
        text = file_bytes.decode("utf-8", errors="ignore")
        return [{"text": text, "metadata": {"source": filename, "page": None}}]

    raise ValueError(f"Unsupported file type: .{ext}")