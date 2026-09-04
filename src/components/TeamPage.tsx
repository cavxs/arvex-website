"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import ScrollTrigger from "gsap/dist/ScrollTrigger";
import { getParallaxState } from "@/utils/parallaxInput";
import { isMobilePhone } from "@/hooks/useIsMobilePhone";
import { SITE_CONFIG } from "@/config/site";

gsap.registerPlugin(ScrollTrigger);

interface TeamMember {
  name: string;
  role: string;
  tagline: string;
  description: string;
  shapeKey: string;
  skills: string[];
}

const TEAM_MEMBERS: TeamMember[] = [
  {
    name: "Nuaimi",
    role: "Lead Programmer & Engineer",
    tagline: "Systems Architecture & Core Development",
    description:
      "Architecting interactive platforms, real-time engines, WebGPU canvas systems, and scalable full-stack software.",
    shapeKey: "team1",
    skills: [
      "Lead Architecture",
      "Full-Stack Dev",
      "WebGPU & Shaders",
      "Systems Engineering",
      "Interactive Canvas",
      "Performance Opt",
    ],
  },
  {
    name: "Najm",
    role: "Programmer & Manager",
    tagline: "Software Engineering & Operations",
    description:
      "Managing product lifecycles, cross-functional operations, frontend development, and project execution.",
    shapeKey: "team2",
    skills: [
      "Software Engineering",
      "Product Management",
      "Operations & Strategy",
      "Frontend Dev",
      "Project Delivery",
      "Technical Leadership",
    ],
  },
];

