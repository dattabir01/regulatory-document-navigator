const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface Citation {
  document: string;
  page: number | null;
  chunk_text: string;
  score: number;
}

export interface QueryResponse {
  answer: string;
  citations: Citation[];
  reasoning_trace: string[];
}

export interface GapItem {
  area: string;
  status: string;
  detail: string;
  regulation_reference: string;
  severity: string;
  recommendation: string;
}

export interface GapAnalysisResponse {
  summary: string;
  gaps: GapItem[];
  overall_score: number;
}

export interface DraftResponse {
  draft: string;
  citations: Citation[];
}

export interface DocumentInfo {
  document_id: string;
  filename: string;
  num_chunks: number;
  uploaded_at: string;
}

export interface UploadResponse {
  document_id: string;
  filename: string;
  num_chunks: number;
  message: string;
}

// ── Health ──
export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/health`);
  return res.json();
}

// ── Upload ──
export async function uploadDocument(file: File): Promise<UploadResponse> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE}/api/upload`, { method: "POST", body: form });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// ── Query ──
export async function queryRegulations(
  question: string,
  regulationFilter?: string,
  topK = 5
): Promise<QueryResponse> {
  const res = await fetch(`${API_BASE}/api/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, regulation_filter: regulationFilter || null, top_k: topK }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// ── Gap Analysis ──
export async function analyzeGap(
  policyText: string,
  regulationFilter?: string
): Promise<GapAnalysisResponse> {
  const res = await fetch(`${API_BASE}/api/gap-analysis`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ policy_text: policyText, regulation_filter: regulationFilter || null }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// ── Draft ──
export async function generateDraft(
  prompt: string,
  draftType: string = "audit_response",
  regulationFilter?: string
): Promise<DraftResponse> {
  const res = await fetch(`${API_BASE}/api/draft`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, draft_type: draftType, regulation_filter: regulationFilter || null }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// ── Documents ──
export async function listDocuments(): Promise<DocumentInfo[]> {
  const res = await fetch(`${API_BASE}/api/documents`);
  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  return data.documents;
}

export async function deleteDocument(docId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/documents/${docId}`, { method: "DELETE" });
  if (!res.ok) throw new Error(await res.text());
}
