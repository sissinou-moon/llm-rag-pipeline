import requests, tempfile, os

BASE = "http://localhost:8000"

def test_health():
    print("HEALTH:", requests.get(f"{BASE}/health").json())

def test_ingest():
    sample = (
        "The Eiffel Tower is in Paris, France. It was built in 1889.\n\n"
        "The Colosseum is in Rome, Italy. It was completed in 80 AD.\n\n"
        "The Great Wall of China is one of the longest structures in the world."
    )
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as f:
        f.write(sample)
        path = f.name
    try:
        with open(path, "rb") as fh:
            r = requests.post(
                f"{BASE}/ingest",
                files={"files": ("monuments.txt", fh, "text/plain")},
            )
        print("INGEST:", r.json())
    finally:
        os.unlink(path)

def test_query():
    r = requests.post(
        f"{BASE}/query",
        json={"question": "Where is the Eiffel Tower and when was it built?"},
    )
    print("QUERY:", r.json())

if __name__ == "__main__":
    test_health()
    test_ingest()
    test_query()