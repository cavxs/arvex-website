"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

interface TeamMember {
  name: string;
  role: string;
  tagline: string;
  description: string;
  shapeKey: string;
}

const TEAM_MEMBERS: TeamMember[] = [
  {
    name: "Ibrahim",
    role: "founder & CEO",
    tagline: "creative tech & interactive design",
    description: "Architecting interactive visual platforms, real-time vector animations, and creative canvas systems.",
    shapeKey: "team1",
  },
  {
    name: "Elena Rostova",
    role: "lead AI architect",
    tagline: "neural network visualization",
    description: "Sculpting browser-based machine learning clusters and data-vector outlines.",
    shapeKey: "team2",
  },
  {
    name: "Marcus Chen",
    role: "lead systems engineer",
    tagline: "high-throughput data sync",
    description: "Optimizing canvas synchronizers for high-density rendering loops.",
    shapeKey: "team3",
  },
  {
    name: "Sofia Velez",
    role: "head of design",
    tagline: "interactive canvas aesthetics",
    description: "Crafting fluid vector shaders, micro-motions, and interactive spaces.",
    shapeKey: "team4",
  },
  {
    name: "Abdullah",
    role: "creative engineer",
    tagline: "interactive particles & dynamics",
    description: "Optimizing real-time interactive vectors, particle mechanics, and high-performance layout shaders.",
    shapeKey: "team5",
  },
];

