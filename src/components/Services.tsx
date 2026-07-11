"use client";
import { useRef, useEffect, useState } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/dist/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const SERVICES_DATA = [
  {
    num: "01",
    title: "Spatial UI/UX & Identity",
    desc: "Crafting immersive visual narratives and interactive environments. We blend functional minimalism with rich art direction to build memorable digital brand ecosystems.",
    previewCode: "const branding = { space: 'spatial', ux: 'immersive', focus: 'minimal' };"
  },
  {
    num: "02",
    title: "Creative Engineering",
    desc: "Developing high-performance, custom WebGL/Three.js environments, bespoke shaders, and fluid layout frameworks to bring complex architectural visions to life.",
    previewCode: "const shaders = new CustomThreeJSScene({ noise: 'simplex', speed: 1.5 });"
  },
  {
    num: "03",
    title: "Procedural Intelligence Systems",
    desc: "Designing intelligent data visualization layers, procedural node networks, and real-time semantic agent clusters that translate database systems into interactive art.",
    previewCode: "const agents = new NeuralNodeCluster({ density: 400, connections: 'dynamic' });"
  },
  {
    num: "04",
    title: "High-Performance Mobile Infrastructure",
    desc: "Building low-latency native mobile applications with custom spatial gesture interfaces, robust cryptography, and hardware-accelerated rendering.",
    previewCode: "const appCore = new MobileTransactionEngine({ security: 'aes-gcm-256' });"
  }
];

