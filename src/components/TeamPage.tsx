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
    role: "Founder & CEO",
    tagline: "Creative Tech & Interactive Architecture",
    description:
      "Architecting interactive visual platforms, real-time vector animations, and creative canvas systems.",
    shapeKey: "team1",
  },
  {
    name: "Abdullah",
    role: "Co-Founder & Creative Engineer",
    tagline: "Interactive Particles & Vector Dynamics",
    description:
      "Optimizing real-time interactive vectors, particle mechanics, and high-performance layout shaders.",
    shapeKey: "team2",
  },
];

export default function TeamSection() {
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [isFilledMode, setIsFilledMode] = useState(false);

  const activeIdxRef = useRef<number>(0);
  const sectionRef = useRef<HTMLElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const stInstanceRef = useRef<ScrollTrigger | null>(null);

  const handleToggleMode = () => {
    const nextMode = !isFilledMode;
    setIsFilledMode(nextMode);
    window.dispatchEvent(
      new CustomEvent("toggle-rasterizer", { detail: nextMode }),
    );
  };

  const updateActiveMember = useCallback((index: number) => {
    if (activeIdxRef.current === index) return;
    activeIdxRef.current = index;
    setActiveIdx(index);

    if (detailsRef.current) {
      gsap.fromTo(
        detailsRef.current,
        { opacity: 0.3, y: 12 },
        { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" },
      );
    }
  }, []);

  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const contentYRef = useRef(0);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useEffect(() => {
    let animId: number;
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

    const animateMouse = () => {
      mouseRef.current.x = lerp(
        mouseRef.current.x,
        mouseRef.current.targetX,
        0.05,
      );
      mouseRef.current.y = lerp(
        mouseRef.current.y,
        mouseRef.current.targetY,
        0.05,
      );

      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const cY = contentYRef.current;

      const textRotY = mx * 8.0;
      const textRotX = -my * 5.0;
      const textTransX = mx * 12.0;
      const textTransY = -my * 8.0;

      if (detailsRef.current) {
        detailsRef.current.style.transform = `translateY(calc(-50% + ${cY}px)) translate3d(${textTransX.toFixed(1)}px, ${textTransY.toFixed(1)}px, 0px) rotateX(${textRotX.toFixed(2)}deg) rotateY(${textRotY.toFixed(2)}deg)`;
      }

      if (headerRef.current) {
        headerRef.current.style.transform = `translateY(${cY * 0.5}px) translate3d(${(textTransX * 0.4).toFixed(1)}px, ${(textTransY * 0.4).toFixed(1)}px, 0px)`;
      }

      animId = requestAnimationFrame(animateMouse);
    };

    animId = requestAnimationFrame(animateMouse);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Pinned ScrollTrigger Setup
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    // Refresh ScrollTrigger to recalculate exact offsets after all preceding pinned sections mount
    const timer = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 500);

    const ctx = gsap.context(() => {
      const st = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "+=600%",
        pin: true,
        anticipatePin: 1,
        scrub: true,
        onEnter: () => {
          // Bring 3D Canvas face dots container to top layer
          const canvasContainer = document.getElementById("canvas-container");
          if (canvasContainer) {
            canvasContainer.style.zIndex = "10";
          }

          window.dispatchEvent(
            new CustomEvent("dark-progress", { detail: 1.0 }),
          );
          document.documentElement.classList.add("dark-theme");

          const member = TEAM_MEMBERS[activeIdxRef.current];
          window.dispatchEvent(
            new CustomEvent("team-particles", {
              detail: {
                active: true,
                shape: member.shapeKey,
                opacity: 0.95,
                scatterProgress: 0.0,
                yOffset: 0,
              },
            }),
          );
        },
        onEnterBack: () => {
          const canvasContainer = document.getElementById("canvas-container");
          if (canvasContainer) {
            canvasContainer.style.zIndex = "10";
          }

          window.dispatchEvent(
            new CustomEvent("dark-progress", { detail: 1.0 }),
          );
          document.documentElement.classList.add("dark-theme");

          const member = TEAM_MEMBERS[activeIdxRef.current];
          window.dispatchEvent(
            new CustomEvent("team-particles", {
              detail: {
                active: true,
                shape: member.shapeKey,
                opacity: 0.95,
                scatterProgress: 0.0,
                yOffset: 0,
              },
            }),
          );
        },
        onLeave: () => {
          // Keep active: true and scatterProgress: 0.0 for seamless handoff to footer
          window.dispatchEvent(
            new CustomEvent("team-particles", {
              detail: {
                active: true,
                shape: "team2",
                opacity: 0.95,
                scatterProgress: 0.0,
                yOffset: 0,
              },
            }),
          );
        },
        onLeaveBack: () => {
          const canvasContainer = document.getElementById("canvas-container");
          if (canvasContainer) {
            canvasContainer.style.zIndex = "-1";
          }

          window.dispatchEvent(
            new CustomEvent("team-particles", {
              detail: {
                active: false,
                shape: "abdullah",
                opacity: 0,
                scatterProgress: 1.0,
                yOffset: 0,
              },
            }),
          );
        },
        onUpdate: (self) => {
          const p = self.progress;
          const totalMembers = TEAM_MEMBERS.length;
          const idx = Math.min(totalMembers - 1, Math.floor(p * totalMembers));
          updateActiveMember(idx);

          let scatterProgress = 0.0;
          let opacity = 0.95;
          let contentOpacity = 1.0;
          let contentY = 0;

          const ENTER_PORTION = 0.08;
          const EXIT_PORTION = 0.12;

          if (p < ENTER_PORTION) {
            const enterProgress = p / ENTER_PORTION;
            if (enterProgress < 0.5) {
              const explodeProgress = enterProgress / 0.5;
              scatterProgress = Math.pow(explodeProgress, 1.6);
            } else {
              const assembleProgress = (enterProgress - 0.5) / 0.5;
              scatterProgress = Math.pow(1.0 - assembleProgress, 1.6);
            }
            opacity = 0.95;
            contentOpacity = enterProgress;
            contentY = (1.0 - enterProgress) * 25;
          } else if (p > 1.0 - EXIT_PORTION) {
            const exitProgress = (p - (1.0 - EXIT_PORTION)) / EXIT_PORTION;
            if (idx === 0) {
              scatterProgress = Math.pow(exitProgress, 1.6);
            } else {
              scatterProgress = 0.0;
            }
            opacity = 0.95;
            contentOpacity = 1.0 - exitProgress;
            contentY = -exitProgress * 20;
          }

          contentYRef.current = contentY;

          if (detailsRef.current) {
            detailsRef.current.style.opacity = `${contentOpacity}`;
          }

          if (headerRef.current) {
            headerRef.current.style.opacity = `${contentOpacity}`;
          }

          const member = TEAM_MEMBERS[idx];
          window.dispatchEvent(
            new CustomEvent("team-particles", {
              detail: {
                active: true,
                shape: member.shapeKey,
                opacity,
                scatterProgress,
                yOffset: 0,
              },
            }),
          );
        },
      });

      stInstanceRef.current = st;
    }, sectionRef);

    return () => {
      clearTimeout(timer);
      ctx.revert();
    };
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
      <style>{`
        @media (max-width: 900px) {
          .founders-right-panel {
            right: 50% !important;
            top: auto !important;
            bottom: 4rem !important;
            transform: translateX(50%) !important;
            max-width: 90vw !important;
            align-items: center !important;
            text-align: center !important;
          }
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
          backgroundColor: "transparent",
          fontFamily: "var(--font-sans, system-ui, sans-serif)",
          color: "#ffffff",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "3.5rem 2.5rem",
          boxSizing: "border-box",
          zIndex: 20,
        }}
      >
        {/* Clean Top Header (Initially opacity: 0 until pinned scroll enters) */}
        <div
          ref={headerRef}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            maxWidth: "1200px",
            zIndex: 10,
            pointerEvents: "auto",
            opacity: 0,
          }}
        >
          <span
            style={{
              fontSize: "0.85rem",
              fontWeight: 400,
              letterSpacing: "0.1em",
              color: "rgba(255, 255, 255, 0.45)",
              textTransform: "uppercase",
            }}
          >
            The Founders
          </span>
        </div>

        {/* Ultra-Clean Right Panel (Initially opacity: 0 until pinned scroll enters) */}
        <div
          ref={detailsRef}
          className="founders-right-panel"
          style={{
            position: "absolute",
            right: "8vw",
            top: "50%",
            transform: "translateY(-50%)",
            width: "calc(100% - 16vw)",
            maxWidth: "460px",
            textAlign: "left",
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "0.3rem",
            zIndex: 10,
            userSelect: "none",
            pointerEvents: "auto",
            transformStyle: "preserve-3d",
            perspective: "1000px",
            opacity: 0,
          }}
        >
          {/* Role Tag */}
          <span
            style={{
              fontSize: "0.8rem",
              fontWeight: 500,
              color: "#34d399",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              marginBottom: "0.2rem",
            }}
          >
            {activeMember.role}
          </span>

          {/* Founder Name */}
          <h2
            style={{
              fontSize: "clamp(3rem, 6vw, 4.5rem)",
              fontWeight: 700,
              letterSpacing: "-0.02em",
              margin: "0 0 0.4rem 0",
              color: "#ffffff",
              lineHeight: 1.05,
            }}
          >
            {activeMember.name}
          </h2>

          {/* Tagline */}
          <span
            style={{
              fontSize: "0.95rem",
              fontWeight: 400,
              color: "rgba(255, 255, 255, 0.7)",
              marginBottom: "1.2rem",
            }}
          >
            {activeMember.tagline}
          </span>

          {/* Bio Description */}
          <p
            style={{
              fontSize: "1.05rem",
              color: "rgba(255, 255, 255, 0.55)",
              lineHeight: "1.7",
              margin: "0 0 2rem 0",
              fontWeight: 400,
            }}
          >
            {activeMember.description}
          </p>

          {/* Elegant Pill Buttons */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.8rem",
              flexWrap: "wrap",
            }}
          >
            {TEAM_MEMBERS.map((member, index) => {
              const isActive = activeIdx === index;
              return (
                <button
                  key={index}
                  onClick={() => handleSelectMember(index)}
                  style={{
                    background: isActive
                      ? "rgba(255, 255, 255, 0.12)"
                      : "transparent",
                    border: isActive
                      ? "1px solid rgba(255, 255, 255, 0.4)"
                      : "1px solid rgba(255, 255, 255, 0.15)",
                    borderRadius: "30px",
                    color: isActive ? "#ffffff" : "rgba(255, 255, 255, 0.5)",
                    padding: "0.55rem 1.4rem",
                    fontSize: "0.85rem",
                    fontWeight: 500,
                    cursor: "pointer",
                    transition: "all 0.3s ease",
                    fontFamily: "inherit",
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.color = "#ffffff";
                      e.currentTarget.style.borderColor =
                        "rgba(255, 255, 255, 0.3)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.color = "rgba(255, 255, 255, 0.5)";
                      e.currentTarget.style.borderColor =
                        "rgba(255, 255, 255, 0.15)";
                    }
                  }}
                >
                  {member.name}
                </button>
              );
            })}

            <button
              onClick={handleToggleMode}
              style={{
                background: "transparent",
                border: "1px solid rgba(255, 255, 255, 0.15)",
                borderRadius: "30px",
                color: "rgba(255, 255, 255, 0.5)",
                padding: "0.55rem 1.2rem",
                fontSize: "0.85rem",
                fontWeight: 400,
                cursor: "pointer",
                transition: "all 0.3s ease",
                fontFamily: "inherit",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = "#ffffff";
                e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.3)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = "rgba(255, 255, 255, 0.5)";
                e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.15)";
              }}
            >
              {isFilledMode ? "Filled" : "Outline"}
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