export default function TeamPage() {
  const [isVisible, setIsVisible] = useState(false);
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [isFilledMode, setIsFilledMode] = useState(false);

  const handleToggleMode = () => {
    const nextMode = !isFilledMode;
    setIsFilledMode(nextMode);
    window.dispatchEvent(new CustomEvent("toggle-rasterizer", { detail: nextMode }));
  };
  
  const bgRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);

  const touchStartY = useRef(0);

  useEffect(() => {
    // Dynamically inject Outfit Font
    const link = document.createElement("link");
    link.href = "https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;700;800&display=swap";
    link.rel = "stylesheet";
    document.head.appendChild(link);

    // Initialize layout positions
    if (bgRef.current) gsap.set(bgRef.current, { opacity: 0 });
    if (containerRef.current) gsap.set(containerRef.current, { opacity: 0 });
    if (headerRef.current) gsap.set(headerRef.current, { y: -15, opacity: 0 });
    if (detailsRef.current) gsap.set(detailsRef.current, { y: 15, opacity: 0 });
    if (dockRef.current) gsap.set(dockRef.current, { y: 20, opacity: 0 });

    const handleShowTeam = () => {
      setIsVisible(true);
      
      const canvasContainer = document.getElementById("canvas-container");
      if (canvasContainer) {
        canvasContainer.style.zIndex = "90";
      }

      // Lock body scroll, start Lenis for local scroll events
      if (typeof window !== "undefined") {
        document.body.style.overflow = "hidden";
        if ((window as any).lenis) {
          (window as any).lenis.start();
        }
      }

      // Fade in background (behind canvas)
      gsap.killTweensOf(bgRef.current);
      gsap.to(bgRef.current, { opacity: 1, duration: 1.0, ease: "power2.out" });

      // Fade in content overlay (in front of canvas)
      gsap.killTweensOf(containerRef.current);
      gsap.to(containerRef.current, { opacity: 1, duration: 0.6 });

      // Stagger elements entrance
      gsap.fromTo(
        headerRef.current,
        { y: -15, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: "power3.out", delay: 0.2 }
      );
      gsap.fromTo(
        detailsRef.current,
        { y: 15, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: "power3.out", delay: 0.4 }
      );
      gsap.fromTo(
        dockRef.current,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: "power3.out", delay: 0.5 }
      );
    };

    window.addEventListener("show-team-page", handleShowTeam);
    return () => {
      window.removeEventListener("show-team-page", handleShowTeam);
      if (typeof window !== "undefined") {
        document.body.style.overflow = "";
      }
    };
  }, []);

  const handleResetSystem = () => {
    // Restore scroll of background page (back to Algorithms section)
    if (typeof window !== "undefined") {
      document.body.style.overflow = "";
      if ((window as any).lenis) {
        (window as any).lenis.start();
      }
    }

    const canvasContainer = document.getElementById("canvas-container");
    if (canvasContainer) {
      canvasContainer.style.zIndex = "-1";
    }

    // Dispatch reset algorithms to return Algorithms back to white motherboard state
    window.dispatchEvent(new CustomEvent("reset-algorithms"));

    // Slide down overlays
    gsap.killTweensOf(bgRef.current);
    gsap.to(bgRef.current, { opacity: 0, duration: 0.8, ease: "power2.out" });

    gsap.killTweensOf(containerRef.current);
    gsap.to(containerRef.current, {
      opacity: 0,
      duration: 0.8,
      onComplete: () => {
        setIsVisible(false);
      }
    });
  };

  const handleScrollDownEscape = () => {
    // Restore scroll of background page and scroll smoothly to Footer
    if (typeof window !== "undefined") {
      document.body.style.overflow = "";
      if ((window as any).lenis) {
        (window as any).lenis.start();
        (window as any).lenis.scrollTo("footer", { duration: 1.5 });
      } else {
        window.scrollTo({
          top: document.body.scrollHeight,
          behavior: "smooth"
        });
      }
    }

    const canvasContainer = document.getElementById("canvas-container");
    if (canvasContainer) {
      canvasContainer.style.zIndex = "-1";
    }

    // Slide down overlays
    gsap.killTweensOf(bgRef.current);
    gsap.to(bgRef.current, { opacity: 0, duration: 0.8, ease: "power2.out" });

    gsap.killTweensOf(containerRef.current);
    gsap.to(containerRef.current, {
      opacity: 0,
      duration: 0.8,
      onComplete: () => {
        setIsVisible(false);
      }
    });
  };

  // Scroll/gesture escape handlers
  useEffect(() => {
    if (!isVisible) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY < -12) {
        handleResetSystem();
      } else if (e.deltaY > 12) {
        handleScrollDownEscape();
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      touchStartY.current = e.touches[0]?.clientY || 0;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touchY = e.touches[0]?.clientY || 0;
      const diff = touchY - touchStartY.current;
      if (diff > 60) {
        handleResetSystem();
      } else if (diff < -60) {
        handleScrollDownEscape();
      }
    };

    window.addEventListener("wheel", handleWheel);
    window.addEventListener("touchstart", handleTouchStart);
    window.addEventListener("touchmove", handleTouchMove);
    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
    };
  }, [isVisible]);

  const handleSelectMember = (index: number, shapeKey: string) => {
    setActiveIdx(index);
    
    // Smooth detail text fade
    gsap.fromTo(
      detailsRef.current,
      { opacity: 0.35, y: 5 },
      { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }
    );

    // Morph particles to the team member's SVG outline
    window.dispatchEvent(
      new CustomEvent("team-particles", {
        detail: { active: true, shape: shapeKey, opacity: 0.95 },
      })
    );
  };

  const activeMember = TEAM_MEMBERS[activeIdx];

  return (
    <>
      {/* Self-contained premium animations */}
      <style>{`
        @keyframes float-slow {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-15px) rotate(15deg); }
        }
        @keyframes float-medium {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(-15deg); }
        }
        @keyframes pulse-slow {
          0%, 100% { opacity: 0.15; }
          50% { opacity: 0.45; }
        }
      `}</style>

      {/* 1. Backdrop overlay with floating abstract vector shapes (Placed at Z:80 behind 3D Canvas) */}
      <div
        ref={bgRef}
        style={{
          position: "fixed",
          inset: 0,
          background: "radial-gradient(circle at center, #0e0e16 0%, #030305 100%)",
          zIndex: 80,
          pointerEvents: "none",
          display: isVisible ? "block" : "none",
          overflow: "hidden",
        }}
      >
        {/* Floating Abstract Element 1: Glowing 4-point Vector Star (Top Left) */}
        <svg
          style={{
            position: "absolute",
            top: "14%",
            left: "12%",
            width: "30px",
            height: "30px",
            animation: "float-slow 8s ease-in-out infinite, pulse-slow 4s ease-in-out infinite",
            fill: "rgba(255,255,255,0.25)",
            filter: "drop-shadow(0 0 8px rgba(255,255,255,0.15))",
          }}
          viewBox="0 0 24 24"
        >
          <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5Z" />
        </svg>

        {/* Floating Abstract Element 2: Small Coordinate Asterisk (Top Right) */}
        <svg
          style={{
            position: "absolute",
            top: "18%",
            right: "15%",
            width: "16px",
            height: "16px",
            animation: "float-medium 6s ease-in-out infinite, pulse-slow 3s ease-in-out infinite",
            stroke: "rgba(255,255,255,0.3)",
            strokeWidth: "1.5",
          }}
          viewBox="0 0 24 24"
        >
          <line x1="12" y1="2" x2="12" y2="22" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <line x1="5" y1="5" x2="19" y2="19" />
          <line x1="5" y1="19" x2="19" y2="5" />
        </svg>

        {/* Floating Abstract Element 3: Thin orbital ring (Bottom Left) */}
        <div
          style={{
            position: "absolute",
            bottom: "22%",
            left: "8%",
            width: "80px",
            height: "80px",
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: "50%",
            animation: "float-slow 12s ease-in-out infinite",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: "10%",
              left: "10%",
              width: "6px",
              height: "6px",
              background: "rgba(255,255,255,0.2)",
              borderRadius: "50%",
            }}
          />
        </div>

        {/* Floating Abstract Element 4: Tiny glowing 4-point star (Bottom Right) */}
        <svg
          style={{
            position: "absolute",
            bottom: "16%",
            right: "10%",
            width: "20px",
            height: "20px",
            animation: "float-medium 10s ease-in-out infinite, pulse-slow 5s ease-in-out infinite",
            fill: "rgba(255,255,255,0.2)",
          }}
          viewBox="0 0 24 24"
        >
          <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8Z" />
        </svg>

        {/* Floating Abstract Element 5: Large, subtle coordinate ring in the center */}
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: "550px",
            height: "550px",
            border: "1px dashed rgba(255,255,255,0.03)",
            borderRadius: "50%",
            pointerEvents: "none",
          }}
        />
      </div>

      {/* 2. Interactive text overlay (Placed at Z:100 in front of 3D Canvas) */}
      <div
        ref={containerRef}
        data-lenis-prevent
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 100,
          display: isVisible ? "flex" : "none",
          flexDirection: "column",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "3.5rem 2rem",
          color: "#ffffff",
          pointerEvents: "none", // Allows cursor interaction to pass through to canvas repulsion
          fontFamily: "'Outfit', sans-serif",
          boxSizing: "border-box",
        }}
      >
        {/* Top Header */}
        <div
          ref={headerRef}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            maxWidth: "1200px",
            opacity: 0,
            pointerEvents: "auto",
          }}
        >
          <span
            style={{
              fontSize: "0.85rem",
              fontWeight: 300,
              letterSpacing: "0.08em",
              color: "rgba(255,255,255,0.45)",
            }}
          >
            meet our team // arvex
          </span>
          
          <button
            onClick={handleResetSystem}
            style={{
              background: "none",
              border: "none",
              color: "rgba(255,255,255,0.4)",
              fontSize: "0.85rem",
              fontWeight: 400,
              letterSpacing: "0.05em",
              cursor: "pointer",
              transition: "all 0.3s ease",
              padding: "0.3rem 0.6rem",
              fontFamily: "inherit",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = "#ffffff";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = "rgba(255,255,255,0.4)";
            }}
          >
            close
          </button>
        </div>

        {/* Center-Bottom Active Details Block */}
        <div
          ref={detailsRef}
          style={{
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "0.2rem",
            maxWidth: "520px",
            margin: "auto 0",
            opacity: 0,
            userSelect: "none",
            transform: "translateY(16vh)", // Positioned below centered particles
          }}
        >
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 400,
              color: "rgba(255,255,255,0.45)",
              letterSpacing: "0.12em",
              textTransform: "lowercase",
            }}
          >
            {activeMember.role}
          </span>
          <h2
            style={{
              fontSize: "clamp(1.8rem, 4.5vw, 2.8rem)",
              fontWeight: 700,
              letterSpacing: "-0.02em",
              textTransform: "lowercase",
              margin: "0.1rem 0",
              background: "linear-gradient(to right, #ffffff 30%, rgba(255,255,255,0.4) 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {activeMember.name}
          </h2>
          <span
            style={{
              fontSize: "0.8rem",
              fontWeight: 300,
              color: "rgba(255,255,255,0.35)",
              letterSpacing: "0.04em",
              textTransform: "lowercase",
              marginBottom: "0.8rem",
            }}
          >
            // {activeMember.tagline}
          </span>
          <p
            style={{
              fontSize: "0.95rem",
              color: "#9ca3af",
              lineHeight: "1.6",
              margin: 0,
              fontWeight: 400,
            }}
          >
            {activeMember.description}
          </p>

          <button
            onClick={handleToggleMode}
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "20px",
              color: "rgba(255,255,255,0.6)",
              padding: "0.4rem 1rem",
              fontSize: "0.75rem",
              fontWeight: 500,
              cursor: "pointer",
              transition: "all 0.3s ease",
              marginTop: "1.5rem",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              pointerEvents: "auto",
              fontFamily: "inherit",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(255,255,255,0.08)";
              e.currentTarget.style.color = "#ffffff";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(255,255,255,0.04)";
              e.currentTarget.style.color = "rgba(255,255,255,0.6)";
            }}
          >
            <span style={{
              width: "6px",
              height: "6px",
              borderRadius: "50%",
              background: isFilledMode ? "#10b981" : "#6b7280",
              boxShadow: isFilledMode ? "0 0 8px #10b981" : "none",
              transition: "all 0.3s ease",
            }} />
            {isFilledMode ? "mode: filled" : "mode: outline"}
          </button>
        </div>

        {/* Bottom Minimalist Horizontal Selector */}
        <div
          ref={dockRef}
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "0.4rem",
            opacity: 0,
            pointerEvents: "auto",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "2.5rem",
              padding: "0.8rem 2rem",
            }}
          >
            {TEAM_MEMBERS.map((member, index) => {
              const isActive = activeIdx === index;
              const nameLabel = member.name.split(" ")[0].toLowerCase();

              return (
                <div
                  key={index}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    position: "relative",
                  }}
                >
                  <button
                    onClick={() => handleSelectMember(index, member.shapeKey)}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#ffffff",
                      opacity: isActive ? 1.0 : 0.35,
                      padding: "0.5rem 0",
                      fontSize: "0.95rem",
                      fontWeight: isActive ? 500 : 400,
                      letterSpacing: "0.05em",
                      cursor: "pointer",
                      fontFamily: "inherit",
                      transition: "opacity 0.4s ease",
                    }}
                    onMouseEnter={(e) => {
                      handleSelectMember(index, member.shapeKey);
                      if (!isActive) {
                        e.currentTarget.style.opacity = "0.75";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.opacity = "0.35";
                      }
                    }}
                  >
                    {nameLabel}
                  </button>
                  
                  {/* Glowing active underline bar */}
                  <div
                    style={{
                      position: "absolute",
                      bottom: 0,
                      width: isActive ? "16px" : "0px",
                      height: "1px",
                      backgroundColor: "#ffffff",
                      boxShadow: "0 0 6px rgba(255,255,255,0.8)",
                      transition: "width 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
