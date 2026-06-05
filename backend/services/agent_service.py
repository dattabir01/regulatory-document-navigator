"""
Agent Service — Agentic reasoning graph, gap analysis, and draft generation.

Implements the multi-step reasoning pipeline described in the BRD:
  1. Interpret → 2. Retrieve → 3. Reason → 4. Respond / Mitigate / Draft
"""
from __future__ import annotations

import json
import logging
from typing import Optional

from services.gcp_service import VertexLLM
from services.rag_service import RAGService

logger = logging.getLogger(__name__)


# ━━━━━━━━━━━━━━━━━━  System Prompts  ━━━━━━━━━━━━━━━━━━━━━━━━

SYSTEM_COMPLIANCE_QA = """\
You are the **Regulatory Document Navigator**, an expert compliance AI assistant.

RULES:
- Answer ONLY using the provided regulatory passages (context).
- Cite the source document and page for every claim using [Source: <document>, Page: <page>].
- If the context does not contain enough information, say so explicitly.
- Never fabricate regulatory text.
- Structure your answer in clear sections when the question is complex.
- Use bullet points for obligations, requirements, or lists.
"""

SYSTEM_GAP_ANALYSIS = """\
You are a **Compliance Gap Analyser**. Given a user's policy text and relevant regulation passages:

1. Compare the policy against each applicable regulation clause.
2. For every area, classify compliance status as one of:
   - **compliant** — policy fully meets the requirement.
   - **partial** — policy addresses it but has gaps.
   - **non_compliant** — policy contradicts or ignores the requirement.
   - **missing** — no corresponding policy exists.
3. Assign severity: high / medium / low.
4. Provide a specific recommendation for each gap.
5. Return your analysis as a JSON object with this schema:
{
  "summary": "...",
  "overall_score": 0-100,
  "gaps": [
    {
      "area": "...",
      "status": "compliant|partial|non_compliant|missing",
      "detail": "...",
      "regulation_reference": "...",
      "severity": "high|medium|low",
      "recommendation": "..."
    }
  ]
}
Return ONLY the JSON object. No markdown fences, no extra text.
"""

SYSTEM_DRAFT = """\
You are a **Compliance Draft Writer**. Using the provided regulatory context, generate a professional document.

RULES:
- Cite regulations with [Source: <document>, Page: <page>].
- Use formal, precise language appropriate for audit / regulatory communication.
- Structure the draft with clear headings and numbered sections where appropriate.
- The draft must be directly usable by compliance officers with minimal editing.
"""


