"use client";

import { useState } from "react";
import { generateDraft, DraftResponse, Citation } from "@/lib/api";

const DRAFT_TYPES = [
    { value: "audit_response", label: "Audit Response", icon: "📋" },
    { value: "compliance_report", label: "Compliance Report", icon: "📊" },
    { value: "remediation_plan", label: "Remediation Plan", icon: "🛠️" },
];

export default function DraftPage() {
    const [prompt, setPrompt] = useState("");
    const [draftType, setDraftType] = useState("audit_response");
    const [regulationFilter, setRegulationFilter] = useState("");
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<DraftResponse | null>(null);
    const [error, setError] = useState("");

    const handleGenerate = async () => {
        if (!prompt.trim()) return;
        setError("");
        setResult(null);
        setLoading(true);
        try {
            const res = await generateDraft(prompt, draftType, regulationFilter || undefined);
            setResult(res);
        } catch (err: unknown) {
            const errorMessage = err instanceof Error ? err.message : "Generation failed";
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleCopy = () => {
        if (result) {
            navigator.clipboard.writeText(result.draft);
        }
    };

    return (
        <div className="page-container">
            <div className="animate-fade-in" style={{ marginBottom: 32 }}>
                <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>
                    ✍️ Draft Generator
                </h1>
                <p style={{ color: "var(--text-secondary)", maxWidth: 600 }}>
                    Generate audit responses, compliance reports, and remediation plans —
                    all backed by your indexed regulations.
                </p>
            </div>

            {/* Draft type selector */}
            <div
                className="animate-fade-in"
                style={{
                    display: "flex",
                    gap: 12,
                    marginBottom: 24,
                    animationDelay: "0.1s",
                    animationFillMode: "backwards",
                }}
            >
                {DRAFT_TYPES.map((dt) => (
                    <button
                        key={dt.value}
                        className={`btn ${draftType === dt.value ? "btn-primary" : "btn-secondary"
                            }`}
                        onClick={() => setDraftType(dt.value)}
                        style={{
                            padding: "12px 20px",
                            fontSize: 14,
                        }}
                    >
                        {dt.icon} {dt.label}
                    </button>
                ))}
            </div>

            {/* Input form */}
            <div
                className="glass-card animate-fade-in"
                style={{
                    padding: 24,
                    marginBottom: 24,
                    animationDelay: "0.2s",
                    animationFillMode: "backwards",
                }}
            >
                <div style={{ marginBottom: 16 }}>
                    <label
                        style={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: "var(--text-secondary)",
                            display: "block",
                            marginBottom: 8,
                        }}
                    >
                        Instructions / Prompt
                    </label>
                    <textarea
                        className="input"
                        placeholder={
                            draftType === "audit_response"
                                ? "Describe the audit requirement or RFI question you need to respond to…"
                                : draftType === "compliance_report"
                                    ? "Describe the compliance area or regulation you need a report on…"
                                    : "Describe the compliance gap or risk area requiring a remediation plan…"
                        }
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        style={{ minHeight: 160 }}
                    />
                </div>
                <div
                    style={{
                        display: "flex",
                        gap: 12,
                        alignItems: "flex-end",
                        flexWrap: "wrap",
                    }}
                >
                    <div>
                        <label
                            style={{
                                fontSize: 13,
                                fontWeight: 600,
                                color: "var(--text-secondary)",
                                display: "block",
                                marginBottom: 8,
                            }}
                        >
                            Regulation Filter (optional)
                        </label>
                        <input
                            className="input"
                            style={{ width: 200 }}
                            placeholder="e.g. GDPR"
                            value={regulationFilter}
                            onChange={(e) => setRegulationFilter(e.target.value)}
                        />
                    </div>
                    <button
                        className="btn btn-primary"
                        onClick={handleGenerate}
                        disabled={loading || !prompt.trim()}
                        style={{ height: 44, padding: "0 28px" }}
                    >
                        {loading ? (
                            <>
                                <div className="spinner" style={{ borderTopColor: "white" }} />
                                Generating…
                            </>
                        ) : (
                            "✍️ Generate Draft"
                        )}
                    </button>
                </div>
            </div>

            {/* Error */}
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

            {/* Result */}
            {result && (
                <div className="animate-fade-in">
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 16,
                        }}
                    >
                        <h2 style={{ fontSize: 18, fontWeight: 700 }}>
                            Generated{" "}
                            {DRAFT_TYPES.find((d) => d.value === draftType)?.label}
                        </h2>
                        <button
                            className="btn btn-secondary"
                            onClick={handleCopy}
                            style={{ fontSize: 13 }}
                        >
                            📋 Copy to Clipboard
                        </button>
                    </div>
                    <div
                        className="glass-card prose"
                        style={{
                            padding: 28,
                            whiteSpace: "pre-wrap",
                            lineHeight: 1.8,
                            fontSize: 14,
                            color: "var(--text-secondary)",
                        }}
                    >
                        {result.draft}
                    </div>

                    {/* Citations */}
                    {result.citations.length > 0 && (
                        <div style={{ marginTop: 24 }}>
                            <h3
                                style={{
                                    fontSize: 15,
                                    fontWeight: 700,
                                    marginBottom: 12,
                                    color: "var(--text-primary)",
                                }}
                            >
                                📎 Sources Referenced ({result.citations.length})
                            </h3>
                            <div
                                style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 8,
                                }}
                            >
                                {result.citations.map((c: Citation, i: number) => (
                                    <div
                                        key={i}
                                        className="glass-card"
                                        style={{
                                            padding: "12px 16px",
                                            borderLeft: "3px solid var(--primary)",
                                            fontSize: 13,
                                        }}
                                    >
                                        <div
                                            style={{
                                                fontWeight: 600,
                                                color: "var(--primary-light)",
                                                marginBottom: 4,
                                            }}
                                        >
                                            {c.document}
                                            {c.page && ` — Page ${c.page}`}
                                            <span
                                                style={{
                                                    marginLeft: 8,
                                                    color: "var(--text-muted)",
                                                    fontWeight: 400,
                                                }}
                                            >
                                                ({(c.score * 100).toFixed(0)}% match)
                                            </span>
                                        </div>
                                        <div
                                            style={{
                                                color: "var(--text-secondary)",
                                                lineHeight: 1.5,
                                            }}
                                        >
                                            {c.chunk_text}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
