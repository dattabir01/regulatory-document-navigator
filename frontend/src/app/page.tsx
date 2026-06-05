"use client";

import { useEffect, useState } from "react";
import { fetchHealth, listDocuments, DocumentInfo } from "@/lib/api";

interface HealthData {
  status: string;
  gcp_project: string;
  index_size: number;
}

export default function DashboardPage() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() => setError("Backend unreachable — is the server running?"));
    listDocuments().then(setDocuments).catch(() => { });
  }, []);

  const stats = [
    {
      label: "System Status",
      value: health?.status === "healthy" ? "Healthy" : error ? "Offline" : "Loading…",
      icon: "🟢",
      color: health?.status === "healthy" ? "var(--success)" : "var(--error)",
    },
    {
      label: "Indexed Documents",
      value: documents.length.toString(),
      icon: "📄",
      color: "var(--primary-light)",
    },
    {
      label: "Total Chunks",
      value: health?.index_size?.toString() ?? "—",
      icon: "🧩",
      color: "var(--accent)",
    },
    {
      label: "GCP Project",
      value: health?.gcp_project ?? "—",
      icon: "☁️",
      color: "var(--warning)",
    },
  ];

  return (
    <div className="page-container">
      {/* Header */}
      <div className="animate-fade-in" style={{ marginBottom: 40 }}>
        <h1
          style={{ fontSize: 32, fontWeight: 800, marginBottom: 8 }}
          className="gradient-text"
        >
          Regulatory Document Navigator
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: 16, maxWidth: 600 }}>
          Agentic AI-powered compliance assistant — chat with regulations, find
          gaps, and generate audit-ready drafts.
        </p>
      </div>

      {/* Error banner */}
      {error && (
        <div
          className="animate-fade-in"
          style={{
            padding: "16px 20px",
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.3)",
            borderRadius: "var(--radius-md)",
            color: "var(--error)",
            marginBottom: 24,
            fontSize: 14,
          }}
        >
          ⚠️ {error}
        </div>
      )}

      {/* Stats grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: 20,
          marginBottom: 40,
        }}
      >
        {stats.map((s, i) => (
          <div
            key={i}
            className="glass-card animate-fade-in"
            style={{
              padding: 24,
              animationDelay: `${i * 0.1}s`,
              animationFillMode: "backwards",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: 13,
                    color: "var(--text-muted)",
                    marginBottom: 8,
                    textTransform: "uppercase",
                    letterSpacing: 0.8,
                    fontWeight: 600,
                  }}
                >
                  {s.label}
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, color: s.color }}>
                  {s.value}
                </div>
              </div>
              <span style={{ fontSize: 32 }}>{s.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="animate-fade-in" style={{ animationDelay: "0.4s", animationFillMode: "backwards" }}>
        <h2
          style={{
            fontSize: 18,
            fontWeight: 700,
            marginBottom: 16,
            color: "var(--text-primary)",
          }}
        >
          Quick Actions
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
          {[
            {
              title: "Chat with Regulations",
              desc: "Ask questions and get cited answers from your regulatory corpus.",
              href: "/chat",
              icon: "💬",
              gradient: "linear-gradient(135deg, rgba(99,102,241,0.12), rgba(99,102,241,0.04))",
            },
            {
              title: "Upload Documents",
              desc: "Ingest new regulatory PDFs or policy documents.",
              href: "/upload",
              icon: "📄",
              gradient: "linear-gradient(135deg, rgba(6,182,212,0.12), rgba(6,182,212,0.04))",
            },
            {
              title: "Gap Analysis",
              desc: "Compare your policies against regulations to find compliance gaps.",
              href: "/gap-analysis",
              icon: "🔍",
              gradient: "linear-gradient(135deg, rgba(245,158,11,0.12), rgba(245,158,11,0.04))",
            },
            {
              title: "Generate Drafts",
              desc: "Create audit responses, compliance reports, or remediation plans.",
              href: "/draft",
              icon: "✍️",
              gradient: "linear-gradient(135deg, rgba(16,185,129,0.12), rgba(16,185,129,0.04))",
            },
          ].map((action, i) => (
            <a
              key={i}
              href={action.href}
              className="glass-card"
              style={{
                padding: 24,
                textDecoration: "none",
                background: action.gradient,
                display: "block",
              }}
            >
              <span style={{ fontSize: 28, display: "block", marginBottom: 12 }}>
                {action.icon}
              </span>
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  color: "var(--text-primary)",
                  marginBottom: 6,
                }}
              >
                {action.title}
              </div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>
                {action.desc}
              </div>
            </a>
          ))}
        </div>
      </div>

      {/* Documents table */}
      {documents.length > 0 && (
        <div
          className="animate-fade-in"
          style={{
            marginTop: 40,
            animationDelay: "0.5s",
            animationFillMode: "backwards",
          }}
        >
          <h2
            style={{
              fontSize: 18,
              fontWeight: 700,
              marginBottom: 16,
              color: "var(--text-primary)",
            }}
          >
            Indexed Documents
          </h2>
          <div
            className="glass-card"
            style={{ overflow: "hidden" }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 14,
              }}
            >
              <thead>
                <tr
                  style={{
                    borderBottom: "1px solid var(--border)",
                    textAlign: "left",
                  }}
                >
                  <th style={{ padding: "14px 20px", color: "var(--text-muted)", fontWeight: 600, fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5 }}>
                    Document
                  </th>
                  <th style={{ padding: "14px 20px", color: "var(--text-muted)", fontWeight: 600, fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5 }}>
                    Chunks
                  </th>
                  <th style={{ padding: "14px 20px", color: "var(--text-muted)", fontWeight: 600, fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5 }}>
                    Uploaded
                  </th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr
                    key={doc.document_id}
                    style={{
                      borderBottom: "1px solid var(--border)",
                      transition: "background 0.15s",
                    }}
                  >
                    <td style={{ padding: "14px 20px", color: "var(--text-primary)" }}>
                      📄 {doc.filename}
                    </td>
                    <td style={{ padding: "14px 20px", color: "var(--text-secondary)" }}>
                      {doc.num_chunks}
                    </td>
                    <td style={{ padding: "14px 20px", color: "var(--text-muted)", fontSize: 13 }}>
                      {new Date(doc.uploaded_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
