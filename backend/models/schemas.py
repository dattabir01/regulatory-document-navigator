"""
Pydantic schemas for API request / response models.
"""
from __future__ import annotations

from pydantic import BaseModel, Field
from typing import Optional


# ── Upload ──
class UploadResponse(BaseModel):
    document_id: str
    filename: str
    num_chunks: int
    message: str = "Document processed successfully"


# ── Chat / Query ──
class QueryRequest(BaseModel):
    question: str = Field(..., min_length=3, max_length=2000)
    regulation_filter: Optional[str] = Field(
        None, description="Filter to a specific regulation corpus, e.g. 'GDPR'"
    )
    top_k: int = Field(5, ge=1, le=20)


class Citation(BaseModel):
    document: str
    page: Optional[int] = None
    chunk_text: str
    score: float


class QueryResponse(BaseModel):
    answer: str
    citations: list[Citation] = []
    reasoning_trace: list[str] = []


# ── Gap Analysis ──
class GapAnalysisRequest(BaseModel):
    policy_text: str = Field(..., min_length=10)
    regulation_filter: Optional[str] = None


class GapItem(BaseModel):
    area: str
    status: str  # "compliant" | "partial" | "non_compliant" | "missing"
    detail: str
    regulation_reference: str
    severity: str  # "high" | "medium" | "low"
    recommendation: str


class GapAnalysisResponse(BaseModel):
    summary: str
    gaps: list[GapItem] = []
    overall_score: float = Field(
        0.0, description="Compliance score, 0.0–100.0"
    )


# ── Draft ──
class DraftRequest(BaseModel):
    prompt: str = Field(..., min_length=5)
    draft_type: str = Field(
        "audit_response",
        description="Type of draft: audit_response | compliance_report | remediation_plan",
    )
    regulation_filter: Optional[str] = None


class DraftResponse(BaseModel):
    draft: str
    citations: list[Citation] = []


# ── Documents listing ──
class DocumentInfo(BaseModel):
    document_id: str
    filename: str
    num_chunks: int
    uploaded_at: str


class DocumentListResponse(BaseModel):
    documents: list[DocumentInfo] = []
