"""
GCP Service — wrappers for Vertex AI, Document AI, and Cloud Storage.
"""
from __future__ import annotations

import logging
import uuid
from pathlib import Path
from typing import Optional

from google.cloud import storage
from google.cloud import documentai_v1 as documentai
import vertexai
from vertexai.generative_models import GenerativeModel, Part
from vertexai.language_models import TextEmbeddingModel, TextEmbeddingInput

from config import settings

logger = logging.getLogger(__name__)


# ━━━━━━━━━━━━━━━━━━  Initialise Vertex AI  ━━━━━━━━━━━━━━━━━━
def init_vertex_ai() -> None:
    """Call once at app startup."""
    vertexai.init(
        project=settings.GCP_PROJECT_ID,
        location=settings.GCP_LOCATION,
    )
    logger.info(
        "Vertex AI initialised — project=%s, location=%s",
        settings.GCP_PROJECT_ID,
        settings.GCP_LOCATION,
    )


# ━━━━━━━━━━━━━━━━━━  Vertex AI — LLM  ━━━━━━━━━━━━━━━━━━━━━━━
class VertexLLM:
    """Thin wrapper around Vertex AI Generative Model (Gemini)."""

    def __init__(self, model_name: str | None = None):
        self.model_name = model_name or settings.VERTEX_AI_MODEL
        self.model = GenerativeModel(self.model_name)

    async def generate(
        self,
        prompt: str,
        *,
        temperature: float = 0.2,
        max_tokens: int = 4096,
        system_instruction: str | None = None,
    ) -> str:
        """Generate text from a prompt."""
        generation_config = {
            "temperature": temperature,
            "max_output_tokens": max_tokens,
        }

        if system_instruction:
            model = GenerativeModel(
                self.model_name,
                system_instruction=[system_instruction],
            )
        else:
            model = self.model

        response = await model.generate_content_async(
            prompt,
            generation_config=generation_config,
        )
        return response.text


# ━━━━━━━━━━━━━━━━━━  Vertex AI — Embeddings  ━━━━━━━━━━━━━━━━━
class VertexEmbeddings:
    """Generates text embeddings via Vertex AI."""

    def __init__(self, model_name: str | None = None):
        self.model_name = model_name or settings.VERTEX_AI_EMBEDDING_MODEL
        self.model = TextEmbeddingModel.from_pretrained(self.model_name)

    def embed_texts(self, texts: list[str], task_type: str = "RETRIEVAL_DOCUMENT") -> list[list[float]]:
        """Embed a batch of texts. Returns list of float vectors."""
        inputs = [TextEmbeddingInput(text=t, task_type=task_type) for t in texts]
        embeddings = self.model.get_embeddings(inputs)
        return [e.values for e in embeddings]

    def embed_query(self, text: str) -> list[float]:
        """Embed a single query string."""
        return self.embed_texts([text], task_type="RETRIEVAL_QUERY")[0]


# ━━━━━━━━━━━━━━━━━━  Cloud Storage  ━━━━━━━━━━━━━━━━━━━━━━━━━
class GCSClient:
    """Upload, download, and list objects in Cloud Storage."""

    def __init__(self, bucket_name: str | None = None):
        self.client = storage.Client(project=settings.GCP_PROJECT_ID)
        self.bucket_name = bucket_name or settings.GCS_BUCKET_NAME
        self.bucket = self.client.bucket(self.bucket_name)

    def upload_file(self, local_path: Path, dest_blob: str | None = None) -> str:
        """Upload a local file to GCS. Returns the GCS URI."""
        dest_blob = dest_blob or f"uploads/{uuid.uuid4().hex}_{local_path.name}"
        blob = self.bucket.blob(dest_blob)
        blob.upload_from_filename(str(local_path))
        uri = f"gs://{self.bucket_name}/{dest_blob}"
        logger.info("Uploaded %s → %s", local_path, uri)
        return uri

    def upload_bytes(self, data: bytes, dest_blob: str, content_type: str = "application/pdf") -> str:
        """Upload raw bytes to GCS."""
        blob = self.bucket.blob(dest_blob)
        blob.upload_from_string(data, content_type=content_type)
        return f"gs://{self.bucket_name}/{dest_blob}"

    def download_as_bytes(self, blob_name: str) -> bytes:
        """Download a blob as bytes."""
        blob = self.bucket.blob(blob_name)
        return blob.download_as_bytes()

    def list_blobs(self, prefix: str = "uploads/") -> list[str]:
        """List blob names under a prefix."""
        return [b.name for b in self.client.list_blobs(self.bucket_name, prefix=prefix)]


# ━━━━━━━━━━━━━━━━━━  Document AI  ━━━━━━━━━━━━━━━━━━━━━━━━━━━
class DocumentAIClient:
    """Extract text from PDFs using Google Document AI."""

    def __init__(self, processor_id: str | None = None):
        self.client = documentai.DocumentProcessorServiceClient()
        self.processor_id = processor_id or settings.DOCAI_PROCESSOR_ID
        self.processor_name = (
            f"projects/{settings.GCP_PROJECT_ID}"
            f"/locations/{settings.GCP_LOCATION}"
            f"/processors/{self.processor_id}"
        )

    def extract_text(self, file_bytes: bytes, mime_type: str = "application/pdf") -> str:
        """Process a document and return its full text."""
        raw_document = documentai.RawDocument(content=file_bytes, mime_type=mime_type)
        request = documentai.ProcessRequest(
            name=self.processor_name, raw_document=raw_document
        )
        result = self.client.process_document(request=request)
        return result.document.text

    def extract_pages(self, file_bytes: bytes, mime_type: str = "application/pdf") -> list[dict]:
        """Process a document and return per-page text + metadata."""
        raw_document = documentai.RawDocument(content=file_bytes, mime_type=mime_type)
        request = documentai.ProcessRequest(
            name=self.processor_name, raw_document=raw_document
        )
        result = self.client.process_document(request=request)

        pages = []
        full_text = result.document.text
        for i, page in enumerate(result.document.pages):
            page_text = _extract_page_text(page, full_text)
            pages.append({"page_number": i + 1, "text": page_text})
        return pages


def _extract_page_text(page, full_text: str) -> str:
    """Extract text segments that belong to a single page."""
    segments = []
    if page.layout and page.layout.text_anchor and page.layout.text_anchor.text_segments:
        for seg in page.layout.text_anchor.text_segments:
            start = int(seg.start_index) if seg.start_index else 0
            end = int(seg.end_index)
            segments.append(full_text[start:end])
    return " ".join(segments)
