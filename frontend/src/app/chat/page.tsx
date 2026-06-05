"use client";

import { useState, useRef, useEffect } from "react";
import { queryRegulations, QueryResponse, Citation } from "@/lib/api";

interface Message {
    role: "user" | "assistant";
    content: string;
    citations?: Citation[];
    trace?: string[];
    timestamp: Date;
}

export default function ChatPage() {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [regulationFilter, setRegulationFilter] = useState("");
    const [showTrace, setShowTrace] = useState<number | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleSend = async () => {
        if (!input.trim() || loading) return;
        const userMsg: Message = {
            role: "user",
            content: input.trim(),
            timestamp: new Date(),
        };
        setMessages((prev) => [...prev, userMsg]);
        setInput("");
        setLoading(true);

        try {
            const res: QueryResponse = await queryRegulations(
                userMsg.content,
                regulationFilter || undefined
            );
            const assistantMsg: Message = {
                role: "assistant",
                content: res.answer,
                citations: res.citations,
                trace: res.reasoning_trace,
                timestamp: new Date(),
            };
            setMessages((prev) => [...prev, assistantMsg]);
        } catch (err: unknown) {
            const errorMessage = err instanceof Error ? err.message : "Unknown error";
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    content: `❌ Error: ${errorMessage}`,
                    timestamp: new Date(),
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            style={{
                height: "100vh",
                display: "flex",
                flexDirection: "column",
            }}
        >
            {/* Header */}
            <div
                style={{
                    padding: "20px 24px",
                    borderBottom: "1px solid var(--border)",
                    background: "var(--bg-glass)",
                    backdropFilter: "blur(12px)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexShrink: 0,
                }}
            >
                <div>
                    <h1 style={{ fontSize: 20, fontWeight: 700 }}>
                        💬 Chat with Regulations
                    </h1>
                    <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>
                        Ask questions and receive cited, regulation-backed answers
                    </p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <label
                        style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}
                    >
                        Filter:
                    </label>
                    <input
                        className="input"
                        style={{ width: 160, padding: "8px 12px", fontSize: 13 }}
                        placeholder="e.g. GDPR"
                        value={regulationFilter}
                        onChange={(e) => setRegulationFilter(e.target.value)}
                    />
                </div>
            </div>

            {/* Messages */}
            <div
                style={{
                    flex: 1,
                    overflowY: "auto",
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 16,
                }}
            >
                {messages.length === 0 && (
                    <div
                        style={{
                            flex: 1,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexDirection: "column",
                            gap: 16,
                        }}
                    >
                        <div
                            style={{
                                width: 80,
                                height: 80,
                                borderRadius: "var(--radius-xl)",
                                background:
                                    "linear-gradient(135deg, var(--primary), var(--accent))",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: 36,
                            }}
                        >
                            📜
                        </div>
                        <h2
                            style={{
                                fontSize: 22,
                                fontWeight: 700,
                                color: "var(--text-primary)",
                            }}
                        >
                            Ask a regulatory question
                        </h2>
                        <p
                            style={{
                                color: "var(--text-muted)",
                                maxWidth: 400,
                                textAlign: "center",
                                lineHeight: 1.6,
                            }}
                        >
                            Try: &quot;What does GDPR say about data minimization?&quot; or
                            &quot;Explain the consent requirements under RBI Master
                            Directions.&quot;
                        </p>
                    </div>
                )}

                {messages.map((msg, i) => (
                    <div
                        key={i}
                        className="animate-fade-in"
                        style={{
                            display: "flex",
                            justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
                            maxWidth: "100%",
                        }}
                    >
                        <div
                            style={{
                                maxWidth: "75%",
                                padding: "16px 20px",
                                borderRadius:
                                    msg.role === "user"
                                        ? "var(--radius-lg) var(--radius-lg) 4px var(--radius-lg)"
                                        : "var(--radius-lg) var(--radius-lg) var(--radius-lg) 4px",
                                background:
                                    msg.role === "user"
                                        ? "linear-gradient(135deg, var(--primary), var(--primary-dark))"
                                        : "var(--bg-card)",
                                border:
                                    msg.role === "assistant"
                                        ? "1px solid var(--border)"
                                        : "none",
                                boxShadow: "var(--shadow-sm)",
                            }}
                        >
                            <div
                                className="prose"
                                style={{
                                    fontSize: 14,
                                    lineHeight: 1.7,
                                    whiteSpace: "pre-wrap",
                                    color:
                                        msg.role === "user"
                                            ? "white"
                                            : "var(--text-primary)",
                                }}
                            >
                                {msg.content}
                            </div>

                            {/* Citations */}
                            {msg.citations && msg.citations.length > 0 && (
                                <div
                                    style={{
                                        marginTop: 14,
                                        paddingTop: 12,
                                        borderTop: "1px solid var(--border)",
                                    }}
                                >
                                    <div
                                        style={{
                                            fontSize: 11,
                                            fontWeight: 700,
                                            color: "var(--text-muted)",
                                            textTransform: "uppercase",
                                            letterSpacing: 0.8,
                                            marginBottom: 8,
                                        }}
                                    >
                                        Citations
                                    </div>
                                    {msg.citations.map((c, ci) => (
                                        <div
                                            key={ci}
                                            style={{
                                                padding: "8px 12px",
                                                marginBottom: 6,
                                                background: "rgba(99,102,241,0.06)",
                                                borderRadius: "var(--radius-sm)",
                                                borderLeft: "3px solid var(--primary)",
                                                fontSize: 12,
                                            }}
                                        >
                                            <div style={{ fontWeight: 600, color: "var(--primary-light)", marginBottom: 4 }}>
                                                📎 {c.document}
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
                            )}

                            {/* Reasoning trace */}
                            {msg.trace && msg.trace.length > 0 && (
                                <div style={{ marginTop: 8 }}>
                                    <button
                                        onClick={() =>
                                            setShowTrace(showTrace === i ? null : i)
                                        }
                                        style={{
                                            fontSize: 12,
                                            color: "var(--accent)",
                                            background: "none",
                                            border: "none",
                                            cursor: "pointer",
                                            fontWeight: 600,
                                            fontFamily: "inherit",
                                        }}
                                    >
                                        {showTrace === i
                                            ? "▾ Hide reasoning trace"
                                            : "▸ Show reasoning trace"}
                                    </button>
                                    {showTrace === i && (
                                        <div
                                            className="animate-slide-in"
                                            style={{
                                                marginTop: 8,
                                                padding: 12,
                                                background: "var(--bg-elevated)",
                                                borderRadius: "var(--radius-sm)",
                                                fontSize: 12,
                                                color: "var(--text-muted)",
                                                lineHeight: 1.8,
                                            }}
                                        >
                                            {msg.trace.map((t, ti) => (
                                                <div key={ti}>{t}</div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            <div
                                style={{
                                    fontSize: 11,
                                    color:
                                        msg.role === "user"
                                            ? "rgba(255,255,255,0.5)"
                                            : "var(--text-muted)",
                                    marginTop: 8,
                                }}
                            >
                                {msg.timestamp.toLocaleTimeString()}
                            </div>
                        </div>
                    </div>
                ))}

                {loading && (
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            padding: "16px 20px",
                            background: "var(--bg-card)",
                            borderRadius: "var(--radius-lg)",
                            border: "1px solid var(--border)",
                            maxWidth: "75%",
                        }}
                        className="animate-pulse-glow"
                    >
                        <div className="spinner" />
                        <span style={{ fontSize: 14, color: "var(--text-secondary)" }}>
                            Reasoning through regulations…
                        </span>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Input bar */}
            <div
                style={{
                    padding: "16px 24px",
                    borderTop: "1px solid var(--border)",
                    background: "var(--bg-glass)",
                    backdropFilter: "blur(12px)",
                    flexShrink: 0,
                }}
            >
                <div
                    style={{
                        display: "flex",
                        gap: 12,
                        maxWidth: 900,
                        margin: "0 auto",
                    }}
                >
                    <input
                        className="input"
                        placeholder="Ask a regulatory question…"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
                        style={{ flex: 1 }}
                        disabled={loading}
                    />
                    <button
                        className="btn btn-primary"
                        onClick={handleSend}
                        disabled={loading || !input.trim()}
                        style={{ padding: "12px 24px" }}
                    >
                        {loading ? (
                            <div className="spinner" style={{ borderTopColor: "white" }} />
                        ) : (
                            "Send"
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
