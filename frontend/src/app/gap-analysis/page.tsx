"use client";

import { useState } from "react";
import { analyzeGap, GapAnalysisResponse, GapItem } from "@/lib/api";

const STATUS_CONFIG: Record<string, { label: string; badge: string; color: string }> = {
    compliant: { label: "Compliant", badge: "badge-success", color: "var(--success)" },
    partial: { label: "Partial", badge: "badge-warning", color: "var(--warning)" },
    non_compliant: { label: "Non-Compliant", badge: "badge-error", color: "var(--error)" },
    missing: { label: "Missing", badge: "badge-error", color: "var(--error)" },
};

const SEVERITY_ICON: Record<string, string> = {
    high: "🔴",
    medium: "🟡",
    low: "🟢",
};

export default function GapAnalysisPage() {
    const [policyText, setPolicyText] = useState("");
    const [regulationFilter, setRegulationFilter] = useState("");
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<GapAnalysisResponse | null>(null);
    const [error, setError] = useState("");

    const handleAnalyze = async () => {
        if (!policyText.trim()) return;
        setError("");
        setResult(null);
        setLoading(true);
        try {
            const res = await analyzeGap(policyText, regulationFilter || undefined);
            setResult(res);
        } catch (err: unknown) {
            const errorMessage = err instanceof Error ? err.message : "Analysis failed";
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const scoreColor =
        result && result.overall_score >= 80
            ? "var(--success)"
            : result && result.overall_score >= 50
                ? "var(--warning)"
                : "var(--error)";

    return (
        <div className="page-container">
            <div className="animate-fade-in" style={{ marginBottom: 32 }}>
                <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>
                    🔍 Compliance Gap Analysis
                </h1>
                <p style={{ color: "var(--text-secondary)", maxWidth: 600 }}>
                    Paste your policy, SOP, or controls text below. The agent will compare
                    it against indexed regulations and identify compliance gaps.
                </p>
            </div>

            {/* Input form */}
            <div
                className="glass-card animate-fade-in"
                style={{
                    padding: 24,
                    marginBottom: 24,
                    animationDelay: "0.1s",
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
                        Policy / SOP Text
                    </label>
                    <textarea
                        className="input"
                        placeholder="Paste your organization's policy or standard operating procedure text here…"
                        value={policyText}
                        onChange={(e) => setPolicyText(e.target.value)}
                        style={{ minHeight: 200 }}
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
                            placeholder="e.g. GDPR, HIPAA"
                            value={regulationFilter}
                            onChange={(e) => setRegulationFilter(e.target.value)}
                        />
                    </div>
                    <button
                        className="btn btn-primary"
                        onClick={handleAnalyze}
                        disabled={loading || !policyText.trim()}
                        style={{ height: 44, padding: "0 28px" }}
                    >
                        {loading ? (
                            <>
                                <div className="spinner" style={{ borderTopColor: "white" }} />
                                Analyzing…
                            </>
                        ) : (
                            "🔍 Run Analysis"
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

            {/* Results */}
            {result && (
                <div className="animate-fade-in">
                    {/* Score banner */}
                    <div
                        className="glass-card"
                        style={{
                            padding: 28,
                            marginBottom: 24,
                            display: "flex",
                            alignItems: "center",
                            gap: 32,
                        }}
                    >
                        {/* Score ring */}
                        <div
                            style={{
                                width: 100,
                                height: 100,
                                borderRadius: "50%",
                                border: `4px solid ${scoreColor}`,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexDirection: "column",
                                flexShrink: 0,
                                boxShadow: `0 0 20px ${scoreColor}33`,
                            }}
                        >
                            <div
                                style={{
                                    fontSize: 28,
                                    fontWeight: 800,
                                    color: scoreColor,
                                }}
                            >
                                {result.overall_score.toFixed(0)}
                            </div>
                            <div
                                style={{
                                    fontSize: 10,
                                    color: "var(--text-muted)",
                                    textTransform: "uppercase",
                                    letterSpacing: 1,
                                }}
                            >
                                Score
                            </div>
                        </div>
                        <div>
                            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>
                                Analysis Summary
                            </h2>
                            <p
                                style={{
                                    color: "var(--text-secondary)",
                                    lineHeight: 1.7,
                                    fontSize: 14,
                                }}
                            >
                                {result.summary}
                            </p>
                        </div>
                    </div>

                    {/* Gap items */}
                    {result.gaps.length > 0 && (
                        <div>
                            <h2
                                style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}
                            >
                                Gap Details ({result.gaps.length})
                            </h2>
                            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                                {result.gaps.map((gap: GapItem, i: number) => {
                                    const cfg = STATUS_CONFIG[gap.status] || STATUS_CONFIG.missing;
                                    return (
                                        <div
                                            key={i}
                                            className="glass-card animate-fade-in"
                                            style={{
                                                padding: 20,
                                                borderLeft: `4px solid ${cfg.color}`,
                                                animationDelay: `${i * 0.05}s`,
                                                animationFillMode: "backwards",
                                            }}
                                        >
                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    marginBottom: 10,
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        gap: 10,
                                                    }}
                                                >
                                                    <span className={`badge ${cfg.badge}`}>
                                                        {cfg.label}
                                                    </span>
                                                    <span style={{ fontSize: 15, fontWeight: 600 }}>
                                                        {gap.area}
                                                    </span>
                                                </div>
                                                <span style={{ fontSize: 14 }}>
                                                    {SEVERITY_ICON[gap.severity] || "⚪"}{" "}
                                                    <span
                                                        style={{
                                                            fontSize: 12,
                                                            color: "var(--text-muted)",
                                                            textTransform: "uppercase",
                                                        }}
                                                    >
                                                        {gap.severity}
                                                    </span>
                                                </span>
                                            </div>
                                            <p
                                                style={{
                                                    fontSize: 14,
                                                    color: "var(--text-secondary)",
                                                    lineHeight: 1.6,
                                                    marginBottom: 10,
                                                }}
                                            >
                                                {gap.detail}
                                            </p>
                                            <div
                                                style={{
                                                    fontSize: 12,
                                                    color: "var(--text-muted)",
                                                    marginBottom: 8,
                                                }}
                                            >
                                                📎 <strong>Regulation:</strong> {gap.regulation_reference}
                                            </div>
                                            <div
                                                style={{
                                                    padding: "10px 14px",
                                                    background: "rgba(99,102,241,0.06)",
                                                    borderRadius: "var(--radius-sm)",
                                                    fontSize: 13,
                                                    color: "var(--primary-light)",
                                                    lineHeight: 1.6,
                                                }}
                                            >
                                                💡 <strong>Recommendation:</strong> {gap.recommendation}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