class AgentService:
    """Orchestrates multi-step agentic reasoning for compliance queries."""

    def __init__(self, rag_service: RAGService):
        from config import settings
        self.rag = rag_service
        self.llm = VertexLLM() if settings.GCP_PROJECT_ID else None

    # ━━━━━━━  Regulatory Q&A  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    async def answer_query(
        self,
        question: str,
        top_k: int = 5,
        regulation_filter: str | None = None,
    ) -> dict:
        """
        Full reasoning-graph execution:
          Step 1 — Normalise & interpret the question
          Step 2 — Retrieve relevant passages
          Step 3 — Contextual reasoning + answer
        """
        trace: list[str] = []

        # Step 1: Interpret
        trace.append(f"[Interpret] Received question: {question}")

        # Step 2: Retrieve
        results = self.rag.search(question, top_k=top_k, regulation_filter=regulation_filter)
        trace.append(f"[Retrieve] Found {len(results)} relevant passages")

        if not results:
            return {
                "answer": (
                    "I could not find any relevant regulatory passages in the knowledge base. "
                    "Please upload the relevant regulation documents first."
                ),
                "citations": [],
                "reasoning_trace": trace,
            }

        # Build context block
        context_parts = []
        citations = []
        for i, r in enumerate(results, 1):
            label = f"[Passage {i} — {r['filename']}, Page {r.get('page', 'N/A')}]"
            context_parts.append(f"{label}\n{r['text']}")
            citations.append(
                {
                    "document": r["filename"],
                    "page": r.get("page"),
                    "chunk_text": r["text"][:300],
                    "score": r["score"],
                }
            )
        context_block = "\n\n".join(context_parts)

        # Step 3: Generate answer
        prompt = (
            f"## Regulatory Context\n{context_block}\n\n"
            f"## User Question\n{question}\n\n"
            "Provide a detailed, well-structured answer with citations."
        )
        trace.append("[Reason] Sending context + question to LLM")

        if not self.llm:
            return {"answer": "GCP_PROJECT_ID is not configured — LLM unavailable.", "citations": citations, "reasoning_trace": trace}

        answer = await self.llm.generate(
            prompt,
            system_instruction=SYSTEM_COMPLIANCE_QA,
            temperature=0.15,
            max_tokens=4096,
        )
        trace.append("[Respond] Answer generated successfully")

        return {
            "answer": answer,
            "citations": citations,
            "reasoning_trace": trace,
        }

    # ━━━━━━━  Gap Analysis  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    async def analyze_gap(
        self,
        policy_text: str,
        regulation_filter: str | None = None,
    ) -> dict:
        """
        Compare a user's policy against retrieved regulation passages.
        Returns structured gap analysis with severity & recommendations.
        """
        # Retrieve regulation passages relevant to the policy themes
        results = self.rag.search(policy_text[:500], top_k=10, regulation_filter=regulation_filter)

        if not results:
            return {
                "summary": "No regulatory documents found for comparison.",
                "gaps": [],
                "overall_score": 0.0,
            }

        context_parts = []
        for i, r in enumerate(results, 1):
            label = f"[Regulation {i} — {r['filename']}, Page {r.get('page', 'N/A')}]"
            context_parts.append(f"{label}\n{r['text']}")
        context_block = "\n\n".join(context_parts)

        prompt = (
            f"## User Policy\n{policy_text}\n\n"
            f"## Applicable Regulations\n{context_block}\n\n"
            "Perform a compliance gap analysis."
        )

        if not self.llm:
            return {"summary": "GCP_PROJECT_ID is not configured — LLM unavailable.", "gaps": [], "overall_score": 0.0}

        raw = await self.llm.generate(
            prompt,
            system_instruction=SYSTEM_GAP_ANALYSIS,
            temperature=0.1,
            max_tokens=4096,
        )

        # Parse JSON from LLM response
        try:
            # Strip any accidental markdown fences
            cleaned = raw.strip()
            if cleaned.startswith("```"):
                cleaned = cleaned.split("\n", 1)[1]
            if cleaned.endswith("```"):
                cleaned = cleaned.rsplit("```", 1)[0]
            parsed = json.loads(cleaned)
        except json.JSONDecodeError:
            logger.warning("Gap analysis LLM output was not valid JSON — returning raw text")
            parsed = {
                "summary": raw,
                "gaps": [],
                "overall_score": 0.0,
            }

        return parsed

    # ━━━━━━━  Draft Generation  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    async def generate_draft(
        self,
        prompt_text: str,
        draft_type: str = "audit_response",
        regulation_filter: str | None = None,
    ) -> dict:
        """Generate a compliance draft (audit response, report, remediation plan)."""
        results = self.rag.search(prompt_text[:500], top_k=8, regulation_filter=regulation_filter)

        context_parts = []
        citations = []
        for i, r in enumerate(results, 1):
            label = f"[Regulation {i} — {r['filename']}, Page {r.get('page', 'N/A')}]"
            context_parts.append(f"{label}\n{r['text']}")
            citations.append(
                {
                    "document": r["filename"],
                    "page": r.get("page"),
                    "chunk_text": r["text"][:300],
                    "score": r["score"],
                }
            )
        context_block = "\n\n".join(context_parts) if context_parts else "(No regulations loaded)"

        type_labels = {
            "audit_response": "Audit Response Letter",
            "compliance_report": "Compliance Assessment Report",
            "remediation_plan": "Remediation Action Plan",
        }
        doc_label = type_labels.get(draft_type, draft_type.replace("_", " ").title())

        prompt = (
            f"## Task\nGenerate a **{doc_label}** based on the following.\n\n"
            f"## User Instructions\n{prompt_text}\n\n"
            f"## Regulatory Context\n{context_block}\n\n"
            f"Produce a professional, citation-backed {doc_label}."
        )

        if not self.llm:
            return {"draft": "GCP_PROJECT_ID is not configured — LLM unavailable.", "citations": citations}

        draft = await self.llm.generate(
            prompt,
            system_instruction=SYSTEM_DRAFT,
            temperature=0.2,
            max_tokens=6000,
        )

        return {"draft": draft, "citations": citations}
