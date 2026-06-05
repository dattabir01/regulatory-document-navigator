"use client";

import { useState, useCallback } from "react";
import {
    uploadDocument,
    listDocuments,
    deleteDocument,
    DocumentInfo,
    UploadResponse,
} from "@/lib/api";
import { useEffect } from "react";

export default function UploadPage() {
    const [documents, setDocuments] = useState<DocumentInfo[]>([]);
    const [uploading, setUploading] = useState(false);
    const [dragOver, setDragOver] = useState(false);
    const [uploadResult, setUploadResult] = useState<UploadResponse | null>(null);
    const [error, setError] = useState("");

    const loadDocs = useCallback(() => {
        listDocuments().then(setDocuments).catch(() => { });
    }, []);

    useEffect(() => {
        loadDocs();
    }, [loadDocs]);

    const handleFiles = async (files: FileList | null) => {
        if (!files || files.length === 0) return;
        setError("");
        setUploadResult(null);
        setUploading(true);

        try {
            for (const file of Array.from(files)) {
                const res = await uploadDocument(file);
                setUploadResult(res);
            }
            loadDocs();
        } catch (err: unknown) {
            const errorMessage = err instanceof Error ? err.message : "Upload failed";
            setError(errorMessage);
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (docId: string) => {
        try {
            await deleteDocument(docId);
            loadDocs();
        } catch {
            setError("Failed to delete document");
        }
    };

    return (
        <div className="page-container">
            <div className="animate-fade-in" style={{ marginBottom: 32 }}>
                <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>
                    📄 Upload Documents
                </h1>
                <p style={{ color: "var(--text-secondary)", maxWidth: 600 }}>
                    Ingest regulatory documents (PDF, TXT, MD, DOCX) for AI-powered
                    analysis. Documents are chunked, embedded, and indexed for retrieval.
                </p>
            </div>

            {/* Dropzone */}
            <div
                className="animate-fade-in"
                style={{ animationDelay: "0.1s", animationFillMode: "backwards" }}
            >
                <label
                    onDragOver={(e) => {
                        e.preventDefault();
                        setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                        e.preventDefault();
                        setDragOver(false);
                        handleFiles(e.dataTransfer.files);
                    }}
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "64px 32px",
                        borderRadius: "var(--radius-lg)",
                        border: `2px dashed ${dragOver ? "var(--primary)" : "var(--border)"
                            }`,
                        background: dragOver
                            ? "rgba(99,102,241,0.08)"
                            : "var(--bg-card)",
                        cursor: "pointer",
                        transition: "all 0.3s ease",
                        marginBottom: 24,
                    }}
                >
                    <input
                        type="file"
                        accept=".pdf,.txt,.md,.docx"
                        multiple
                        style={{ display: "none" }}
                        onChange={(e) => handleFiles(e.target.files)}
                    />
                    <div
                        style={{
                            width: 64,
                            height: 64,
                            borderRadius: "var(--radius-md)",
                            background:
                                "linear-gradient(135deg, var(--primary), var(--accent))",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 28,
                            marginBottom: 16,
                        }}
                    >
                        ⬆️
                    </div>
                    <div
                        style={{
                            fontSize: 16,
                            fontWeight: 600,
                            marginBottom: 4,
                            color: "var(--text-primary)",
                        }}
                    >
                        {uploading
                            ? "Processing…"
                            : "Drop files here or click to browse"}
                    </div>
                    <div
                        style={{
                            fontSize: 13,
                            color: "var(--text-muted)",
                        }}
                    >
                        Supports PDF, TXT, MD, DOCX
                    </div>
                    {uploading && (
                        <div className="spinner" style={{ marginTop: 16 }} />
                    )}
                </label>
            </div>

            {/* Upload result */}
            {uploadResult && (
                <div
                    className="animate-fade-in"
                    style={{
                        padding: "16px 20px",
                        background: "rgba(16,185,129,0.1)",
                        border: "1px solid rgba(16,185,129,0.3)",
                        borderRadius: "var(--radius-md)",
                        marginBottom: 24,
                        fontSize: 14,
                        color: "var(--success)",
                    }}
                >
                    ✅ <strong>{uploadResult.filename}</strong> — {uploadResult.num_chunks}{" "}
                    chunks indexed successfully
                </div>
            )}

            {/* Error */}
            {error && (
                <div
                    className="animate-fade-in"
                    style={{
                        padding: "16px 20px",
                        background: "rgba(239,68,68,0.1)",
                        border: "1px solid rgba(239,68,68,0.3)",
                        borderRadius: "var(--radius-md)",
                        marginBottom: 24,
                        fontSize: 14,
                        color: "var(--error)",
                    }}
                >
                    ⚠️ {error}
                </div>
            )}

            {/* Documents list */}
            {documents.length > 0 && (
                <div
                    className="animate-fade-in"
                    style={{
                        animationDelay: "0.2s",
                        animationFillMode: "backwards",
                    }}
                >
                    <h2
                        style={{
                            fontSize: 18,
                            fontWeight: 700,
                            marginBottom: 16,
                        }}
                    >
                        Indexed Documents ({documents.length})
                    </h2>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {documents.map((doc) => (
                            <div
                                key={doc.document_id}
                                className="glass-card"
                                style={{
                                    padding: "16px 20px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                }}
                            >
                                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                    <span style={{ fontSize: 22 }}>📄</span>
                                    <div>
                                        <div
                                            style={{
                                                fontSize: 14,
                                                fontWeight: 600,
                                                color: "var(--text-primary)",
                                            }}
                                        >
                                            {doc.filename}
                                        </div>
                                        <div
                                            style={{
                                                fontSize: 12,
                                                color: "var(--text-muted)",
                                                marginTop: 2,
                                            }}
                                        >
                                            {doc.num_chunks} chunks · Uploaded{" "}
                                            {new Date(doc.uploaded_at).toLocaleDateString()}
                                        </div>
                                    </div>
                                </div>
                                <button
                                    className="btn btn-secondary"
                                    style={{ padding: "6px 14px", fontSize: 13 }}
                                    onClick={() => handleDelete(doc.document_id)}
                                >
                                    🗑️ Delete
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
