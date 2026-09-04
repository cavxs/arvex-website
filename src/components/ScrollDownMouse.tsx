"use client";

import { useEffect, useState, useRef } from "react";

export default function ScrollDownMouse() {
  const [isVisible, setIsVisible] = useState(false);
  const [loaderDone, setLoaderDone] = useState(false);
  const lastScrollY = useRef(0);
  const scrollThreshold = 8; // min scroll delta to trigger direction visibility change

  useEffect(() => {
    const handleLoaderComplete = () => {
      setTimeout(() => {
        setLoaderDone(true);
        setIsVisible(true);
      }, 1000);
    };

    window.addEventListener("loader-complete", handleLoaderComplete);

    // Fallback if loader was already finished
    const timer = setTimeout(() => {
      setLoaderDone(true);
      setIsVisible(true);
    }, 3800);

    return () => {
      window.removeEventListener("loader-complete", handleLoaderComplete);
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!loaderDone) return;

    const handleScroll = () => {
      const currentY = window.scrollY;
      const heroMaxY = window.innerHeight * 1.5;

      // Always visible when resting at the top
      if (currentY <= 30) {
        setIsVisible(true);
        lastScrollY.current = currentY;
        return;
      }

      // Hide if scrolled past the Hero landing zone
      if (currentY > heroMaxY) {
        setIsVisible(false);
        lastScrollY.current = currentY;
        return;
      }

      const delta = currentY - lastScrollY.current;

      if (Math.abs(delta) > scrollThreshold) {
        if (delta > 0) {
          // Scrolling down -> disappear
          setIsVisible(false);
        } else {
          // Scrolling up -> reappear
          setIsVisible(true);
        }
        lastScrollY.current = currentY;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    // Sync with Lenis smooth scroll
    const lenis = (window as any).lenis;
    let lenisHandler: any = null;
    if (lenis) {
      lenisHandler = ({ scroll, direction }: { scroll: number; direction: number }) => {
        const heroMaxY = window.innerHeight * 1.5;
        if (scroll <= 30) {
          setIsVisible(true);
        } else if (scroll > heroMaxY) {
          setIsVisible(false);
        } else if (direction === 1) {
          setIsVisible(false);
        } else if (direction === -1) {
          setIsVisible(true);
        }
      };
      lenis.on("scroll", lenisHandler);
    }

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (lenis && lenisHandler) {
        lenis.off("scroll", lenisHandler);
      }
    };
  }, [loaderDone]);

  const handleClick = () => {
    const targetY = window.innerHeight * 0.9;
    const lenis = (window as any).lenis;
    if (lenis) {
      lenis.scrollTo(targetY, { duration: 1.2 });
    } else {
      window.scrollTo({ top: targetY, behavior: "smooth" });
    }
  };

  return (
    <>
      <div
        onClick={handleClick}
        role="button"
        tabIndex={0}
        aria-label="Scroll down to explore"
        className="landing-scroll-mouse"
        style={{
          position: "fixed",
          bottom: "2.8rem",
          left: "3vw",
          zIndex: 40,
          opacity: isVisible ? 1 : 0,
          transform: isVisible ? "translateY(0)" : "translateY(14px)",
          pointerEvents: isVisible ? "auto" : "none",
          cursor: "pointer",
          display: "inline-flex",
          alignItems: "center",
          gap: "12px",
          transition:
            "opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1), transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)",
          userSelect: "none",
        }}
      >
        {/* Minimal Mouse Capsule */}
        <div
          className="scroll-mouse-capsule"
          style={{
            width: "20px",
            height: "34px",
            borderRadius: "11px",
            border: "1.75px solid #0a0a0c",
            boxSizing: "border-box",
            position: "relative",
            display: "flex",
            justifyContent: "center",
            paddingTop: "5px",
            backgroundColor: "rgba(255, 255, 255, 0.5)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            boxShadow: "0 4px 14px rgba(0, 0, 0, 0.08)",
          }}
        >
          {/* Animated Wheel Dot */}
          <div
            className="scroll-mouse-wheel"
            style={{
              width: "3px",
              height: "6px",
              borderRadius: "2px",
              backgroundColor: "#0a0a0c",
            }}
          />
        </div>

        {/* Minimal Text Label with Arrow Indicator */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "2px",
          }}
        >
          <span
            style={{
              fontSize: "0.65rem",
              fontWeight: 800,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#0a0a0c",
              fontFamily: "'Inter Custom', -apple-system, sans-serif",
              lineHeight: 1,
            }}
          >
            SCROLL
          </span>
          <span
            style={{
              fontSize: "0.52rem",
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "rgba(10, 10, 12, 0.55)",
              fontFamily: "'Inter Custom', -apple-system, sans-serif",
              lineHeight: 1,
            }}
          >
            TO EXPLORE ↓
          </span>
        </div>
      </div>

      <style jsx global>{`
        @keyframes mouseWheelAnim {
          0% {
            opacity: 1;
            transform: translateY(0);
          }
          55% {
            opacity: 0;
            transform: translateY(8px);
          }
          56% {
            opacity: 0;
            transform: translateY(0);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .scroll-mouse-wheel {
          animation: mouseWheelAnim 1.6s cubic-bezier(0.65, 0, 0.35, 1) infinite;
        }

        @keyframes mouseHoverFloat {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(3px);
          }
        }

        .scroll-mouse-capsule {
          animation: mouseHoverFloat 2.6s ease-in-out infinite;
        }

        .landing-scroll-mouse:hover .scroll-mouse-capsule {
          border-color: #000000;
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.15);
        }

        @media (max-width: 768px) {
          .landing-scroll-mouse {
            bottom: 1.5rem !important;
            left: 4vw !important;
          }
        }
      `}</style>
    </>
  );
}
