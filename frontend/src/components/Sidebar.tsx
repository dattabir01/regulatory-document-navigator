"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const NAV_ITEMS = [
    { href: "/", label: "Dashboard", icon: "📊" },
    { href: "/chat", label: "Chat", icon: "💬" },
    { href: "/upload", label: "Upload", icon: "📄" },
    { href: "/gap-analysis", label: "Gap Analysis", icon: "🔍" },
    { href: "/draft", label: "Drafts", icon: "✍️" },
];

export default function Sidebar() {
    const pathname = usePathname();
    const [collapsed, setCollapsed] = useState(false);

    return (
        <aside
            style={{
                width: collapsed ? 72 : 260,
                minHeight: "100vh",
                background: "var(--bg-card)",
                borderRight: "1px solid var(--border)",
                display: "flex",
                flexDirection: "column",
                transition: "width 0.3s cubic-bezier(0.4,0,0.2,1)",
                position: "fixed",
                top: 0,
                left: 0,
                zIndex: 50,
            }}
        >
            {/* Logo area */}
            <div
                style={{
                    padding: collapsed ? "24px 12px" : "24px 20px",
                    borderBottom: "1px solid var(--border)",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                }}
            >
                <div
                    style={{
                        width: 36,
                        height: 36,
                        borderRadius: "var(--radius-sm)",
                        background: "linear-gradient(135deg, var(--primary), var(--accent))",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 18,
                        fontWeight: 800,
                        color: "white",
                        flexShrink: 0,
                    }}
                >
                    R
                </div>
                {!collapsed && (
                    <div style={{ overflow: "hidden" }}>
                        <div
                            style={{
                                fontSize: 15,
                                fontWeight: 700,
                                color: "var(--text-primary)",
                                whiteSpace: "nowrap",
                            }}
                        >
                            RDN
                        </div>
                        <div
                            style={{
                                fontSize: 11,
                                color: "var(--text-muted)",
                                whiteSpace: "nowrap",
                            }}
                        >
                            Regulatory Navigator
                        </div>
                    </div>
                )}
            </div>

            {/* Navigation */}
            <nav style={{ flex: 1, padding: "16px 8px" }}>
                {NAV_ITEMS.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 12,
                                padding: collapsed ? "12px 16px" : "10px 16px",
                                marginBottom: 4,
                                borderRadius: "var(--radius-sm)",
                                textDecoration: "none",
                                fontSize: 14,
                                fontWeight: isActive ? 600 : 400,
                                color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
                                background: isActive
                                    ? "linear-gradient(135deg, rgba(99,102,241,0.15), rgba(6,182,212,0.08))"
                                    : "transparent",
                                border: isActive ? "1px solid var(--border-active)" : "1px solid transparent",
                                transition: "all 0.2s ease",
                                justifyContent: collapsed ? "center" : "flex-start",
                            }}
                        >
                            <span style={{ fontSize: 18 }}>{item.icon}</span>
                            {!collapsed && item.label}
                        </Link>
                    );
                })}
            </nav>

            {/* Collapse toggle */}
            <button
                onClick={() => setCollapsed(!collapsed)}
                style={{
                    margin: "16px 8px",
                    padding: "10px",
                    background: "var(--bg-elevated)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-sm)",
                    color: "var(--text-secondary)",
                    cursor: "pointer",
                    fontSize: 14,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "all 0.2s ease",
                }}
            >
                {collapsed ? "→" : "← Collapse"}
            </button>
        </aside>
    );
}