export default function TeamSection() {
  const [mounted, setMounted] = useState(false);
  const [activeIdx, setActiveIdx] = useState<number>(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeIdxRef = useRef<number>(0);
  const sectionRef = useRef<HTMLElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLSpanElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const taglineRef = useRef<HTMLSpanElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const skillsRef = useRef<HTMLDivElement>(null);
  const stInstanceRef = useRef<ScrollTrigger | null>(null);
  const isInsideSectionRef = useRef<boolean>(false);

  const showPanel = useCallback(() => {
    if (detailsRef.current) {
      gsap.killTweensOf(detailsRef.current);
      detailsRef.current.style.visibility = "visible";
      detailsRef.current.style.pointerEvents = "auto";
      gsap.to(detailsRef.current, {
        opacity: 1,
        duration: 0.4,
        ease: "power2.out",
      });
    }
  }, []);

  const hidePanel = useCallback(() => {
    if (detailsRef.current) {
      gsap.killTweensOf(detailsRef.current);
      gsap.to(detailsRef.current, {
        opacity: 0,
        duration: 0.3,
        ease: "power2.in",
        onComplete: () => {
          if (detailsRef.current) {
            detailsRef.current.style.visibility = "hidden";
            detailsRef.current.style.pointerEvents = "none";
          }
        },
      });
    }
  }, []);

  const updateActiveMember = useCallback((index: number) => {
    if (activeIdxRef.current === index) return;
    activeIdxRef.current = index;
    setActiveIdx(index);

    if (contentRef.current) {
      gsap.fromTo(
        contentRef.current,
        { opacity: 0.3, y: 10 },
        { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" },
      );
    }
  }, []);

  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isMobilePhone()) return;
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
      const parallax = getParallaxState();
      if (isMobilePhone()) {
        mouseRef.current.targetX = parallax.isGyroActive ? parallax.targetX : 0;
        mouseRef.current.targetY = parallax.isGyroActive ? parallax.targetY : 0;
      } else if (parallax.isGyroActive) {
        mouseRef.current.targetX = parallax.targetX;
        mouseRef.current.targetY = parallax.targetY;
      }

      mouseRef.current.x = lerp(
        mouseRef.current.x,
        mouseRef.current.targetX,
        0.06,
      );
      mouseRef.current.y = lerp(
        mouseRef.current.y,
        mouseRef.current.targetY,
        0.06,
      );

      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      // 1. Text above it (Role tag): subtle background floating layer
      if (roleRef.current) {
        roleRef.current.style.transform = `translate3d(${(mx * 8.0).toFixed(1)}px, ${(-my * 5.0).toFixed(1)}px, 10px)`;
      }

      // 2. Najm / Ibrahim Heading: bold 3D foreground prominence & tilt
      if (nameRef.current) {
        nameRef.current.style.transform = `translate3d(${(mx * 24.0).toFixed(1)}px, ${(-my * 15.0).toFixed(1)}px, 45px) rotateX(${(-my * 9.0).toFixed(2)}deg) rotateY(${(mx * 11.0).toFixed(2)}deg)`;
      }

      // 3. Tagline text below heading: mid-layer depth
      if (taglineRef.current) {
        taglineRef.current.style.transform = `translate3d(${(mx * 16.0).toFixed(1)}px, ${(-my * 10.0).toFixed(1)}px, 25px) rotateX(${(-my * 4.0).toFixed(2)}deg) rotateY(${(mx * 5.0).toFixed(2)}deg)`;
      }

      // 4. Description bio paragraph: smooth reading layer
      if (descRef.current) {
        descRef.current.style.transform = `translate3d(${(mx * 12.0).toFixed(1)}px, ${(-my * 7.5).toFixed(1)}px, 15px)`;
      }

      // 5. Skill pills below it: highest spatial depth floating chips
      if (skillsRef.current) {
        skillsRef.current.style.transform = `translate3d(${(mx * 28.0).toFixed(1)}px, ${(-my * 18.0).toFixed(1)}px, 60px) rotateX(${(-my * 7.0).toFixed(2)}deg) rotateY(${(mx * 9.0).toFixed(2)}deg)`;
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

    const ctx = gsap.context(() => {
      const isMobileDevice =
        isMobilePhone() ||
        (typeof window !== "undefined" &&
          (window.innerWidth < 768 ||
            window.matchMedia("(pointer: coarse)").matches));

      const teamScrollDuration = isMobileDevice
        ? (SITE_CONFIG.team.mobileScrollDurationPercent ?? 300)
        : (SITE_CONFIG.team.scrollDurationPercent ?? 600);

      const st = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: `+=${teamScrollDuration}%`,
        pin: true,
        scrub: true,
        onEnter: () => {
          isInsideSectionRef.current = true;
          // Bring 3D Canvas face dots container to layer above footer background
          const canvasContainer = document.getElementById("canvas-container");
          if (canvasContainer) {
            canvasContainer.style.display = "block";
            canvasContainer.style.zIndex = "55";
          }

          window.dispatchEvent(
            new CustomEvent("particles-hidden", { detail: false }),
          );

          window.dispatchEvent(
            new CustomEvent("dark-progress", { detail: 1.0 }),
          );
          document.documentElement.classList.add("dark-theme");

          const member = TEAM_MEMBERS[activeIdxRef.current];
          showPanel();
          window.dispatchEvent(
            new CustomEvent("team-particles", {
              detail: {
                active: true,
                shape: member.shapeKey,
                opacity: 0.95,
                scatterProgress: 0.0,
                yOffset: 0,
                entranceFlyIn: member.shapeKey === "team1",
              },
            }),
          );
        },
        onEnterBack: () => {
          isInsideSectionRef.current = true;
          const canvasContainer = document.getElementById("canvas-container");
          if (canvasContainer) {
            canvasContainer.style.display = "block";
            canvasContainer.style.zIndex = "55";
          }

          window.dispatchEvent(
            new CustomEvent("particles-hidden", { detail: false }),
          );

          window.dispatchEvent(
            new CustomEvent("dark-progress", { detail: 1.0 }),
          );
          document.documentElement.classList.add("dark-theme");

          const member = TEAM_MEMBERS[activeIdxRef.current];
          showPanel();
          window.dispatchEvent(
            new CustomEvent("team-particles", {
              detail: {
                active: true,
                shape: member.shapeKey,
                opacity: 0.95,
                scatterProgress: 0.0,
                yOffset: 0,
                entranceFlyIn: member.shapeKey === "team1",
              },
            }),
          );
        },
        onLeave: () => {
          isInsideSectionRef.current = false;
          hidePanel();
          // Keep active: true for seamless handoff to footer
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
          hidePanel();
          isInsideSectionRef.current = false;

          // Dispatch team-particles exit fly-out (dots fly back outward in reverse)
          window.dispatchEvent(
            new CustomEvent("team-particles", {
              detail: {
                active: true,
                shape: "team1",
                opacity: 0.95,
                exitFlyOut: true,
              },
            }),
          );

          setTimeout(() => {
            if (!isInsideSectionRef.current) {
              const canvasContainer = document.getElementById("canvas-container");
              if (canvasContainer) {
                canvasContainer.style.zIndex = "-1";
              }
              window.dispatchEvent(
                new CustomEvent("team-particles", {
                  detail: {
                    active: false,
                    shape: "team1",
                    opacity: 0,
                    scatterProgress: 0.0,
                    yOffset: 0,
                  },
                }),
              );
            }
          }, 700);
        },
        onUpdate: (self) => {
          const p = self.progress;
          const totalMembers = TEAM_MEMBERS.length;
          const idx = Math.min(totalMembers - 1, Math.floor(p * totalMembers));
          updateActiveMember(idx);

          if (detailsRef.current && (detailsRef.current.style.visibility === "hidden" || detailsRef.current.style.opacity === "0")) {
            showPanel();
          }

          const member = TEAM_MEMBERS[idx];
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
      });

      stInstanceRef.current = st;
    }, sectionRef);

    return () => {
      ctx.revert();
    };
  }, [updateActiveMember, showPanel, hidePanel]);

  const activeMember = TEAM_MEMBERS[activeIdx];

  return (
    <>
      <style>{`
        .founders-right-panel {
          position: fixed !important;
          right: 8vw !important;
          top: 50% !important;
          transform: translateY(-50%) !important;
          width: calc(100% - 16vw) !important;
          max-width: 480px !important;
          z-index: 55 !important;
        }

        @media (max-width: 900px) {
          .founders-right-panel {
            right: 50% !important;
            left: auto !important;
            top: auto !important;
            bottom: calc(2rem + env(safe-area-inset-bottom, 0px)) !important;
            transform: translate(50%, 0) !important;
            max-width: 94vw !important;
            width: 94vw !important;
          }

          .founders-content-inner {
            align-items: center !important;
            text-align: center !important;
            gap: 0.3rem !important;
          }

          .founders-role {
            font-size: 0.82rem !important;
            letter-spacing: 0.12em !important;
            color: rgba(255, 255, 255, 0.75) !important;
            background: rgba(255, 255, 255, 0.08) !important;
            border: 1px solid rgba(255, 255, 255, 0.16) !important;
            padding: 0.32rem 0.95rem !important;
            border-radius: 9999px !important;
            margin-bottom: 0.25rem !important;
            display: inline-block !important;
            font-weight: 600 !important;
            text-transform: uppercase !important;
          }

          .founders-name {
            font-size: clamp(3.2rem, 12vw, 4.4rem) !important;
            font-weight: 850 !important;
            margin: 0 0 0.15rem 0 !important;
            letter-spacing: -0.04em !important;
            color: #ffffff !important;
            line-height: 1.0 !important;
            text-shadow: 0 4px 28px rgba(0, 0, 0, 0.7) !important;
          }

          .founders-tagline {
            font-size: 1.05rem !important;
            color: rgba(255, 255, 255, 0.75) !important;
            margin-bottom: 0.85rem !important;
            font-weight: 450 !important;
            line-height: 1.3 !important;
          }

          /* Hide long bio paragraph on mobile for high-impact clarity */
          .founders-desc {
            display: none !important;
          }

          .founders-skills {
            justify-content: center !important;
            gap: 0.45rem !important;
            margin-top: 0.1rem !important;
          }

          .founders-skill-pill {
            padding: 0.45rem 1.05rem !important;
            font-size: 0.88rem !important;
            font-weight: 500 !important;
            border-radius: 24px !important;
            background: rgba(255, 255, 255, 0.06) !important;
            border: 1px solid rgba(255, 255, 255, 0.14) !important;
            color: rgba(255, 255, 255, 0.9) !important;
          }

          /* Only show the top 3 core focus skills on mobile to keep a clean 1-row layout */
          .founders-skill-pill:nth-child(n+4) {
            display: none !important;
          }
        }
      `}</style>

      {/* Team Pinning Section for ScrollTrigger */}
      <section
        id="team"
        ref={sectionRef}
        style={{
          position: "relative",
          height: "100dvh",
          width: "100%",
          overflow: "hidden",
          backgroundColor: "transparent",
          fontFamily: "var(--font-sans, system-ui, sans-serif)",
          color: "#ffffff",
          pointerEvents: "none",
          zIndex: 20,
        }}
      />

      {/* Fixed Presentation Layer rendered via Portal (never scrolls as raw DOM) */}
      {mounted &&
        createPortal(
          <div
            ref={detailsRef}
            className="founders-right-panel"
            style={{
              position: "fixed",
              right: "8vw",
              top: "50%",
              transform: "translateY(-50%)",
              width: "calc(100% - 16vw)",
              maxWidth: "480px",
              zIndex: 55,
              userSelect: "none",
              pointerEvents: "none",
              opacity: 0,
              visibility: "hidden",
            }}
          >
            <div
              ref={contentRef}
              className="founders-content-inner"
              style={{
                width: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: "0.3rem",
                textAlign: "left",
                transformStyle: "preserve-3d",
                perspective: "1000px",
              }}
            >
              {/* Role Tag (Text above heading) */}
              <span
                ref={roleRef}
                className="founders-role"
                style={{
                  fontSize: "0.8rem",
                  fontWeight: 500,
                  color: "rgba(255, 255, 255, 0.55)",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  marginBottom: "0.2rem",
                  willChange: "transform",
                  transformStyle: "preserve-3d",
                }}
              >
                {activeMember.role}
              </span>

              {/* Najm / Ibrahim Heading */}
              <h2
                ref={nameRef}
                className="founders-name"
                style={{
                  fontSize: "clamp(1.6rem, 6vw, 4.5rem)",
                  fontWeight: 700,
                  letterSpacing: "-0.02em",
                  margin: "0 0 0.4rem 0",
                  color: "#ffffff",
                  lineHeight: 1.05,
                  willChange: "transform",
                  transformStyle: "preserve-3d",
                }}
              >
                {activeMember.name}
              </h2>

              {/* Tagline */}
              <span
                ref={taglineRef}
                className="founders-tagline"
                style={{
                  fontSize: "0.95rem",
                  fontWeight: 400,
                  color: "rgba(255, 255, 255, 0.7)",
                  marginBottom: "1rem",
                  willChange: "transform",
                  transformStyle: "preserve-3d",
                }}
              >
                {activeMember.tagline}
              </span>

              {/* Bio Description */}
              <p
                ref={descRef}
                className="founders-desc"
                style={{
                  fontSize: "1.05rem",
                  color: "rgba(255, 255, 255, 0.55)",
                  lineHeight: "1.7",
                  margin: "0 0 1.5rem 0",
                  fontWeight: 400,
                  willChange: "transform",
                  transformStyle: "preserve-3d",
                }}
              >
                {activeMember.description}
              </p>

              {/* Skill Bubbles (Pills below it) */}
              <div
                ref={skillsRef}
                className="founders-skills"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  flexWrap: "wrap",
                  willChange: "transform",
                  transformStyle: "preserve-3d",
                }}
              >
                {activeMember.skills.map((skill, index) => (
                  <span
                    key={index}
                    className="founders-skill-pill"
                    style={{
                      background: "rgba(255, 255, 255, 0.05)",
                      border: "1px solid rgba(255, 255, 255, 0.14)",
                      borderRadius: "24px",
                      color: "rgba(255, 255, 255, 0.85)",
                      padding: "0.45rem 1rem",
                      fontSize: "0.8rem",
                      fontWeight: 500,
                      letterSpacing: "0.02em",
                      backdropFilter: "blur(10px)",
                      transition: "all 0.3s ease",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.45rem",
                      boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor =
                        "rgba(255, 255, 255, 0.4)";
                      e.currentTarget.style.color = "#ffffff";
                      e.currentTarget.style.background =
                        "rgba(255, 255, 255, 0.12)";
                      e.currentTarget.style.transform = "translateY(-2px)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor =
                        "rgba(255, 255, 255, 0.14)";
                      e.currentTarget.style.color =
                        "rgba(255, 255, 255, 0.85)";
                      e.currentTarget.style.background =
                        "rgba(255, 255, 255, 0.05)";
                      e.currentTarget.style.transform = "translateY(0px)";
                    }}
                  >
                    <span
                      style={{
                        width: "5px",
                        height: "5px",
                        borderRadius: "50%",
                        backgroundColor: "rgba(255, 255, 255, 0.6)",
                        boxShadow: "0 0 6px rgba(255, 255, 255, 0.4)",
                      }}
                    />
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
