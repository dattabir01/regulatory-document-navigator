import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";

export const metadata: Metadata = {
  title: "Regulatory Document Navigator — Agentic AI Compliance",
  description:
    "Chat with regulations, perform compliance gap analyses, and generate audit-ready drafts using agentic AI.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div style={{ display: "flex", minHeight: "100vh" }}>
          <Sidebar />
          <main
            style={{
              flex: 1,
              marginLeft: 260,
              transition: "margin-left 0.3s ease",
              minHeight: "100vh",
              background:
                "radial-gradient(ellipse at 20% 0%, rgba(99,102,241,0.06) 0%, transparent 50%), " +
                "radial-gradient(ellipse at 80% 100%, rgba(6,182,212,0.04) 0%, transparent 50%), " +
                "var(--bg-base)",
            }}
          >
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
