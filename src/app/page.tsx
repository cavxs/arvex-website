"use client";
import { useState, useEffect, useRef } from "react";
import SmoothScroll from "@/components/SmoothScroll";
import Loader from "@/components/Loader";
import Canvas3D from "@/components/Canvas3D";
import { Hero, Works, Apps, Footer } from "@/components/Sections";
import { Algorithms } from "@/components/Algorithms";
import TeamSection from "@/components/TeamPage";
import ContactArcMenu from "@/components/ContactArcMenu";
import { MatrixBinaryCanvas } from "@/components/MatrixBinaryCanvas";
import gsap from "gsap";
import ScrollTrigger from "gsap/dist/ScrollTrigger";
import { SITE_CONFIG } from "@/config/site";

const ScrollIndicator = () => {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll > 0) {
        setProgress(scrollY / maxScroll);
      }
    };
    const handleLoaderComplete = () => {
      setVisible(true);
    };
    window.addEventListener("scroll", handleScroll);
    window.addEventListener("loader-complete", handleLoaderComplete);
    handleScroll();
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("loader-complete", handleLoaderComplete);
    };
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        right: "3vw",
        top: "50%",
        transform: "translateY(-50%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        zIndex: 20,
        pointerEvents: "none",
        opacity: visible ? 1 : 0,
        transition: "opacity 0.6s ease",
      }}
    >
      <div
        style={{
          fontSize: "0.6rem",
          fontWeight: 700,
          letterSpacing: "0.2em",
          color: progress > 0.01 ? "transparent" : "var(--nav-color)",
          transition: "color 0.3s ease",
          transform: "rotate(90deg)",
          marginBottom: "2rem",
          whiteSpace: "nowrap",
        }}
      >
        SCROLL
      </div>
      <div
        style={{
          height: "15vh",
          width: "2px",
          backgroundColor: "var(--scroll-indicator-bg)",
          overflow: "hidden",
          transition: "background-color 0.3s ease",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            backgroundColor: "var(--scroll-indicator-fill)",
            transformOrigin: "top",
            transform: `scaleY(${Math.max(0, progress)})`,
            transition: "transform 0.1s linear, background-color 0.3s ease",
          }}
        />
      </div>
    </div>
  );
};

const ContactButton = ({
  isOpen,
  onToggle,
}: {
  isOpen: boolean;
  onToggle: () => void;
}) => {
  const [isDark, setIsDark] = useState(false);
  const [inFooter, setInFooter] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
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

  // On BLACK background (isDark = true): Solid WHITE button (#ffffff) with black text (#000000)
  // On WHITE background (isDark = false): Solid BLACK button (#000000) with white text (#ffffff)
  const buttonBg = isDark ? "#ffffff" : "#000000";
  const buttonTextColor = isDark ? "#000000" : "#ffffff";
  const buttonBorder = isDark ? "1px solid #ffffff" : "1px solid #000000";
  const buttonShadow = isDark
    ? "0 8px 25px rgba(255, 255, 255, 0.25)"
    : "0 8px 25px rgba(0, 0, 0, 0.3)";

  const isVisible = visible && !inFooter;

  return (
    <div
      className="header-nav"
      style={{
        position: "fixed",
        top: "2.5rem",
        right: "3vw",
        zIndex: 1000,
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "translateY(0)" : "translateY(-15px)",
        pointerEvents: isVisible ? "auto" : "none",
        transition:
          "opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      <button
        onClick={onToggle}
        style={{
          background: buttonBg,
          border: buttonBorder,
          borderRadius: "30px",
          padding: "10px 24px",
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
          gap: "8px",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = "translateY(-2px) scale(1.03)";
          if (isDark) {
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
  const textRef = useRef<SVGTextElement>(null);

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
      element: SVGTextElement,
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
    return () => {
      window.removeEventListener("active-website", handleActiveWebsite);
      if (cancelPrevScramble.current) {
        cancelPrevScramble.current();
      }
    };
  }, []);

  return (
    <>
      {/* WEBSITE Watermark */}
      <div
        ref={bgWebsiteRef}
        style={{
          position: "fixed",
          left: "50%",
          top: "22%",
          transform: "translate(-50%, -50%) scale(5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "clamp(2rem, 5.5vw, 3.8rem)",
          color: "#ffffff",
          mixBlendMode: "difference",
          opacity: 0,
          pointerEvents: "none",
          zIndex: 0,
        }}
      >
        <svg
          viewBox="0 0 400 100"
          style={{ width: "4em", height: "1em", overflow: "visible" }}
        >
          <text
            ref={textRef}
            x="50%"
            y="50%"
            dominantBaseline="central"
            textAnchor="middle"
            fill="currentColor"
            fontWeight="800"
            fontSize="85"
            letterSpacing="-0.03em"
            fontFamily="inherit"
          >
            {SITE_CONFIG.hero.finalWord}
          </text>
        </svg>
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

        {/* 3D Canvas Background */}
        <Canvas3D bgAppsRef={bgAppsRef} />

        {/* Matrix Floating Binary Canvas Overlay */}
        <MatrixBinaryCanvas />

        <ScrollIndicator />
        <ContactButton
          isOpen={isContactOpen}
          onToggle={() => setIsContactOpen((prev) => !prev)}
        />
        <ContactArcMenu
          isOpen={isContactOpen}
          onClose={() => setIsContactOpen(false)}
        />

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
              zIndex: -3,
              transform: "translateX(100vw)",
              pointerEvents: "none",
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
