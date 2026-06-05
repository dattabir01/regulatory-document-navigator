# Regulatory Document Navigator (RDN)

**Agentic AI-powered compliance assistant** — chat with regulations, perform gap analyses, and generate audit-ready drafts, all backed by Google Cloud Platform.

---

## Table of Contents

1. [Overview](#overview)
2. [Business Context](#business-context)
3. [Features](#features)
4. [Architecture](#architecture)
5. [Tech Stack](#tech-stack)
6. [Project Structure](#project-structure)
7. [API Reference](#api-reference)
8. [Getting Started](#getting-started)
9. [GCP Setup](#gcp-setup)
10. [Docker Deployment](#docker-deployment)
11. [Configuration](#configuration)
12. [Regulations Supported](#regulations-supported)
13. [Non-Functional Requirements](#non-functional-requirements)
14. [Success Metrics](#success-metrics)
15. [Roadmap](#roadmap)

---

## Overview

The **Regulatory Document Navigator (RDN)** is a full-stack agentic AI application that lets compliance teams navigate complex, multi-jurisdictional regulations. Users upload regulatory documents, ask natural-language questions, receive cited answers grounded in the actual text, detect compliance gaps in their policies, and generate professional audit-ready documents.

The system combines **Retrieval-Augmented Generation (RAG)** with a **multi-step reasoning graph** to ensure every answer is anchored to retrieved regulatory passages — never fabricated.

---

## Business Context

### Problem Statement

Compliance teams face:

- Lengthy, ambiguous regulatory documents spread across multiple jurisdictions
- Difficulty maintaining version currency as regulations evolve
- Inconsistent interpretations across teams and regions
- Manual, error-prone compliance gap assessments
- No automated path to draft audit responses, regulator queries, or remediation plans

### Business Objectives

| Objective | Target |
|-----------|--------|
| Reduce time-to-compliance insight | Days → minutes |
| Retrieval accuracy | ≥ 90% citation precision |
| Concurrent user support | Up to 200 compliance professionals |
| Response latency | 3–7 seconds per query |
| Document corpus scale | 100+ regulatory document sets |

### Scope

**In-scope**
- Conversational search and Q&A across uploaded regulations
- Retrieval of exact regulatory clauses with citations
- Agentic reasoning to interpret obligations
- Compliance gap analysis with severity classification
- Draft generation: audit responses, compliance reports, remediation plans
- Proactive recommendation engine for mitigation actions
- Support for global and Indian regulations (GDPR, HIPAA, PCI-DSS, RBI, IRDAI, SEBI, ISO 27001, etc.)

**Out-of-scope (Phase 1)**
- Formal legal advice or legal opinions
- Automated regulatory update tracking
- Workflow automation for implementing remediation actions

### Business Use Cases

| # | Actor | Scenario | Outcome |
|---|-------|----------|---------|
| 1 | Compliance Officer | "Explain the consent requirements under GDPR." | Summary + exact clause citation |
| 2 | Policy Analyst | Upload Data Retention Policy → compare against regulations | Gap report with severity ratings |
| 3 | Audit Manager | Input an RFI/audit requirement | Auto-drafted response letter with citations |
| 4 | Risk Manager | Identify a high-risk area (e.g., missing DPIA) | Prioritised mitigation action plan |

---

## Features

### Conversational Regulatory Q&A
- Ask questions in plain English against any uploaded regulation corpus
- Answers grounded in retrieved passages with `[Source: document, Page: N]` citations
- Per-message reasoning trace (expandable in the chat UI) exposing each agent step
- Regulation filter to scope queries to a specific corpus (e.g., "GDPR only")

### Compliance Gap Analysis
- Paste any policy, SOP, or control set as free text
- Agent retrieves the most relevant regulation passages and compares clause by clause
- Each gap classified as: **Compliant / Partial / Non-Compliant / Missing**
- Each gap carries a severity rating (**High / Medium / Low**) with a specific recommendation
- Overall compliance score (0–100) shown as a visual ring indicator

### Draft Generation

Three document types, all citation-backed:

| Type | Description |
|------|-------------|
| **Audit Response** | Formal letter responding to an auditor RFI or finding |
| **Compliance Report** | Structured assessment report for a regulation area |
| **Remediation Plan** | Prioritised action plan to close identified gaps |

One-click copy-to-clipboard on all generated drafts.

### Document Management
- Upload PDF, TXT, Markdown, or DOCX files via drag-and-drop or file picker
- Documents are chunked (800-char chunks, 200-char overlap), embedded via Vertex AI, and stored in a local FAISS index
- Optional GCS upload for cloud-backed storage
- Optional Document AI OCR for scanned PDFs
- View all indexed documents with chunk counts and upload timestamps
- Delete individual documents (FAISS index rebuilt automatically)

### Agentic Reasoning Graph

```
User Query
    │
    ▼
[Step 1] Interpret   — normalise and classify the question
    │
    ▼
[Step 2] Retrieve    — FAISS cosine search → top-K regulation passages
    │
    ▼
[Step 3] Reason      — LLM synthesises answer from regulatory context
    │
    ▼
[Step 4] Respond     — structured answer / gap JSON / professional draft
```

The full trace is optionally surfaced in the chat UI per message.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                  Frontend (Next.js 16)                   │
│  Dashboard · Chat · Upload · Gap Analysis · Drafts       │
└─────────────────────┬───────────────────────────────────┘
                      │ REST/JSON
                      ▼
┌─────────────────────────────────────────────────────────┐
│                   Backend (FastAPI)                       │
│                                                          │
│  ┌──────────────┐  ┌───────────────┐  ┌──────────────┐  │
│  │  RAG Service  │  │ Agent Service │  │  GCP Service │  │
│  │              │  │               │  │              │  │
│  │ • Chunking   │  │ • Q&A chain   │  │ • Vertex LLM │  │
│  │ • FAISS idx  │◄─│ • Gap analysis│  │ • Embeddings │  │
│  │ • Retrieval  │  │ • Draft gen   │  │ • Cloud GCS  │  │
│  └──────────────┘  └───────────────┘  │ • Document AI│  │
│                                        └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                      │
                      ▼
         ┌────────────────────────────┐
         │    Google Cloud Platform   │
         │  Vertex AI (Gemini 2.0)    │
         │  text-embedding-005 (768d) │
         │  Cloud Storage (GCS)       │
         │  Document AI (OCR)         │
         └────────────────────────────┘
```

### GCP Service Mapping (Production Blueprint)

| Layer | GCP Service | Purpose |
|-------|-------------|---------|
| LLM & Generation | Vertex AI — Gemini 2.0 Flash | Q&A, gap analysis, draft generation |
| Embeddings | Vertex AI — `text-embedding-005` | 768-dim dense vectors |
| OCR / Extraction | Document AI Enterprise OCR | Scanned regulatory PDFs (200+ languages) |
| Object Storage | Cloud Storage (GCS) | Raw documents + versioning |
| Vector Index | FAISS / managed vendor (Pinecone/Milvus) | Passage retrieval |
| Metadata & Audit | Cloud SQL (Postgres) + BigQuery | Relational metadata, audit analytics |
| Caching | Memorystore (Redis) | Hot query cache + session state |
| Compute | Cloud Run (stateless) / GKE (stateful/GPU) | API services and heavy indexing |
| Orchestration | Cloud Workflows + Cloud Tasks | Multi-step reasoning pipeline |
| CI/CD | Cloud Build + Artifact Registry | Build and deploy pipeline |
| Secrets | Secret Manager + Cloud KMS | Credentials and key management |
| Observability | Cloud Logging + Cloud Monitoring | Metrics, traces, and alerts |
| Security | VPC Service Controls + IAM | Tenant isolation, least privilege |

---

## Tech Stack

### Backend

| Component | Technology |
|-----------|-----------|
| API framework | FastAPI 0.115+ |
| Runtime | Python 3.12+ |
| LLM | Google Vertex AI — Gemini 2.0 Flash |
| Embeddings | Google Vertex AI — `text-embedding-005` (768-dim) |
| Vector store | FAISS `IndexFlatIP` with L2-normalised cosine similarity |
| OCR | Google Document AI Enterprise OCR |
| Object storage | Google Cloud Storage |
| Schema validation | Pydantic v2 |
| ASGI server | Uvicorn with standard extras |
| Config | python-dotenv |

### Frontend

| Component | Technology |
|-----------|-----------|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript |
| UI runtime | React 19 |
| Styling | Tailwind CSS v4 + custom CSS design tokens |
| State management | React hooks (no external state library) |
| HTTP client | Native `fetch` API |

---

## Project Structure

```
Regulatory Document Navigator/
├── backend/
│   ├── main.py                     # FastAPI app, lifespan hooks, all routes
│   ├── config.py                   # Pydantic settings loaded from .env
│   ├── requirements.txt
│   ├── models/
│   │   └── schemas.py              # Pydantic request/response schemas
│   └── services/
│       ├── rag_service.py          # Chunking, FAISS indexing, vector retrieval
│       ├── agent_service.py        # Agentic reasoning graph, system prompts
│       └── gcp_service.py          # Vertex AI LLM, embeddings, GCS, Document AI
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx          # Root layout with collapsible sidebar
│   │   │   ├── globals.css         # Design tokens, component classes
│   │   │   ├── page.tsx            # Dashboard — health stats, quick actions
│   │   │   ├── chat/page.tsx       # Chat interface with citations + trace
│   │   │   ├── upload/page.tsx     # Drag-and-drop upload + document list
│   │   │   ├── gap-analysis/       # Gap analysis form + results with score ring
│   │   │   └── draft/page.tsx      # Draft type selector + generator + copy
│   │   ├── components/
│   │   │   └── Sidebar.tsx         # Collapsible nav sidebar (260px / 72px)
│   │   └── lib/
│   │       └── api.ts              # Typed fetch wrappers for all API endpoints
│   ├── package.json
│   └── next.config.ts
│
├── docker-compose.yml              # Backend + frontend containers
├── Dockerfile                      # Backend container image
├── .env.example                    # Environment variable template
└── setup_gcp.ps1                   # PowerShell GCP bootstrap script
```

---

## API Reference

Base URL: `http://localhost:8000`  
Interactive docs: `http://localhost:8000/docs`

### GET `/health`

```json
{
  "status": "healthy",
  "gcp_project": "my-project-id",
  "index_size": 142
}
```

### POST `/api/upload`

`Content-Type: multipart/form-data`

| Field | Type | Notes |
|-------|------|-------|
| `file` | File | PDF, TXT, MD, or DOCX |

```json
{
  "document_id": "a3f9c2b1...",
  "filename": "GDPR_full_text.pdf",
  "num_chunks": 87,
  "message": "Document processed successfully"
}
```

### POST `/api/query`

```json
{
  "question": "What are the GDPR requirements for data minimization?",
  "regulation_filter": "GDPR",
  "top_k": 5
}
```

```json
{
  "answer": "Under GDPR Article 5(1)(c), personal data must be adequate, relevant...",
  "citations": [
    {
      "document": "GDPR_full_text.pdf",
      "page": 12,
      "chunk_text": "Personal data shall be adequate, relevant and limited to what is necessary...",
      "score": 0.94
    }
  ],
  "reasoning_trace": [
    "[Interpret] Received question: What are the GDPR requirements...",
    "[Retrieve] Found 5 relevant passages",
    "[Reason] Sending context + question to LLM",
    "[Respond] Answer generated successfully"
  ]
}
```

### POST `/api/gap-analysis`

```json
{
  "policy_text": "Our data retention policy states that all user data is retained for 7 years...",
  "regulation_filter": "GDPR"
}
```

```json
{
  "summary": "The policy partially addresses GDPR data retention requirements...",
  "overall_score": 62.0,
  "gaps": [
    {
      "area": "Data Minimisation",
      "status": "partial",
      "detail": "Policy lacks explicit minimisation criteria for collection scope.",
      "regulation_reference": "GDPR Article 5(1)(c)",
      "severity": "high",
      "recommendation": "Add a clause explicitly limiting collection to data necessary for the stated purpose."
    }
  ]
}
```

`status` values: `compliant` | `partial` | `non_compliant` | `missing`  
`severity` values: `high` | `medium` | `low`

### POST `/api/draft`

```json
{
  "prompt": "Respond to an auditor finding that our breach notification process lacks a 72-hour timeline.",
  "draft_type": "audit_response",
  "regulation_filter": "GDPR"
}
```

`draft_type` values: `audit_response` | `compliance_report` | `remediation_plan`

### GET `/api/documents`

```json
{
  "documents": [
    {
      "document_id": "a3f9c2b1...",
      "filename": "GDPR_full_text.pdf",
      "num_chunks": 87,
      "uploaded_at": "2026-06-05T14:32:00+00:00"
    }
  ]
}
```

### DELETE `/api/documents/{document_id}`

```json
{ "message": "Document deleted", "document_id": "a3f9c2b1..." }
```

---

## Getting Started

### Prerequisites

- Python 3.12+
- Node.js 18+
- A Google Cloud project with billing enabled (optional for local UI-only dev)
- `gcloud` CLI installed and authenticated

### 1. Clone and configure

```bash
git clone <repo-url>
cd "Regulatory Document Navigator"
cp .env.example .env
# Fill in GCP_PROJECT_ID and other values (see Configuration)
```

### 2. Backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

- API: `http://localhost:8000`
- Swagger UI: `http://localhost:8000/docs`

> **Running without GCP:** The server starts and all routes respond. Upload and AI endpoints return a `"GCP_PROJECT_ID is not configured"` message rather than crashing, so the full UI is navigable without credentials.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

- UI: `http://localhost:3000`

---

## GCP Setup

Run the provided PowerShell bootstrap or follow the steps manually:

```powershell
.\setup_gcp.ps1 -ProjectId "your-project-id"
```

### Manual setup

```bash
# 1. Authenticate
gcloud auth application-default login

# 2. Set project
gcloud config set project YOUR_PROJECT_ID

# 3. Enable APIs
gcloud services enable aiplatform.googleapis.com \
  documentai.googleapis.com \
  storage.googleapis.com

# 4. Create GCS bucket
gsutil mb gs://rdn-regulatory-docs

# 5. (Optional) Create a Document AI processor for scanned PDF OCR
#    Console → Document AI → Create Processor → Enterprise Document OCR
#    Copy the processor ID into .env
```

Update `.env`:

```env
GCP_PROJECT_ID=your-project-id
DOCAI_PROCESSOR_ID=your-processor-id
```

---

## Docker Deployment

```bash
cp .env.example .env   # fill in your GCP values
docker-compose up --build
```

| Service | Port | Notes |
|---------|------|-------|
| `backend` | 8000 | Mounts `./backend/data` for FAISS index persistence |
| `frontend` | 3000 | Connects to backend via `NEXT_PUBLIC_API_URL` |

The FAISS index is persisted to `./backend/data/faiss_index/` via a Docker volume so it survives container restarts.

---

## Configuration

All settings are read from `.env` at the project root.

| Variable | Default | Description |
|----------|---------|-------------|
| `GCP_PROJECT_ID` | _(empty)_ | GCP project. Leave blank to run without AI features. |
| `GCP_LOCATION` | `us-central1` | Region for Vertex AI and other GCP services |
| `GCS_BUCKET_NAME` | `rdn-regulatory-docs` | Cloud Storage bucket for uploaded documents |
| `VERTEX_AI_MODEL` | `gemini-2.0-flash` | Generative model for answers, gap analysis, drafts |
| `VERTEX_AI_EMBEDDING_MODEL` | `text-embedding-005` | Embedding model (768-dim vectors) |
| `DOCAI_PROCESSOR_ID` | _(empty)_ | Document AI processor ID for scanned PDF OCR. Falls back to raw text decode if unset. |
| `BACKEND_PORT` | `8000` | Uvicorn listen port |
| `FRONTEND_URL` | `http://localhost:3000` | Allowed CORS origin |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated list of allowed CORS origins |

---

## Regulations Supported

The system is document-agnostic — upload any text-based regulatory document. Designed and tested for:

**Global**
- GDPR (General Data Protection Regulation)
- HIPAA (Health Insurance Portability and Accountability Act)
- PCI-DSS (Payment Card Industry Data Security Standard)
- SOX (Sarbanes-Oxley Act)
- ISO 27001

**India**
- RBI Master Directions
- IRDAI Guidelines
- SEBI Regulations

Any PDF, TXT, Markdown, or DOCX regulation document can be uploaded and queried.

---

## Non-Functional Requirements

| Category | Requirement |
|----------|-------------|
| **Performance** | Query responses within 3–7 seconds; support up to 200 concurrent users |
| **Retrieval Accuracy** | ≥ 90% precision; citations map to exact document locations |
| **Security** | RBAC; SOC2/ISO27001-compliant hosting; TLS in transit, AES-256 at rest; no cross-client data mixing |
| **Model Governance** | Hallucinations minimised via RAG + constrained system prompts; reasoning traces logged; red-team validation for regulatory accuracy |
| **Scalability** | Supports 100+ regulatory document sets; FAISS scales to managed vector DB (Pinecone/Weaviate/Milvus on GCP) for production |
| **Auditability** | All prompts, retrieved sources, and final answers logged; exportable for regulatory review |
| **Data Residency** | Regional GCS buckets + Vertex AI regional endpoints support jurisdiction-specific requirements (e.g., RBI data localisation) |

---

## Success Metrics

| KPI | Target |
|-----|--------|
| Monthly active compliance users | ≥ 70% of team |
| Reduction in compliance report generation time | ≥ 60% |
| Retrieval precision | ≥ 90% |
| Reduction in compliance interpretation discrepancies | ≥ 50% |
| Audit response draft acceptance rate | ≥ 80% (minor edits only) |

---

## Roadmap

### Phase 2

- Continuous monitoring for regulatory updates (auto-ingest gazette notifications)
- Multi-language regulatory corpus processing
- Automated workflow integration (Jira / ServiceNow) for remediation task creation
- Automated evidence collection from connected enterprise systems
- Institution-wide compliance dashboards (BigQuery + Looker Studio)
- Role-based access control with per-regulation corpus permissions
- Cross-regulation comparison (e.g., HIPAA vs GDPR side-by-side gap map)

### Infrastructure Evolution

- Migrate FAISS to managed vector DB (Pinecone / Weaviate via GCP Marketplace) for production scale
- Add Memorystore (Redis) layer for hot query caching
- Batch embedding refresh via scheduled Dataflow jobs
- Canary deployments via Cloud Build
- GKE Autopilot for heavy indexing and re-ranker model workloads
