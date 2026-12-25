# LLM RAG Pipeline (Retrieval-Augmented Generation)

## Demo

<!-- Add your demo video or screenshots here -->

## Overview

A Retrieval-Augmented Generation (RAG) pipeline that allows users to ask questions and receive answers based exclusively on their uploaded or provided documents.

The main goal is to provide accurate, document-grounded answers while minimizing hallucinations and preventing unrelated external knowledge from being mixed with the retrieved information.

Each answer includes its source file name and the specific sentence or text excerpt used to generate the response, making the results easier to verify.

## Features

- **Document-based Question Answering:** Ask questions and get answers based on specific documents.
- **Context-grounded Responses:** Answers are generated using retrieved document content rather than unrelated external knowledge.
- **Source Attribution:** Identify the source file and the exact text excerpt used to support an answer.
- **LLM Flexibility:** Choose your preferred LLM through OpenRouter.
- **Custom Embedding Models:** Configure the embedding model used to transform documents into vector representations.
- **Simple User Interface:** A lightweight Next.js frontend for interacting with and testing the RAG pipeline.

## Tech Stack

| Technology | Purpose |
|---|---|
| FastAPI | Backend API and RAG pipeline |
| Next.js | Frontend interface |
| OpenRouter | LLM and embedding model access |
| Docker | Containerization and deployment |

The backend handles the core RAG workflow, including document processing, retrieval, and answer generation.

The frontend provides a simple interface where users can configure their OpenRouter API key, select an LLM model for answer generation, and specify an embedding model.

This makes it possible to experiment with different models without changing the core pipeline implementation.

## Getting Started

### Prerequisites

- Docker Desktop
- Docker Compose
- An OpenRouter API key

### Installation

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
cd rag
```

Configure your environment variables using the provided `.env.example` file, if required.

Build and start the containers:

```bash
docker compose up --build
```

Once both containers are running, you should see output similar to this:

```console
Attaching to rag_backend, rag_frontend

rag_frontend |
rag_frontend | > rag-qa-frontend@0.1.0 start
rag_frontend | > next start
rag_frontend |
rag_frontend | ▲ Next.js 15.5.31
rag_frontend | - Local:   http://localhost:3000
rag_frontend | - Network: http://172.18.0.3:3000
rag_frontend | ✓ Ready in 1149ms

rag_backend  | INFO: Started server process [1]
rag_backend  | INFO: Waiting for application startup.
rag_backend  | INFO: Application startup complete.
rag_backend  | INFO: Uvicorn running on
rag_backend  | http://0.0.0.0:8000
```

### Access the Application

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8000
- **API Documentation:** http://localhost:8000/docs

## What I Learned

Building this project helped me understand the fundamental components of a RAG pipeline and how they work together.

The four essential steps I focused on are:

1. **Document Loading:** Extracting text and information from source documents.
2. **Text Splitting:** Breaking documents into smaller chunks to improve retrieval accuracy.
3. **Embedding Generation:** Converting text chunks into numerical vector representations.
4. **Vector Storage:** Storing embeddings to enable efficient similarity-based retrieval.

These steps form the foundation of the retrieval process, allowing the system to find relevant information before passing it to the language model for answer generation.

## Future Improvements

- Support for additional document formats.
- Improved retrieval and ranking strategies.
- Conversation history and multi-turn question answering.
- More advanced evaluation of retrieval accuracy and answer quality.
