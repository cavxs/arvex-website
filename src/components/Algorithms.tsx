"use client";
import React, { useRef, useEffect, useCallback, useState } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/dist/ScrollTrigger";
import { SITE_CONFIG } from "@/config/site";

gsap.registerPlugin(ScrollTrigger);

const GLITCH_CHARS = "!@#$%^&*_+-=|;<>?/~0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export const Algorithms = ({
  bgAppsRef,
  headingRef,
}: {
  bgAppsRef: React.RefObject<HTMLDivElement | null>;
  headingRef: React.RefObject<HTMLDivElement | null>;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollIndicationRef = useRef<HTMLDivElement>(null);


  const currentTextRef = useRef("ALGORITHMS");

  const resetAlgorithms = useCallback(() => {
    window.dispatchEvent(new CustomEvent("team-particles", { detail: { active: false, shape: "abdullah", opacity: 0 } }));
    window.dispatchEvent(new CustomEvent("matrix-mode", { detail: false }));
    window.dispatchEvent(new CustomEvent("matrix-progress", { detail: 0 }));
    window.dispatchEvent(new CustomEvent("particles-hidden", { detail: false }));

    gsap.killTweensOf(headingRef.current);

    const whiteBg = document.getElementById("white-bg-window");
    if (whiteBg) {
      gsap.killTweensOf(whiteBg);
      gsap.set(whiteBg, { x: "-100vw", y: 0 });
    }

    if (bgAppsRef.current) {
      gsap.killTweensOf(bgAppsRef.current);
      gsap.set(bgAppsRef.current, { x: 0, y: 0, scale: 1 });
    }

    const isMobile = typeof window !== "undefined" ? window.innerWidth < 768 : false;
    if (headingRef.current) {
      gsap.set(headingRef.current, {
        clearProps: "color,textShadow,backgroundImage,backgroundClip,WebkitBackgroundClip",
        left: isMobile ? "20%" : "12vw",
        top: isMobile ? "9vh" : "12vh",
        xPercent: 0,
        yPercent: -50,
        scale: 3.5,
        x: 0,
        y: 0,
        transformOrigin: "left center"
      });
      headingRef.current.style.opacity = "0";
      headingRef.current.textContent = "ALGORITHMS";
      headingRef.current.style.color = "#ffffff";
      headingRef.current.style.textShadow = "none";
      currentTextRef.current = "ALGORITHMS";
    }

    if (scrollIndicationRef.current) {
      scrollIndicationRef.current.style.opacity = "0";
    }

    document.documentElement.classList.add("dark-theme");
  }, [headingRef, bgAppsRef]);

  useEffect(() => {
    const handleReset = () => {
      resetAlgorithms();
    };
    window.addEventListener("reset-algorithms", handleReset);
    return () => window.removeEventListener("reset-algorithms", handleReset);
  }, [resetAlgorithms]);

  // Initial mount configurations
  useEffect(() => {
    if (headingRef.current) {
      headingRef.current.textContent = "ALGORITHMS";
      currentTextRef.current = "ALGORITHMS";

      const isMobile = window.innerWidth < 768;
      gsap.set(headingRef.current, {
        left: isMobile ? "20%" : "12vw",
        top: isMobile ? "9vh" : "12vh",
        xPercent: 0,
        transformOrigin: "left center"
      });
    }
  }, [headingRef]);

  // Scroll triggers setup
  useEffect(() => {
    let lastMatrixP = -1;
    let lastMatrixMode: boolean | null = null;

    const ctx = gsap.context(() => {
      const section = containerRef.current;
      if (!section) return;

      // 1. Transition from Apps to Algorithms
      ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "top top",
        scrub: true,
        onEnter: () => {
          window.dispatchEvent(new CustomEvent("particles-hidden", { detail: true }));
        },
        onLeaveBack: () => {
          resetAlgorithms();
          window.dispatchEvent(new CustomEvent("particles-hidden", { detail: false }));
        },
        onUpdate: (self) => {
          const p = self.progress;
          const tP = Math.min(1.0, p / 0.6);

          const delay = 0.60;
          const matrixP = p > delay ? Math.min(1.0, (p - delay) / (1.0 - delay)) : 0.0;
          if (Math.abs(matrixP - lastMatrixP) > 0.01) {
            window.dispatchEvent(new CustomEvent("matrix-progress", { detail: matrixP }));
            lastMatrixP = matrixP;
          }

          const whiteBg = document.getElementById("white-bg-window");
          if (whiteBg) {
            gsap.set(whiteBg, { x: "-100vw", y: 0 });
          }

          if (headingRef.current) {
            const scaleVal = 0.2 + 3.3 * tP;
            // Delay the start of the fade-in to p=0.45 and make it last until p=1.0
            const headingOpacity = p > 0.45 ? Math.min(1, (p - 0.45) / 0.55) : 0;
            gsap.set(headingRef.current, {
              scale: scaleVal,
              opacity: headingOpacity,
              y: (1 - tP) * 150
            });
          }

          if (self.direction === 1) {
            window.dispatchEvent(new CustomEvent("dark-progress", { detail: 1.0 }));
          }
          document.documentElement.classList.add("dark-theme");
        }
      });

      // 2. Pinned Algorithms Section Timeline
      const isMobileDevice =
        typeof window !== "undefined" &&
        (window.innerWidth < 768 ||
          window.matchMedia("(pointer: coarse)").matches);

      const algoScrollDuration = isMobileDevice
        ? (SITE_CONFIG.algorithms.mobileScrollDurationPercent ?? 880)
        : SITE_CONFIG.algorithms.scrollDurationPercent;

      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: `+=${algoScrollDuration}%`,
        scrub: true,
        pin: true,
        onUpdate: (self) => {
          const p = self.progress;
          // Compute matrix text stage dynamically from SITE_CONFIG.algorithms.stages
          const stages = SITE_CONFIG.algorithms.stages;
          let stage = 0;
          let stageP = 0;
          for (let i = 0; i < stages.length; i++) {
            const s = stages[i];
            if (p >= s.start && (p < s.end || i === stages.length - 1)) {
              stage = s.index;
              stageP = Math.max(0, Math.min(1, (p - s.start) / (s.end - s.start)));
              break;
            }
          }

          window.dispatchEvent(
            new CustomEvent("matrix-stage-change", {
              detail: { stage, stageProgress: stageP, totalProgress: p }
            })
          );

          // Matrix binary canvas progress smoothly hands off as scroll exits section
          const exitP = SITE_CONFIG.algorithms.exitProgress;
          const targetMatrixP = p > exitP ? Math.max(0, 1.0 - (p - exitP) / (1.0 - exitP)) : 1.0;
          if (Math.abs(targetMatrixP - lastMatrixP) > 0.01) {
            window.dispatchEvent(new CustomEvent("matrix-progress", { detail: targetMatrixP }));
            lastMatrixP = targetMatrixP;
          }

          const isMatrixActive = p < 0.96;
          if (lastMatrixMode !== isMatrixActive) {
            window.dispatchEvent(new CustomEvent("matrix-mode", { detail: isMatrixActive }));
            lastMatrixMode = isMatrixActive;
          }
        },
        onToggle: (self) => {
          if (self.isActive) {
            window.dispatchEvent(new CustomEvent("particles-hidden", { detail: true }));
          } else {
            window.dispatchEvent(new CustomEvent("particles-hidden", { detail: false }));
            if (self.direction === -1) {
              window.dispatchEvent(new CustomEvent("matrix-mode", { detail: false }));
              lastMatrixMode = false;
            }
          }
        }
      });
    }, containerRef);

    return () => ctx.revert();
  }, [resetAlgorithms, headingRef, bgAppsRef]);

  return (
    <div
      ref={containerRef}
      id="algorithms"
      style={{
        position: "relative",
        height: "100dvh",
        width: "100%",
        overflow: "hidden",
        backgroundColor: "#030306",
      }}
    >
      {/* Floating neon circuitry background accents */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.05,
          backgroundImage: `radial-gradient(circle at 20% 30%, #10b981 1px, transparent 1px),
                            radial-gradient(circle at 75% 60%, #10b981 1.5px, transparent 1.5px)`,
          backgroundSize: "40px 40px",
          pointerEvents: "none"
        }}
      />
    </div>
  );
};
