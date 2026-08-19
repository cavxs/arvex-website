"use client";
import React, { useState, useEffect } from "react";

interface MessageItem {
  id: string;
  text: string;
  email?: string;
  sender: string;
  timestamp: string;
  read: boolean;
}

export default function DashboardMessages() {
  const [password, setPassword] = useState("");
  const [inputPass, setInputPass] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState("");
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Check saved session password on mount
  useEffect(() => {
    const saved = sessionStorage.getItem("arvex_admin_pass");
    if (saved) {
      setPassword(saved);
      fetchMessages(saved);
    }
  }, []);

  const fetchMessages = async (passToUse: string) => {
    setIsLoading(true);
    setAuthError("");
    try {
      const res = await fetch(`/api/messages?password=${encodeURIComponent(passToUse)}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setMessages(data.messages || []);
        setIsAuthenticated(true);
        sessionStorage.setItem("arvex_admin_pass", passToUse);
      } else {
        setAuthError(data.error || "Invalid password. Access denied.");
        setIsAuthenticated(false);
      }
    } catch (err: any) {
      setAuthError("Failed to connect to messages server.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputPass.trim()) return;
    setPassword(inputPass.trim());
    fetchMessages(inputPass.trim());
  };

  const handleLogout = () => {
    sessionStorage.removeItem("arvex_admin_pass");
    setPassword("");
    setInputPass("");
    setIsAuthenticated(false);
    setMessages([]);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this message?")) return;
    try {
      const res = await fetch(
        `/api/messages?id=${encodeURIComponent(id)}&password=${encodeURIComponent(password)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== id));
      }
    } catch (err) {
      alert("Failed to delete message.");
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredMessages = messages.filter((m) => {
    const q = searchQuery.toLowerCase();
    return (
      m.text.toLowerCase().includes(q) ||
      (m.email && m.email.toLowerCase().includes(q))
    );
  });

  const totalWithEmail = messages.filter((m) => Boolean(m.email)).length;

  // ─── 1. LOGIN SCREEN ───────────────────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 50% 30%, #0d1322 0%, #030712 100%)",
          color: "#ffffff",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          padding: "20px",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "420px",
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            borderRadius: "24px",
            padding: "36px 32px",
            boxShadow: "0 25px 60px rgba(0, 0, 0, 0.8), 0 0 40px rgba(56, 189, 248, 0.15)",
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              margin: "0 auto 16px auto",
              boxShadow: "0 8px 24px rgba(2, 132, 199, 0.4)",
            }}
          >
            🔒
          </div>

          <h1 style={{ fontSize: "20px", fontWeight: 800, letterSpacing: "0.08em", margin: "0 0 6px 0", textTransform: "uppercase" }}>
            ARVEX OS INBOX
          </h1>
          <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)", margin: "0 0 24px 0" }}>
            Enter your admin key to view incoming visitor inquiries & messages.
          </p>

          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <input
              type="password"
              placeholder="Enter Admin Password..."
              value={inputPass}
              onChange={(e) => setInputPass(e.target.value)}
              style={{
                width: "100%",
                padding: "14px 16px",
                borderRadius: "14px",
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.18)",
                color: "#ffffff",
                fontSize: "14px",
                outline: "none",
                boxSizing: "border-box",
                transition: "border-color 0.2s ease",
              }}
              onFocus={(e) => (e.target.style.borderColor = "#38bdf8")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.18)")}
            />

            {authError && (
              <div style={{ color: "#f43f5e", fontSize: "12px", fontWeight: 600 }}>
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              style={{
                width: "100%",
                padding: "14px",
                borderRadius: "14px",
                background: "linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)",
                color: "#ffffff",
                border: "none",
                fontWeight: 700,
                fontSize: "13px",
                letterSpacing: "0.06em",
                cursor: "pointer",
                boxShadow: "0 8px 24px rgba(2, 132, 199, 0.4)",
                transition: "transform 0.15s ease, opacity 0.15s ease",
              }}
            >
              {isLoading ? "Authenticating..." : "UNLOCK INBOX →"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ─── 2. AUTHENTICATED DASHBOARD SCREEN ─────────────────────────────────────
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#030712",
        color: "#ffffff",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        padding: "32px 24px",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
        {/* Header Bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "28px",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "22px" }}>📬</span>
              <h1 style={{ fontSize: "24px", fontWeight: 800, margin: 0, letterSpacing: "0.04em" }}>
                ARVEX OS MESSAGES
              </h1>
            </div>
            <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "rgba(255,255,255,0.6)" }}>
              Live visitor messages sent directly from the 3D phone interface.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              onClick={() => fetchMessages(password)}
              disabled={isLoading}
              style={{
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.15)",
                color: "#ffffff",
                padding: "8px 16px",
                borderRadius: "12px",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              🔄 {isLoading ? "Refreshing..." : "Refresh"}
            </button>

            <button
              onClick={handleLogout}
              style={{
                background: "rgba(244, 63, 94, 0.15)",
                border: "1px solid rgba(244, 63, 94, 0.3)",
                color: "#f43f5e",
                padding: "8px 16px",
                borderRadius: "12px",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Lock Inbox 🔒
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "16px",
            marginBottom: "24px",
          }}
        >
          <div
            style={{
              background: "rgba(15, 23, 42, 0.6)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "16px",
              padding: "18px 20px",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 700, color: "rgba(255,255,255,0.5)", textTransform: "uppercase" }}>
              TOTAL INQUIRIES
            </div>
            <div style={{ fontSize: "28px", fontWeight: 800, marginTop: "4px", color: "#38bdf8" }}>
              {messages.length}
            </div>
          </div>

          <div
            style={{
              background: "rgba(15, 23, 42, 0.6)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "16px",
              padding: "18px 20px",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 700, color: "rgba(255,255,255,0.5)", textTransform: "uppercase" }}>
              EMAILS CAPTURED
            </div>
            <div style={{ fontSize: "28px", fontWeight: 800, marginTop: "4px", color: "#4ade80" }}>
              {totalWithEmail}
            </div>
          </div>

          <div
            style={{
              background: "rgba(15, 23, 42, 0.6)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "16px",
              padding: "18px 20px",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 700, color: "rgba(255,255,255,0.5)", textTransform: "uppercase" }}>
              SYSTEM STATUS
            </div>
            <div style={{ fontSize: "15px", fontWeight: 700, marginTop: "8px", color: "#a855f7", display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: "#4ade80" }} />
              Live & Listening
            </div>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div style={{ marginBottom: "20px" }}>
          <input
            type="text"
            placeholder="🔍 Search messages by keyword, project details, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              padding: "14px 18px",
              borderRadius: "14px",
              background: "rgba(15, 23, 42, 0.8)",
              border: "1px solid rgba(255,255,255,0.12)",
              color: "#ffffff",
              fontSize: "13px",
              outline: "none",
              boxSizing: "border-box",
            }}
          />
        </div>

        {/* Messages List */}
        {filteredMessages.length === 0 ? (
          <div
            style={{
              background: "rgba(15, 23, 42, 0.4)",
              border: "1px dashed rgba(255,255,255,0.15)",
              borderRadius: "20px",
              padding: "60px 20px",
              textAlign: "center",
              color: "rgba(255,255,255,0.5)",
            }}
          >
            <div style={{ fontSize: "36px", marginBottom: "12px" }}>📭</div>
            <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#ffffff", margin: "0 0 6px 0" }}>
              No messages found
            </h3>
            <p style={{ fontSize: "12px", margin: 0 }}>
              {searchQuery ? "Try refining your search query." : "Messages sent through the Arvex phone will appear here in real-time."}
            </p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {filteredMessages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  background: "rgba(15, 23, 42, 0.75)",
                  backdropFilter: "blur(16px)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "18px",
                  padding: "20px 22px",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  transition: "border-color 0.2s ease",
                }}
              >
                {/* Message Header */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "8px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "4px 10px",
                        borderRadius: "12px",
                        background: msg.email ? "rgba(74, 222, 128, 0.15)" : "rgba(56, 189, 248, 0.15)",
                        color: msg.email ? "#4ade80" : "#38bdf8",
                        border: msg.email ? "1px solid rgba(74, 222, 128, 0.3)" : "1px solid rgba(56, 189, 248, 0.3)",
                      }}
                    >
                      {msg.email ? "📩 Lead / Email Attached" : "💬 Direct Text"}
                    </span>
                    <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.45)" }}>
                      {new Date(msg.timestamp).toLocaleString([], {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>

                  <button
                    onClick={() => handleDelete(msg.id)}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "rgba(244, 63, 94, 0.7)",
                      fontSize: "12px",
                      cursor: "pointer",
                      padding: "4px 8px",
                      borderRadius: "8px",
                    }}
                    title="Delete message"
                  >
                    🗑️ Delete
                  </button>
                </div>

                {/* Message Body Text */}
                <div
                  style={{
                    fontSize: "14px",
                    lineHeight: 1.5,
                    color: "#f8fafc",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                  }}
                >
                  {msg.text}
                </div>

                {/* Email Action Bar if captured */}
                {msg.email && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "10px 14px",
                      background: "rgba(255,255,255,0.04)",
                      borderRadius: "12px",
                      border: "1px solid rgba(255,255,255,0.08)",
                      flexWrap: "wrap",
                    }}
                  >
                    <span style={{ fontSize: "12px", fontWeight: 700, color: "#4ade80" }}>
                      ✉️ {msg.email}
                    </span>

                    <button
                      onClick={() => copyToClipboard(msg.email!, msg.id)}
                      style={{
                        background: "rgba(255,255,255,0.1)",
                        border: "none",
                        color: "#ffffff",
                        fontSize: "11px",
                        fontWeight: 600,
                        padding: "5px 10px",
                        borderRadius: "8px",
                        cursor: "pointer",
                      }}
                    >
                      {copiedId === msg.id ? "✓ Copied!" : "Copy Email"}
                    </button>

                    <a
                      href={`mailto:${msg.email}?subject=Arvex%20OS%20Inquiry%20Response`}
                      style={{
                        background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
                        color: "#ffffff",
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "5px 12px",
                        borderRadius: "8px",
                        textDecoration: "none",
                      }}
                    >
                      Reply via Email ↗
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
