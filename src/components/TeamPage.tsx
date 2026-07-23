"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/dist/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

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

export default function TeamSection() {
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [isFilledMode, setIsFilledMode] = useState(false);

  const activeIdxRef = useRef<number>(0);
  const sectionRef = useRef<HTMLElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const stInstanceRef = useRef<ScrollTrigger | null>(null);

  const handleToggleMode = () => {
    const nextMode = !isFilledMode;
    setIsFilledMode(nextMode);
    window.dispatchEvent(new CustomEvent("toggle-rasterizer", { detail: nextMode }));
  };

  const updateActiveMember = useCallback((index: number) => {
    if (activeIdxRef.current === index) return;
    activeIdxRef.current = index;
    setActiveIdx(index);

    // Smooth detail text cross-fade
    if (detailsRef.current) {
      gsap.fromTo(
        detailsRef.current,
        { opacity: 0.3, y: 10 },
        { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" }
      );
    }

    // Morph 3D particles to the target team member SVG shape outline
    const member = TEAM_MEMBERS[index];
    if (member) {
      window.dispatchEvent(
        new CustomEvent("team-particles", {
          detail: { active: true, shape: member.shapeKey, opacity: 0.95 },
        })
      );
    }
  }, []);

  useEffect(() => {
    // Dynamically inject Outfit Font
    const link = document.createElement("link");
    link.href = "https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;700;800&display=swap";
    link.rel = "stylesheet";
    document.head.appendChild(link);
  }, []);

  // Pinned ScrollTrigger Setup
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const st = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "+=400%",
        pin: true,
        scrub: true,
        onEnter: () => {
          const canvasContainer = document.getElementById("canvas-container");
          if (canvasContainer) {
            canvasContainer.style.zIndex = "10";
          }
          window.dispatchEvent(new CustomEvent("dark-progress", { detail: 1.0 }));
          document.documentElement.classList.add("dark-theme");

          const member = TEAM_MEMBERS[activeIdxRef.current];
          window.dispatchEvent(
            new CustomEvent("team-particles", {
              detail: { active: true, shape: member.shapeKey, opacity: 0.95 },
            })
          );
        },
        onEnterBack: () => {
          const canvasContainer = document.getElementById("canvas-container");
          if (canvasContainer) {
            canvasContainer.style.zIndex = "10";
          }
          window.dispatchEvent(new CustomEvent("dark-progress", { detail: 1.0 }));
          document.documentElement.classList.add("dark-theme");

          const member = TEAM_MEMBERS[activeIdxRef.current];
          window.dispatchEvent(
            new CustomEvent("team-particles", {
              detail: { active: true, shape: member.shapeKey, opacity: 0.95 },
            })
          );
        },
        onLeave: () => {
          const canvasContainer = document.getElementById("canvas-container");
          if (canvasContainer) {
            // Delay zIndex drop to allow particles to fade out smoothly over Footer
            setTimeout(() => {
              canvasContainer.style.zIndex = "-1";
            }, 1000);
          }
          window.dispatchEvent(
            new CustomEvent("team-particles", {
              detail: { active: false, shape: "arvex", opacity: 0 },
            })
          );
        },
        onLeaveBack: () => {
          const canvasContainer = document.getElementById("canvas-container");
          if (canvasContainer) {
            // Delay zIndex drop to allow particles to fade out smoothly over Algorithms
            setTimeout(() => {
              canvasContainer.style.zIndex = "-1";
            }, 1000);
          }
          window.dispatchEvent(
            new CustomEvent("team-particles", {
              detail: { active: false, shape: "arvex", opacity: 0 },
            })
          );
        },
        onUpdate: (self) => {
          const p = self.progress;
          const totalMembers = TEAM_MEMBERS.length;
          const idx = Math.min(totalMembers - 1, Math.floor(p * totalMembers));
          updateActiveMember(idx);
        },
      });

      stInstanceRef.current = st;
    }, sectionRef);

    return () => ctx.revert();
  }, [updateActiveMember]);

  const handleSelectMember = (index: number) => {
    updateActiveMember(index);

    const st = stInstanceRef.current;
    if (st) {
      const step = (st.end - st.start) / TEAM_MEMBERS.length;
      const targetScroll = st.start + step * index + step * 0.5;

      if (typeof window !== "undefined" && (window as any).lenis) {
        (window as any).lenis.scrollTo(targetScroll, { duration: 1.0 });
      } else {
        window.scrollTo({ top: targetScroll, behavior: "smooth" });
      }
    }
  };

  const activeMember = TEAM_MEMBERS[activeIdx];

  return (
    <>
      {/* Self-contained animations */}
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

      <section
        id="team"
        ref={sectionRef}
        style={{
          position: "relative",
          height: "100vh",
          width: "100%",
          overflow: "hidden",
          backgroundColor: "#030306",
          fontFamily: "'Outfit', sans-serif",
          color: "#ffffff",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "3.5rem 2rem",
          boxSizing: "border-box",
          zIndex: 5,
        }}
      >
        {/* Backdrop abstract floating vector shapes */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "radial-gradient(circle at center, rgba(14, 14, 22, 0.6) 0%, rgba(3, 3, 5, 0.95) 100%)",
            zIndex: 0,
            pointerEvents: "none",
            overflow: "hidden",
          }}
        >
          {/* Glowing 4-point Vector Star (Top Left) */}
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

          {/* Coordinate Asterisk (Top Right) */}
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

          {/* Thin orbital ring (Bottom Left) */}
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

          {/* Tiny glowing star (Bottom Right) */}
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

          {/* Large subtle orbital circle in center */}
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

        {/* Top Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            maxWidth: "1200px",
            zIndex: 10,
            pointerEvents: "auto",
          }}
        >
          <span
            style={{
              fontSize: "0.85rem",
              fontWeight: 300,
              letterSpacing: "0.08em",
              color: "rgba(255,255,255,0.45)",
              textTransform: "lowercase",
            }}
          >
            meet our team // arvex
          </span>

          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 600,
              letterSpacing: "0.15em",
              color: "#34d399",
              background: "rgba(16, 185, 129, 0.08)",
              border: "1px solid rgba(16, 185, 129, 0.2)",
              padding: "0.3rem 0.8rem",
              borderRadius: "20px",
              fontFamily: "monospace",
            }}
          >
            0{activeIdx + 1} / 0{TEAM_MEMBERS.length}
          </span>
        </div>

        {/* Center-Bottom Active Member Details */}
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
            zIndex: 10,
            userSelect: "none",
            transform: "translateY(16vh)",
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
            <span
              style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                background: isFilledMode ? "#10b981" : "#6b7280",
                boxShadow: isFilledMode ? "0 0 8px #10b981" : "none",
                transition: "all 0.3s ease",
              }}
            />
            {isFilledMode ? "mode: filled" : "mode: outline"}
          </button>
        </div>

        {/* Bottom Horizontal Member Selector Dock */}
        <div
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "0.4rem",
            zIndex: 10,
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
                    onClick={() => handleSelectMember(index)}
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

                  {/* Active underline bar */}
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
      </section>
    </>
  );
}
