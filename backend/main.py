"""
Regulatory Document Navigator — FastAPI Application
====================================================
Main entry point for the backend API.
"""
from __future__ import annotations

import logging
import os
import uuid
import shutil
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI, UploadFile, File, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from models.schemas import (
    DocumentInfo,
    DocumentListResponse,
    DraftRequest,
    DraftResponse,
    GapAnalysisRequest,
    GapAnalysisResponse,
    GapItem,
    QueryRequest,
    QueryResponse,
    Citation,
    UploadResponse,
)
from services.gcp_service import init_vertex_ai, DocumentAIClient, GCSClient
from services.rag_service import RAGService
from services.agent_service import AgentService

# ── Logging ──
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-8s  %(name)s — %(message)s",
)
logger = logging.getLogger("rdn")


# ── Shared service instances ──
rag_service: RAGService | None = None
agent_service: AgentService | None = None
gcs_client: GCSClient | None = None
docai_client: DocumentAIClient | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup / shutdown lifecycle."""
    global rag_service, agent_service, gcs_client, docai_client

    logger.info("🚀  Starting Regulatory Document Navigator backend …")

    # Initialise Vertex AI SDK
    if settings.GCP_PROJECT_ID:
        init_vertex_ai()

    rag_service = RAGService()
    agent_service = AgentService(rag_service)

    if settings.GCP_PROJECT_ID:
        gcs_client = GCSClient()
    if settings.DOCAI_PROCESSOR_ID:
        docai_client = DocumentAIClient()

    logger.info("✅  Backend ready")
    yield
    logger.info("🛑  Shutting down")


# ── App ──
app = FastAPI(
    title="Regulatory Document Navigator",
    description=(
        "Agentic AI-powered compliance assistant — chat with regulations, "
        "perform gap analyses, and generate audit-ready drafts."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ━━━━━━━━━━━━━━━━━━  Health  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "gcp_project": settings.GCP_PROJECT_ID or "(not configured)",
        "index_size": rag_service.index.ntotal if rag_service and rag_service.index else 0,
    }


# ━━━━━━━━━━━━━━━━━━  Upload  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

@app.post("/api/upload", response_model=UploadResponse)
async def upload_document(file: UploadFile = File(...)):
    """
    Upload a regulatory document (PDF or TXT).
    The file is:
      1. (Optionally) stored in GCS
      2. Text-extracted via Document AI or simple read
      3. Chunked, embedded, and indexed for RAG
    """
    if not file.filename:
        raise HTTPException(400, "Missing filename")

    allowed = {".pdf", ".txt", ".md", ".docx"}
    ext = Path(file.filename).suffix.lower()
    if ext not in allowed:
        raise HTTPException(400, f"Unsupported file type: {ext}")

    content = await file.read()
    doc_id = uuid.uuid4().hex

    # ── Optionally upload to GCS ──
    if gcs_client:
        try:
            gcs_client.upload_bytes(
                content,
                dest_blob=f"uploads/{doc_id}_{file.filename}",
                content_type=file.content_type or "application/octet-stream",
            )
        except Exception as e:
            logger.warning("GCS upload failed (non-blocking): %s", e)

    # ── Extract text ──
    if ext == ".pdf" and docai_client:
        try:
            text = docai_client.extract_text(content)
        except Exception as e:
            logger.warning("Document AI failed, falling back to raw read: %s", e)
            text = content.decode("utf-8", errors="ignore")
    else:
        text = content.decode("utf-8", errors="ignore")

    if not text.strip():
        raise HTTPException(422, "Could not extract any text from the file")

    # ── Index ──
    doc_id, num_chunks = rag_service.ingest_document(
        text=text, filename=file.filename, document_id=doc_id
    )

    return UploadResponse(
        document_id=doc_id,
        filename=file.filename,
        num_chunks=num_chunks,
    )


# ━━━━━━━━━━━━━━━━━━  Query  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

@app.post("/api/query", response_model=QueryResponse)
async def query_regulations(req: QueryRequest):
    """Ask a question about uploaded regulations."""
    result = await agent_service.answer_query(
        question=req.question,
        top_k=req.top_k,
        regulation_filter=req.regulation_filter,
    )
    return QueryResponse(
        answer=result["answer"],
        citations=[Citation(**c) for c in result["citations"]],
        reasoning_trace=result["reasoning_trace"],
    )


# ━━━━━━━━━━━━━━━━━━  Gap Analysis  ━━━━━━━━━━━━━━━━━━━━━━━━━

@app.post("/api/gap-analysis", response_model=GapAnalysisResponse)
async def gap_analysis(req: GapAnalysisRequest):
    """Compare a policy against stored regulations to find gaps."""
    result = await agent_service.analyze_gap(
        policy_text=req.policy_text,
        regulation_filter=req.regulation_filter,
    )
    gaps = [GapItem(**g) for g in result.get("gaps", [])]
    return GapAnalysisResponse(
        summary=result.get("summary", ""),
        gaps=gaps,
        overall_score=float(result.get("overall_score", 0)),
    )


# ━━━━━━━━━━━━━━━━━━  Draft Generation  ━━━━━━━━━━━━━━━━━━━━━

@app.post("/api/draft", response_model=DraftResponse)
async def generate_draft(req: DraftRequest):
    """Generate a compliance draft (audit response, report, or remediation plan)."""
    result = await agent_service.generate_draft(
        prompt_text=req.prompt,
        draft_type=req.draft_type,
        regulation_filter=req.regulation_filter,
    )
    return DraftResponse(
        draft=result["draft"],
        citations=[Citation(**c) for c in result["citations"]],
    )


# ━━━━━━━━━━━━━━━━━━  Documents  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

@app.get("/api/documents", response_model=DocumentListResponse)
async def list_documents():
    """List all ingested documents."""
    docs = rag_service.list_documents()
    return DocumentListResponse(
        documents=[DocumentInfo(**d) for d in docs]
    )


@app.delete("/api/documents/{document_id}")
async def delete_document(document_id: str):
    """Remove a document from the index."""
    deleted = rag_service.delete_document(document_id)
    if not deleted:
        raise HTTPException(404, "Document not found")
    return {"message": "Document deleted", "document_id": document_id}


# ━━━━━━━━━━━━━━━━━━  Run  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=settings.BACKEND_PORT, reload=True)