export const Services = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const marvelTextRef = useRef<HTMLDivElement>(null);
  const servicesSectionRef = useRef<HTMLDivElement>(null);
  
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // High-fidelity background gradients/stripes to simulate flashing "images" inside text
  const frames = [
    "linear-gradient(135deg, #ef4444 0%, #3b82f6 100%)",
    "repeating-linear-gradient(45deg, #10b981 0px, #10b981 10px, #06b6d4 10px, #06b6d4 20px)",
    "radial-gradient(circle, #f59e0b 20%, #8b5cf6 80%)",
    "linear-gradient(90deg, #ec4899 0%, #ef4444 50%, #f59e0b 100%)",
    "repeating-linear-gradient(90deg, #3b82f6 0px, #3b82f6 15px, #1e1b4b 15px, #1e1b4b 30px)",
    "linear-gradient(45deg, #06b6d4 0%, #10b981 100%)",
    "radial-gradient(circle, #ec4899 10%, #111 90%)",
    "linear-gradient(180deg, #ef4444 0%, #f59e0b 100%)",
    "repeating-linear-gradient(-45deg, #8b5cf6 0px, #8b5cf6 8px, #312e81 8px, #312e81 16px)",
    "linear-gradient(135deg, #10b981 0%, #3b82f6 100%)",
    "radial-gradient(circle, #f59e0b 30%, #ef4444 70%)",
    "linear-gradient(90deg, #8b5cf6 0%, #ec4899 100%)",
  ];

  useEffect(() => {
    const container = containerRef.current;
    const marvelText = marvelTextRef.current;
    if (!container || !marvelText) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: container,
          start: "top top",
          end: "+=220%",
          scrub: true,
          pin: true,
        }
      });

      // 1. Marvel flipbook sequence (0% -> 60% of scroll progress)
      const frameCount = frames.length;
      const step = 0.55 / frameCount;

      frames.forEach((frameBg, i) => {
        const tStart = i * step;
        tl.set(marvelText, {
          backgroundImage: frameBg,
          backgroundClip: "text",
          WebkitBackgroundClip: "text",
          color: "transparent",
        }, tStart);
      });

      // 2. Transition from flipbook to clean solid white logo
      tl.set(marvelText, {
        backgroundImage: "none",
        backgroundClip: "unset",
        WebkitBackgroundClip: "unset",
        color: "#ffffff",
        textShadow: "0 0 35px rgba(255, 255, 255, 0.7)",
      }, 0.58);

      // 3. Zoom out / Scale down the logo and fade out the intro section
      tl.to(marvelText, {
        scale: 0.8,
        opacity: 0,
        y: -100,
        ease: "power2.inOut",
        duration: 0.35,
      }, 0.75);

      // 4. Slide up the Services list
      tl.fromTo(
        servicesSectionRef.current,
        { y: 200, opacity: 0 },
        { y: 0, opacity: 1, ease: "power3.out", duration: 0.4 },
        0.8
      );

    }, container);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        position: "relative",
        minHeight: "100vh",
        width: "100%",
        backgroundColor: "#000000",
        overflow: "hidden",
        zIndex: 2,
      }}
    >
      {/* 1. Marvel Logo Container */}
      <div
        ref={marvelTextRef}
        style={{
          position: "absolute",
          left: "50%",
          top: "40%",
          transform: "translate(-50%, -50%) scale(5.5)",
          fontSize: "clamp(2rem, 5.5vw, 3.8rem)",
          fontWeight: 900,
          letterSpacing: "-0.04em",
          zIndex: 1,
          whiteSpace: "nowrap",
          fontFamily: "inherit",
          textAlign: "center",
          backgroundSize: "cover",
          backgroundPosition: "center",
          transition: "text-shadow 0.4s ease, color 0.4s ease",
          pointerEvents: "none",
        }}
      >
        ARVEX
      </div>

      {/* 2. Services List Area */}
      <div
        ref={servicesSectionRef}
        style={{
          position: "absolute",
          top: "10%",
          left: "50%",
          transform: "translateX(-50%)",
          width: "90%",
          maxWidth: "1100px",
          opacity: 0,
          zIndex: 2,
        }}
      >
        <span
          style={{
            fontSize: "0.75rem",
            textTransform: "uppercase",
            letterSpacing: "0.25em",
            color: "#64748b",
            display: "block",
            marginBottom: "3rem",
            fontWeight: 700,
          }}
        >
          03 / CAPABILITIES & SYSTEM SERVICES
        </span>

        {/* Lines layout */}
        <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
          {SERVICES_DATA.map((srv, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <div
                key={idx}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{
                  position: "relative",
                  padding: "2.5rem 0",
                  borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                  borderBottom: idx === SERVICES_DATA.length - 1 ? "1px solid rgba(255, 255, 255, 0.1)" : "none",
                  cursor: "none",
                  transition: "background-color 0.3s ease",
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: "2rem",
                }}
              >
                {/* Number & Title */}
                <div style={{ display: "flex", gap: "2.5rem", alignItems: "baseline", flex: 1 }}>
                  <span
                    style={{
                      fontFamily: "monospace",
                      fontSize: "1rem",
                      color: isHovered ? "#22c55e" : "#64748b",
                      transition: "color 0.3s",
                    }}
                  >
                    {srv.num}
                  </span>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
                    <h3
                      style={{
                        fontSize: "clamp(1.5rem, 3.5vw, 2.2rem)",
                        fontWeight: 700,
                        color: isHovered ? "#ffffff" : "#cbd5e1",
                        transition: "color 0.3s, transform 0.3s",
                        transform: isHovered ? "translateX(10px)" : "none",
                      }}
                    >
                      {srv.title}
                    </h3>
                    <p
                      style={{
                        fontSize: "0.95rem",
                        color: "#64748b",
                        maxWidth: "600px",
                        lineHeight: 1.6,
                        opacity: isHovered ? 1.0 : 0.6,
                        transition: "opacity 0.3s, color 0.3s",
                      }}
                    >
                      {srv.desc}
                    </p>
                  </div>
                </div>

                {/* Floating Preview Card inside each row */}
                <div
                  style={{
                    width: "260px",
                    height: "110px",
                    borderRadius: "12px",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                    backgroundColor: "rgba(10, 10, 15, 0.8)",
                    padding: "1rem",
                    fontSize: "0.65rem",
                    fontFamily: "monospace",
                    color: "#a78bfa",
                    opacity: isHovered ? 1 : 0.05,
                    transform: isHovered ? "scale(1.04) rotate(1deg)" : "scale(0.95)",
                    transition: "opacity 0.4s ease, transform 0.4s ease, border-color 0.3s",
                    boxShadow: isHovered ? "0 8px 30px rgba(139, 92, 246, 0.15)" : "none",
                    borderColor: isHovered ? "rgba(139, 92, 246, 0.4)" : "rgba(255,255,255,0.1)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", color: "#64748b" }}>
                    <span>SYSTEM SHELL</span>
                    <span style={{ color: "#22c55e" }}>ONLINE</span>
                  </div>
                  <div style={{ wordBreak: "break-all", color: "#cbd5e1" }}>
                    {srv.previewCode}
                  </div>
                  <div style={{ display: "flex", gap: "4px" }}>
                    <div style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#ef4444" }} />
                    <div style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#f59e0b" }} />
                    <div style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#22c55e" }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
