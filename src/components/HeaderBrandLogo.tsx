"use client";

import { useEffect, useState } from "react";

export default function HeaderBrandLogo() {
  const [mounted, setMounted] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [inFooter, setInFooter] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setMounted(true);
    const handleDarkProgress = (e: Event) => {
      const p = (e as CustomEvent).detail;
      setIsDark(p > 0.5);
    };
    const handleInFooter = (e: Event) => {
      setInFooter(Boolean((e as CustomEvent).detail));
    };
    const handleLoaderComplete = () => {
      setVisible(true);
    };

    window.addEventListener("dark-progress", handleDarkProgress);
    window.addEventListener("in-footer", handleInFooter);
    window.addEventListener("loader-complete", handleLoaderComplete);

    return () => {
      window.removeEventListener("dark-progress", handleDarkProgress);
      window.removeEventListener("in-footer", handleInFooter);
      window.removeEventListener("loader-complete", handleLoaderComplete);
    };
  }, []);

  const isVisible = mounted && visible && !inFooter;
  const isDarkCurrent = mounted ? isDark : false;

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      const lenis = (window as any).lenis;
      if (lenis) {
        lenis.scrollTo(0, { duration: 1.2 });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  };

  const buttonBg = isDarkCurrent ? "#ffffff" : "#000000";
  const buttonTextColor = isDarkCurrent ? "#000000" : "#ffffff";
  const buttonBorder = isDarkCurrent
    ? "1px solid #ffffff"
    : "1px solid #000000";
  const buttonShadow = isDarkCurrent
    ? "0 8px 25px rgba(255, 255, 255, 0.2)"
    : "0 8px 25px rgba(0, 0, 0, 0.25)";

  return (
    <div
      className="header-brand-nav"
      style={{
        position: "fixed",
        top: "2.5rem",
        left: "3vw",
        zIndex: 1000,
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "translateY(0)" : "translateY(-15px)",
        pointerEvents: isVisible ? "auto" : "none",
        transition:
          "opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      <button
        onClick={scrollToTop}
        aria-label="ARV3X Logo - Scroll to Top"
        style={{
          background: buttonBg,
          border: buttonBorder,
          borderRadius: "30px",
          height: "42px",
          padding: "0 14px",
          color: buttonTextColor,
          cursor: "pointer",
          boxShadow: buttonShadow,
          transition: "all 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
          outline: "none",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = "translateY(-2px) scale(1.03)";
          if (isDarkCurrent) {
            e.currentTarget.style.background = "#e6e6e6";
          } else {
            e.currentTarget.style.background = "#1a1a1a";
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = "none";
          e.currentTarget.style.background = buttonBg;
        }}
      >
        {/* Flipped E Logo Icon (Matching icon.svg) */}
        <svg
          width="18"
          height="18"
          viewBox="0 0 512 512"
          style={{ display: "block" }}
        >
          <path
            d="M 116 116 H 396 V 396 H 116 V 328 H 316 V 290 H 172 V 222 H 316 V 184 H 116 Z"
            fill="currentColor"
          />
        </svg>
        <span
          className="header-brand-text"
          style={{
            fontSize: "0.75rem",
            fontWeight: 800,
            letterSpacing: "0.16em",
            fontFamily: "'Inter Custom', -apple-system, sans-serif",
            textTransform: "uppercase",
          }}
        >
          ARV3X
        </span>
      </button>

      <style jsx global>{`
        @media (max-width: 768px) {
          .header-brand-nav {
            top: 1.5rem !important;
            left: 4vw !important;
          }
          .header-brand-text {
            display: none !important;
          }
          .header-brand-nav button {
            width: 42px !important;
            padding: 0 !important;
            justify-content: center !important;
          }
        }
      `}</style>
    </div>
  );
}
