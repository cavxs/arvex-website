"use client";
import { useState, useEffect, useRef } from "react";
import SmoothScroll from "@/components/SmoothScroll";
import Loader from "@/components/Loader";
import Canvas3D from "@/components/Canvas3D";
import { Hero, Works, Apps, Footer } from "@/components/Sections";
import { Algorithms } from "@/components/Algorithms";
import TeamSection from "@/components/TeamPage";
import ScrollTimelineBar from "@/components/ScrollTimelineBar";
import ScrollDownMouse from "@/components/ScrollDownMouse";
import HeaderBrandLogo from "@/components/HeaderBrandLogo";
import ContactArcMenu from "@/components/ContactArcMenu";
import { MatrixBinaryCanvas } from "@/components/MatrixBinaryCanvas";
import gsap from "gsap";
import ScrollTrigger from "gsap/dist/ScrollTrigger";
import { SITE_CONFIG } from "@/config/site";

import { useIsMobilePhone } from "@/hooks/useIsMobilePhone";

const ContactButton = ({
  isOpen,
  onToggle,
}: {
  isOpen: boolean;
  onToggle: () => void;
}) => {
  const isMobileClient = useIsMobilePhone();
  const [mounted, setMounted] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [inFooter, setInFooter] = useState(false);
  const [inApps, setInApps] = useState(false);
  const [visible, setVisible] = useState(false);

  const inAlgorithmsRef = useRef(false);

  useEffect(() => {
    setMounted(true);

    const handleDarkProgress = (e: Event) => {
      const p = (e as CustomEvent).detail;
      setIsDark(p > 0.5);
      // Immediately transform as soon as the black background starts sliding in from Works into Apps
      if (p > 0.05 && !inAlgorithmsRef.current) {
        setInApps(true);
      } else if (p <= 0.05) {
        setInApps(false);
      }
    };
    const handleInFooter = (e: Event) => {
      setInFooter(Boolean((e as CustomEvent).detail));
    };
    const handleAppsVisibility = (e: Event) => {
      const active = Boolean((e as CustomEvent).detail);
      if (!active && inAlgorithmsRef.current) {
        setInApps(false);
      } else if (active) {
        inAlgorithmsRef.current = false;
        setInApps(true);
      }
    };
    const handleMatrixProgress = (e: Event) => {
      const p = (e as CustomEvent).detail;
      if (p > 0.01) {
        inAlgorithmsRef.current = true;
        setInApps(false);
      }
    };
    const handleTeamParticles = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail && detail.active) {
        inAlgorithmsRef.current = true;
        setInApps(false);
      }
    };
    const handleLoaderComplete = () => {
      setVisible(true);
    };

    window.addEventListener("dark-progress", handleDarkProgress);
    window.addEventListener("in-footer", handleInFooter);
    window.addEventListener("apps-visibility", handleAppsVisibility);
    window.addEventListener("matrix-progress", handleMatrixProgress);
    window.addEventListener("team-particles", handleTeamParticles);
    window.addEventListener("loader-complete", handleLoaderComplete);

    return () => {
      window.removeEventListener("dark-progress", handleDarkProgress);
      window.removeEventListener("in-footer", handleInFooter);
      window.removeEventListener("apps-visibility", handleAppsVisibility);
      window.removeEventListener("matrix-progress", handleMatrixProgress);
      window.removeEventListener("team-particles", handleTeamParticles);
      window.removeEventListener("loader-complete", handleLoaderComplete);
    };
  }, []);

  const isDarkCurrent = mounted ? isDark : false;
  const inFooterCurrent = mounted ? inFooter : false;
  const isMobile = mounted ? isMobileClient : false;
  const isIconMode = isMobile;

  const buttonBg = isDarkCurrent ? "#ffffff" : "#000000";
  const buttonTextColor = isDarkCurrent ? "#000000" : "#ffffff";
  const buttonBorder = isDarkCurrent
    ? "1px solid #ffffff"
    : "1px solid #000000";
  const buttonShadow = isDarkCurrent
    ? "0 8px 25px rgba(255, 255, 255, 0.25)"
    : "0 8px 25px rgba(0, 0, 0, 0.3)";

  const isVisible = mounted && visible && !inFooterCurrent;

  return (
    <div
      className="header-nav"
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "translateY(0)" : "translateY(-15px)",
        pointerEvents: isVisible ? "auto" : "none",
        transition:
          "opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      <button
        onClick={onToggle}
        aria-label="Contact Us"
        className={`contact-nav-btn ${isIconMode ? "is-icon-mode" : ""}`}
        style={{
          background: buttonBg,
          border: buttonBorder,
          borderRadius: isIconMode ? "50%" : "30px",
          width: isIconMode ? "42px" : "auto",
          height: isIconMode ? "42px" : "auto",
          padding: isIconMode ? "0" : undefined,
          color: buttonTextColor,
          fontSize: "0.75rem",
          fontWeight: 800,
          letterSpacing: "0.18em",
          fontFamily: "'Inter Custom', sans-serif",
          textTransform: "uppercase",
          cursor: "pointer",
          boxShadow: buttonShadow,
          transition: "all 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
          outline: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: isIconMode ? "0" : "8px",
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
        {isIconMode ? (
          isOpen ? (
            <span style={{ fontSize: "1rem", lineHeight: 1 }}>✕</span>
          ) : (
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect width="20" height="16" x="2" y="4" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
          )
        ) : (
          <>
            <span>CONTACT US</span>
            <span
              style={{
                fontSize: "0.9em",
                display: "inline-block",
                transform: isOpen ? "rotate(90deg)" : "none",
                transition: "transform 0.3s ease",
              }}
            >
              {isOpen ? "✕" : "→"}
            </span>
          </>
        )}
      </button>
    </div>
  );
};

export default function Home() {
  const [canvasReady, setCanvasReady] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const bgWebsiteRef = useRef<HTMLDivElement>(null);
  const bgAppsRef = useRef<HTMLDivElement>(null);
  const bgAlgoArvexRef = useRef<HTMLHeadingElement>(null);
  const textRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "manual";
      }
      window.scrollTo(0, 0);
    }
  }, []);

  const handleLoaderComplete = () => {
    if (typeof window !== "undefined") {
      window.scrollTo(0, 0);
      if ((window as any).lenis) {
        (window as any).lenis.scrollTo(0, { immediate: true });
      }
    }
  };

  useEffect(() => {
    const handleCanvasReady = () => {
      ScrollTrigger.refresh();
      setCanvasReady(true);
    };
    const handleInFooter = (e: Event) => {
      const inFooter = Boolean((e as CustomEvent).detail);
      if (inFooter) {
        setIsContactOpen(false);
      }
    };
    window.addEventListener("canvas-ready", handleCanvasReady);
    window.addEventListener("in-footer", handleInFooter);
    return () => {
      window.removeEventListener("canvas-ready", handleCanvasReady);
      window.removeEventListener("in-footer", handleInFooter);
    };
  }, []);

  const cancelPrevScramble = useRef<(() => void) | null>(null);

  useEffect(() => {
    const GLYPHS = "!@#$%^&*()_+{}|:<>?-=[]\\;',./ABCDEFGH0123456789";
    const scrambleText = (
      element: HTMLElement,
      targetText: string,
      durationMs = 500,
    ) => {
      const startTime = performance.now();
      const length = targetText.length;
      let animId: number;

      const animate = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1.0, elapsed / durationMs);
        const resolvedCount = Math.floor(progress * length);

        let result = "";
        for (let i = 0; i < length; i++) {
          if (i < resolvedCount) {
            result += targetText[i];
          } else {
            if (targetText[i] === " ") {
              result += " ";
            } else {
              const charIndex = Math.floor(Math.random() * GLYPHS.length);
              result += GLYPHS[charIndex];
            }
          }
        }

        element.textContent = result;

        if (progress < 1.0) {
          animId = requestAnimationFrame(animate);
        } else {
          element.textContent = targetText;
        }
      };

      animId = requestAnimationFrame(animate);
      return () => cancelAnimationFrame(animId);
    };

    const handleActiveWebsite = (e: Event) => {
      const item = (e as CustomEvent).detail;
      const title = item ? item.title : SITE_CONFIG.hero.finalWord;

      if (textRef.current && textRef.current.textContent !== title) {
        if (cancelPrevScramble.current) {
          cancelPrevScramble.current();
        }
        cancelPrevScramble.current = scrambleText(textRef.current, title);
      }
    };
    window.addEventListener("active-website", handleActiveWebsite);

    const handleLoaderSort = () => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    };
    window.addEventListener("loader-complete", handleLoaderSort);

    return () => {
      window.removeEventListener("active-website", handleActiveWebsite);
      window.removeEventListener("loader-complete", handleLoaderSort);
      if (cancelPrevScramble.current) {
        cancelPrevScramble.current();
      }
    };
  }, []);

  return (
    <>
      {/* WEBSITE Watermark (Dynamic Difference Blend over background & cards) */}
      <div
        ref={bgWebsiteRef}
        style={{
          position: "fixed",
          left: "50%",
          top: "22%",
          transform: "translate(-50%, -50%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "clamp(5.6rem, 22vw, 15.2rem)",
          fontWeight: 800,
          letterSpacing: "-0.03em",
          color: "#ffffff",
          mixBlendMode: "difference",
          opacity: 0,
          pointerEvents: "none",
          zIndex: 5,
          textTransform: "uppercase",
          whiteSpace: "nowrap",
          lineHeight: 1,
          WebkitFontSmoothing: "antialiased",
        }}
      >
        <span ref={textRef}>{SITE_CONFIG.hero.finalWord}</span>
      </div>

      {/* Shared ALGORITHMS / ARVEX Watermark (Hidden per user request) */}
      <div
        ref={bgAlgoArvexRef}
        style={{
          position: "fixed",
          left: "12vw",
          top: "12vh",
          transform: "translateY(-50%) scale(3.5)",
          transformOrigin: "left center",
          fontSize: "clamp(1.8rem, 4.5vw, 3.2rem)",
          fontWeight: 900,
          letterSpacing: "-0.03em",
          color: "#ffffff",
          mixBlendMode: "difference",
          opacity: 0,
          pointerEvents: "none",
          zIndex: 3,
          whiteSpace: "nowrap",
          lineHeight: 1,
          display: "none",
        }}
      >
        ALGORITHMS
      </div>

      <SmoothScroll>
        <Loader ready={canvasReady} onComplete={handleLoaderComplete} />

        {/* Solid White Base Background Layer for Difference Blend Mode */}
        <div
          style={{
            position: "fixed",
            inset: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "#ffffff",
            zIndex: -4,
            pointerEvents: "none",
          }}
        />

        {/* Dark Slider Background */}
        <div
          className="dark-slider"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "#050508",
            zIndex: -2,
            transform: "translateY(100vh)",
            pointerEvents: "none",
          }}
        />

        {/* 3D Canvas Background */}
        <Canvas3D bgAppsRef={bgAppsRef} />

        {/* Matrix Floating Binary Canvas Overlay */}
        <MatrixBinaryCanvas />

        <HeaderBrandLogo />
        <ContactButton
          isOpen={isContactOpen}
          onToggle={() => setIsContactOpen((prev) => !prev)}
        />
        <ContactArcMenu
          isOpen={isContactOpen}
          onClose={() => setIsContactOpen(false)}
        />
        <ScrollTimelineBar />
        <ScrollDownMouse />

        {/* Page Sections */}
        <div id="page-content" style={{ position: "relative" }}>
          <Hero bgWebsiteRef={bgWebsiteRef} />
          <Works bgWebsiteRef={bgWebsiteRef} />
          <Apps bgAppsRef={bgAppsRef} />
          <Algorithms bgAppsRef={bgAppsRef} headingRef={bgAlgoArvexRef} />
          <TeamSection />
        </div>

        {/* Footer wrapper */}
        <div
          style={{
            position: "relative",
            width: "100%",
            backgroundColor: "#ffffff",
          }}
        >
          {/* White background layer (in front of darkSlider at zIndex 1, behind canvas at zIndex 10) */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              backgroundColor: "#ffffff",
              zIndex: 1,
            }}
          />

          {/* Footer content (transparent background in front of canvas at zIndex 20) */}
          <div style={{ position: "relative", zIndex: 20 }}>
            <Footer />
          </div>
        </div>
      </SmoothScroll>
    </>
  );
}
