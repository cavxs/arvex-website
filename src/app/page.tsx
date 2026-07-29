"use client";
import { useState, useEffect, useRef } from "react";
import SmoothScroll from "@/components/SmoothScroll";
import Loader from "@/components/Loader";
import Canvas3D from "@/components/Canvas3D";
import { Hero, Works, Apps, Footer } from "@/components/Sections";
import { Algorithms } from "@/components/Algorithms";
import TeamSection from "@/components/TeamPage";
import { MatrixBinaryCanvas } from "@/components/MatrixBinaryCanvas";
import gsap from "gsap";
import { SITE_CONFIG } from "@/config/site";

const ScrollIndicator = () => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll > 0) {
        setProgress(scrollY / maxScroll);
      }
    };
    window.addEventListener("scroll", handleScroll);
    // Initial check
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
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
      }}
    >
      <div style={{
        fontSize: '0.6rem',
        fontWeight: 700,
        letterSpacing: '0.2em',
        color: progress > 0.01 ? 'transparent' : 'var(--nav-color)',
        transition: 'color 0.3s ease',
        transform: 'rotate(90deg)',
        marginBottom: '2rem',
        whiteSpace: 'nowrap'
      }}>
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

const ContactButton = () => {
  const handleContactClick = () => {
    // 1. Immediately hide main 3D canvas particles and drop canvas z-index
    window.dispatchEvent(
      new CustomEvent("team-particles", {
        detail: { active: false, shape: "arvex", opacity: 0 },
      })
    );
    window.dispatchEvent(new CustomEvent("particles-hidden", { detail: true }));

    const canvasContainer = document.getElementById("canvas-container");
    if (canvasContainer) {
      canvasContainer.style.zIndex = "-1";
    }

    // 2. Scroll directly to the bottom of the page (Footer)
    if (typeof window !== "undefined" && (window as any).lenis) {
      (window as any).lenis.scrollTo("bottom", { duration: 1.2 });
    } else {
      const maxScroll = document.documentElement.scrollHeight;
      window.scrollTo({ top: maxScroll, behavior: "smooth" });
    }
  };

  return (
    <div
      className="header-nav"
      style={{
        position: "fixed",
        top: "2.5rem",
        right: "3vw",
        zIndex: 100,
      }}
    >
      <button
        onClick={handleContactClick}
        style={{
          background: "rgba(10, 10, 15, 0.55)",
          border: "1px solid rgba(255, 255, 255, 0.18)",
          backdropFilter: "blur(16px)",
          borderRadius: "30px",
          padding: "10px 22px",
          color: "var(--nav-color)",
          fontSize: "0.75rem",
          fontWeight: 800,
          letterSpacing: "0.18em",
          fontFamily: "'Inter Custom', sans-serif",
          textTransform: "uppercase",
          cursor: "pointer",
          boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
          transition: "all 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
          outline: "none",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "rgba(255, 255, 255, 0.95)";
          e.currentTarget.style.color = "#0a0a0c";
          e.currentTarget.style.borderColor = "#ffffff";
          e.currentTarget.style.transform = "translateY(-2px) scale(1.02)";
          e.currentTarget.style.boxShadow = "0 14px 35px rgba(255, 255, 255, 0.25)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "rgba(10, 10, 15, 0.55)";
          e.currentTarget.style.color = "var(--nav-color)";
          e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.18)";
          e.currentTarget.style.transform = "none";
          e.currentTarget.style.boxShadow = "0 10px 30px rgba(0,0,0,0.35)";
        }}
      >
        <span>CONTACT US</span>
        <span style={{ fontSize: "0.85em", transition: "transform 0.2s ease" }}>→</span>
      </button>
    </div>
  );
};

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [canvasReady, setCanvasReady] = useState(false);
  const bgWebsiteRef = useRef<HTMLDivElement>(null);
  const bgAppsRef = useRef<HTMLDivElement>(null);
  const bgAlgoArvexRef = useRef<HTMLHeadingElement>(null);
  const textRef = useRef<SVGTextElement>(null);

  useEffect(() => {
    if (!loading) {
      gsap.fromTo(
        ".header-nav",
        { y: -20, opacity: 0 },
        { y: 0, opacity: 1, duration: 1.2, ease: "power3.out", delay: 0.3 }
      );
    }
  }, [loading]);

  useEffect(() => {
    const handleCanvasReady = () => {
      setCanvasReady(true);
    };
    window.addEventListener("canvas-ready", handleCanvasReady);
    return () => {
      window.removeEventListener("canvas-ready", handleCanvasReady);
    };
  }, []);

  const cancelPrevScramble = useRef<(() => void) | null>(null);

  useEffect(() => {
    const GLYPHS = "!@#$%^&*()_+{}|:<>?-=[]\\;',./ABCDEFGH0123456789";
    const scrambleText = (element: SVGTextElement, targetText: string, durationMs = 500) => {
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
      
      if (textRef.current) {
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
          position: 'fixed',
          left: '50%',
          top: '22%',
          transform: 'translate(-50%, -50%) scale(5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 'clamp(2rem, 5.5vw, 3.8rem)',
          color: '#ffffff',
          mixBlendMode: 'difference',
          opacity: 0,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      >
        <svg viewBox="0 0 400 100" style={{ width: '4em', height: '1em', overflow: 'visible' }}>
          <text ref={textRef} x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fill="currentColor" fontWeight="800" fontSize="85" letterSpacing="-0.03em" fontFamily="inherit">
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
        {loading && <Loader ready={canvasReady} onComplete={() => setLoading(false)} />}

        {/* 3D Canvas Background */}
        <Canvas3D loading={loading} bgAppsRef={bgAppsRef} />

        {/* Matrix Floating Binary Canvas Overlay */}
        <MatrixBinaryCanvas />

        {!loading && (
          <>
            <ScrollIndicator />
            <ContactButton />
          </>
        )}

        {/* Page Sections */}
        <div style={{ position: "relative" }}>
          <Hero bgWebsiteRef={bgWebsiteRef} />
          <Works bgWebsiteRef={bgWebsiteRef} />
          <Apps bgAppsRef={bgAppsRef} />
          <Algorithms bgAppsRef={bgAppsRef} headingRef={bgAlgoArvexRef} />
          <TeamSection />
        </div>

        {/* Footer wrapper — NO zIndex here so it doesn't create a stacking context! 
            This allows children to interleave with the globally fixed canvas. */}
        <div style={{ position: "relative", width: "100%" }}>
          {/* White background layer (goes behind canvas which is zIndex -1) */}
          <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "#ffffff", zIndex: -2 }} />
          
          {/* Footer content (goes in front of canvas) */}
          <div style={{ position: "relative", zIndex: 20 }}>
            <Footer />
          </div>
        </div>
      </SmoothScroll>
    </>
  );
}
