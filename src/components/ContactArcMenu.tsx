"use client";
import React, { useEffect, useState } from "react";

interface ContactItem {
  id: string;
  label: string;
  sublabel: string;
  url: string;
}

const CONTACT_ITEMS: ContactItem[] = [
  {
    id: "email",
    label: "EMAIL",
    sublabel: "coarvex@gmail.com",
    url: "mailto:coarvex@gmail.com",
  },
  // Temporarily removed
  // {
  //   id: "instagram",
  //   label: "INSTAGRAM",
  //   sublabel: "@arv3x.official",
  //   url: "https://instagram.com/arv3x.official",
  // },
  {
    id: "linkedin",
    label: "LINKEDIN",
    sublabel: "ARV3X",
    url: "https://www.linkedin.com/company/arv3x-co/",
  },
  {
    id: "whatsapp",
    label: "WHATSAPP",
    sublabel: "+90 500 000 00",
    url: "https://wa.me/905000000000",
  },
];

export default function ContactArcMenu({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [isDark, setIsDark] = useState<boolean>(false);

  useEffect(() => {
    const handleDarkProgress = (e: Event) => {
      const p = (e as CustomEvent).detail;
      setIsDark(p > 0.05);
    };

    const handleInFooter = (e: Event) => {
      const inFoot = Boolean((e as CustomEvent).detail);
      if (inFoot) {
        setIsDark(false);
      }
    };

    window.addEventListener("dark-progress", handleDarkProgress);
    window.addEventListener("in-footer", handleInFooter);

    if (typeof document !== "undefined") {
      setIsDark(document.documentElement.classList.contains("dark-theme"));
    }

    return () => {
      window.removeEventListener("dark-progress", handleDarkProgress);
      window.removeEventListener("in-footer", handleInFooter);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Lock body scroll when mobile sheet is open
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth <= 768) {
      if (isOpen) {
        document.body.style.overflow = "hidden";
      } else {
        document.body.style.overflow = "";
      }
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Dynamic stark solid monochrome theme colors (Completely borderless & lineless)
  const sheetBg = isDark ? "#ffffff" : "#000000";
  const textColor = isDark ? "#000000" : "#ffffff";
  const subtextColor = isDark ? "rgba(0, 0, 0, 0.45)" : "rgba(255, 255, 255, 0.45)";

  return (
    <>
      {/* ─────────────────────────────────────────────────────────────
          1. BACKDROP OVERLAY
      ───────────────────────────────────────────────────────────── */}
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10000,
            backgroundColor: isDark
              ? "rgba(0, 0, 0, 0.5)"
              : "rgba(0, 0, 0, 0.6)",
            backdropFilter: "blur(4px)",
            WebkitBackdropFilter: "blur(4px)",
            animation: "fadeInBackdrop 0.25s ease forwards",
          }}
        />
      )}

      {/* ─────────────────────────────────────────────────────────────
          2. DESKTOP VIEW: Clean Minimal Dropdown (PC / Laptop)
      ───────────────────────────────────────────────────────────── */}
      <div
        id="contact-arc-menu-desktop"
        className="contact-desktop-panel"
        style={{
          position: "fixed",
          top: "5.5rem",
          right: "3vw",
          width: "220px",
          backgroundColor: sheetBg,
          borderRadius: "16px",
          padding: "16px",
          boxShadow: isDark
            ? "0 20px 40px rgba(0, 0, 0, 0.15)"
            : "0 20px 40px rgba(0, 0, 0, 0.5)",
          zIndex: 10001,
          transform: isOpen
            ? "translateY(0) scale(1)"
            : "translateY(-8px) scale(0.96)",
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? "auto" : "none",
          transition:
            "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease, background-color 0.35s ease",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          fontFamily: "'Inter Custom', -apple-system, sans-serif",
          boxSizing: "border-box",
        }}
      >
        {CONTACT_ITEMS.map((item, idx) => (
          <a
            key={item.id}
            href={item.url}
            target={item.url.startsWith("http") ? "_blank" : undefined}
            rel={
              item.url.startsWith("http") ? "noopener noreferrer" : undefined
            }
            onClick={onClose}
            style={{
              display: "flex",
              flexDirection: "column",
              textDecoration: "none",
              color: textColor,
              transition: "opacity 0.2s ease, transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
              transform: isOpen ? "translateY(0)" : "translateY(8px)",
              opacity: isOpen ? 1 : 0,
              transitionDelay: `${0.04 * idx}s`,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = "0.6";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = "1";
            }}
          >
            <span
              style={{
                fontSize: "0.95rem",
                fontWeight: 900,
                letterSpacing: "-0.01em",
                color: textColor,
              }}
            >
              {item.label}
            </span>
            <span
              style={{
                fontSize: "0.72rem",
                color: subtextColor,
                marginTop: "1px",
              }}
            >
              {item.sublabel}
            </span>
          </a>
        ))}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. MOBILE VIEW: Big 70% Pure Solid Monochrome Lineless Sheet
      ───────────────────────────────────────────────────────────── */}
      <div
        id="contact-bottom-sheet-mobile"
        className="contact-mobile-sheet"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          height: "70vh",
          maxHeight: "70vh",
          backgroundColor: sheetBg,
          borderRadius: "28px 28px 0 0",
          boxShadow: isDark
            ? "0 -10px 40px rgba(0, 0, 0, 0.12)"
            : "0 -15px 50px rgba(0, 0, 0, 0.8)",
          zIndex: 10001,
          transform: isOpen ? "translateY(0%)" : "translateY(100%)",
          transition:
            "transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s ease, background-color 0.35s ease",
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? "auto" : "none",
          display: "flex",
          flexDirection: "column",
          padding: "24px 28px calc(28px + env(safe-area-inset-bottom, 0px)) 28px",
          fontFamily: "'Inter Custom', -apple-system, sans-serif",
          boxSizing: "border-box",
          userSelect: "none",
        }}
      >
        {/* Minimal Close (✕) Row */}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            marginBottom: "8px",
            flexShrink: 0,
          }}
        >
          <button
            onClick={onClose}
            aria-label="Close Contact Sheet"
            style={{
              background: "transparent",
              border: "none",
              color: textColor,
              cursor: "pointer",
              fontSize: "1.5rem",
              fontWeight: 300,
              padding: "4px 8px",
              outline: "none",
              lineHeight: 1,
              transition: "opacity 0.2s ease",
            }}
          >
            ✕
          </button>
        </div>

        {/* 4 Big Animated Links (Lineless & Borderless) */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            justifyContent: "space-evenly",
            minHeight: 0,
          }}
        >
          {CONTACT_ITEMS.map((item, idx) => (
            <a
              key={item.id}
              href={item.url}
              target={item.url.startsWith("http") ? "_blank" : undefined}
              rel={
                item.url.startsWith("http") ? "noopener noreferrer" : undefined
              }
              onClick={onClose}
              className="mobile-contact-link-row"
              style={{
                display: "flex",
                flexDirection: "column",
                textDecoration: "none",
                color: textColor,
                transform: isOpen ? "translateY(0)" : "translateY(32px)",
                opacity: isOpen ? 1 : 0,
                transition:
                  "transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s ease",
                transitionDelay: isOpen ? `${0.06 * (idx + 1)}s` : "0s",
                WebkitTapHighlightColor: "transparent",
              }}
            >
              <span
                style={{
                  fontSize: "clamp(1.8rem, 8vw, 2.5rem)",
                  fontWeight: 900,
                  letterSpacing: "-0.04em",
                  lineHeight: 1.0,
                  color: textColor,
                }}
              >
                {item.label}
              </span>
              <span
                style={{
                  fontSize: "0.88rem",
                  color: subtextColor,
                  fontWeight: 500,
                  marginTop: "3px",
                }}
              >
                {item.sublabel}
              </span>
            </a>
          ))}
        </div>
      </div>

      <style jsx global>{`
        @keyframes fadeInBackdrop {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .contact-desktop-panel {
          display: flex !important;
        }
        .contact-mobile-sheet {
          display: none !important;
        }

        @media (max-width: 768px) {
          .contact-desktop-panel {
            display: none !important;
          }
          .contact-mobile-sheet {
            display: flex !important;
          }

          .mobile-contact-link-row:active {
            opacity: 0.4 !important;
          }
        }
      `}</style>
    </>
  );
}
