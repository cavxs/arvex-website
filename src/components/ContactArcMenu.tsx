"use client";
import React, { useEffect } from "react";

interface ContactItem {
  id: string;
  label: string;
  sublabel: string;
  url: string;
}

const CONTACT_ITEMS: ContactItem[] = [
  {
    id: "email",
    label: "Email",
    sublabel: "arv3x@gmail.com",
    url: "mailto:arv3x@gmail.com",
  },
  {
    id: "instagram",
    label: "Instagram",
    sublabel: "@arv3x.official",
    url: "https://instagram.com",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    sublabel: "ARV3X",
    url: "https://linkedin.com",
  },
  {
    id: "phone",
    label: "Phone",
    sublabel: "+90 500 000 00",
    url: "tel:+9050000000",
  },
];

export default function ContactArcMenu({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Click-outside backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 998,
            backgroundColor: "rgba(0, 0, 0, 0.2)",
            backdropFilter: "blur(2px)",
            WebkitBackdropFilter: "blur(2px)",
          }}
        />
      )}

      {/* Ultra-Minimal Pure Monochrome Menu */}
      <div
        id="contact-arc-menu"
        style={{
          position: "fixed",
          top: "5.5rem",
          right: "3vw",
          width: "240px",
          backgroundColor: "#000000",
          border: "1px solid rgba(255, 255, 255, 0.15)",
          borderRadius: "18px",
          padding: "8px",
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.5), 0 0 1px rgba(255, 255, 255, 0.2)",
          zIndex: 999,
          transform: isOpen ? "translateY(0) scale(1)" : "translateY(-8px) scale(0.96)",
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? "auto" : "none",
          transition: "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease",
          display: "flex",
          flexDirection: "column",
          gap: "2px",
          fontFamily: "'Outfit', 'Inter Custom', system-ui, sans-serif",
          boxSizing: "border-box",
        }}
      >
        {CONTACT_ITEMS.map((item) => (
          <a
            key={item.id}
            href={item.url}
            target={item.url.startsWith("http") ? "_blank" : undefined}
            rel={item.url.startsWith("http") ? "noopener noreferrer" : undefined}
            onClick={onClose}
            className="contact-channel-card"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px 14px",
              borderRadius: "12px",
              textDecoration: "none",
              color: "#ffffff",
              backgroundColor: "transparent",
              transition: "all 0.2s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#ffffff";
              e.currentTarget.style.color = "#000000";
              const sub = e.currentTarget.querySelector(".contact-sublabel") as HTMLElement;
              if (sub) sub.style.color = "rgba(0, 0, 0, 0.6)";
              const arrow = e.currentTarget.querySelector(".contact-arrow") as HTMLElement;
              if (arrow) {
                arrow.style.color = "#000000";
                arrow.style.transform = "translateX(2px)";
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "transparent";
              e.currentTarget.style.color = "#ffffff";
              const sub = e.currentTarget.querySelector(".contact-sublabel") as HTMLElement;
              if (sub) sub.style.color = "rgba(255, 255, 255, 0.45)";
              const arrow = e.currentTarget.querySelector(".contact-arrow") as HTMLElement;
              if (arrow) {
                arrow.style.color = "rgba(255, 255, 255, 0.35)";
                arrow.style.transform = "none";
              }
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "1px" }}>
              <span
                style={{
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  letterSpacing: "-0.01em",
                }}
              >
                {item.label}
              </span>
              <span
                className="contact-sublabel"
                style={{
                  fontSize: "0.68rem",
                  color: "rgba(255, 255, 255, 0.45)",
                  transition: "color 0.2s ease",
                }}
              >
                {item.sublabel}
              </span>
            </div>

            <span
              className="contact-arrow"
              style={{
                fontSize: "0.85rem",
                color: "rgba(255, 255, 255, 0.35)",
                transition: "all 0.2s ease",
                fontWeight: 400,
              }}
            >
              →
            </span>
          </a>
        ))}
      </div>
    </>
  );
}
