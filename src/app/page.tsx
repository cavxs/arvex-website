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

const NavBarPlaceholder = () => {
  return (
    <div
      className="header-nav"
      style={{
        position: "fixed",
        top: "2.5rem",
        right: "3vw",
        display: "flex",
        alignItems: "center",
        gap: "2.5rem",
        zIndex: 50,
      }}
    >
      {/* Skeletal lines representing navigation links */}
      <div style={{ display: "flex", gap: "1.5rem" }}>
        {[
          { baseWidth: 40, hoverWidth: 50 },
          { baseWidth: 65, hoverWidth: 75 },
          { baseWidth: 50, hoverWidth: 60 }
        ].map((item, idx) => (
          <div
            key={idx}
            style={{
              width: `${item.baseWidth}px`,
              height: "2px",
              backgroundColor: "var(--nav-color)",
              opacity: 0.25,
              transition: "opacity 0.3s ease, width 0.3s ease, background-color 0.3s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = "0.7";
              e.currentTarget.style.width = `${item.hoverWidth}px`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = "0.25";
              e.currentTarget.style.width = `${item.baseWidth}px`;
            }}
          />
        ))}
      </div>

      {/* Modern thin hamburger icon lines */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          cursor: "pointer",
          opacity: 0.8,
          transition: "opacity 0.3s ease",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.opacity = "1";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.opacity = "0.8";
        }}
      >
        <div style={{ width: "24px", height: "2px", backgroundColor: "var(--nav-color)", transition: "background-color 0.3s ease" }} />
        <div style={{ width: "16px", height: "2px", backgroundColor: "var(--nav-color)", alignSelf: "flex-end", transition: "background-color 0.3s ease" }} />
      </div>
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
    const updateDebug = () => {
      const scrollEl = document.getElementById("debug-scroll");
      const footerEl = document.getElementById("debug-footer");
      const footerDom = document.querySelector("footer");
      
      if (scrollEl) {
        scrollEl.innerText = `Scroll: ${Math.round(window.scrollY)} / ${Math.round(document.documentElement.scrollHeight - window.innerHeight)} | Height: ${document.documentElement.scrollHeight}`;
      }
      if (footerEl && footerDom) {
        const rect = footerDom.getBoundingClientRect();
        const comp = window.getComputedStyle(footerDom);
        
        // Find what is actually covering the center of the screen
        const topEl = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
        const topElInfo = topEl ? `${topEl.tagName}#${topEl.id}.${Array.from(topEl.classList).join('.')}` : 'None';
        
        // Check the team section pin state
        const teamSection = document.getElementById('team');
        let teamInfo = 'N/A';
        if (teamSection) {
          const tc = window.getComputedStyle(teamSection);
          teamInfo = `pos:${tc.position}, z:${tc.zIndex}, top:${Math.round(teamSection.getBoundingClientRect().top)}`;
        }

        footerEl.innerText = `Footer: top=${Math.round(rect.top)}, bot=${Math.round(rect.bottom)}
Cover: ${topElInfo}
Team: ${teamInfo}`;
      } else if (footerEl) {
        footerEl.innerText = "Footer NOT IN DOM!";
      }
    };

    window.addEventListener("scroll", updateDebug);
    window.addEventListener("resize", updateDebug);
    const interval = setInterval(updateDebug, 1000);
    updateDebug();

    return () => {
      window.removeEventListener("scroll", updateDebug);
      window.removeEventListener("resize", updateDebug);
      clearInterval(interval);
    };
  }, []);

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
            <NavBarPlaceholder />
          </>
        )}

        {/* Page Sections */}
        <div style={{ position: "relative", zIndex: 1 }}>
          <Hero bgWebsiteRef={bgWebsiteRef} />
          <Works bgWebsiteRef={bgWebsiteRef} />
          <Apps bgAppsRef={bgAppsRef} />
          <Algorithms bgAppsRef={bgAppsRef} headingRef={bgAlgoArvexRef} />
          <TeamSection />
        </div>

        {/* Footer — intentionally OUTSIDE the sections wrapper so it's not trapped 
            behind the GSAP-pinned TeamSection's stacking context */}
        <div style={{ position: "relative", zIndex: 50 }}>
          <Footer />
          {/* Scroll Buffer */}
          <div style={{ height: "10vh", width: "100%", backgroundColor: "var(--footer-bg)", pointerEvents: "none" }} />
        </div>

        {/* --- GLOBAL DEBUG PANEL --- */}
        <div style={{
          position: 'fixed',
          bottom: '10px',
          left: '10px',
          background: 'rgba(0,0,0,0.8)',
          color: '#0f0',
          padding: '10px',
          zIndex: 9999,
          fontFamily: 'monospace',
          fontSize: '12px',
          pointerEvents: 'none',
        }}>
          <div>DEBUG INFO:</div>
          <div id="debug-scroll">Scroll: 0 / 0</div>
          <div id="debug-footer">Footer Rect: ?</div>
        </div>
      </SmoothScroll>
    </>
  );
}
