"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

export default function Loader({
  ready,
  onComplete,
}: {
  ready: boolean;
  onComplete: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const logoWrapperRef = useRef<HTMLDivElement>(null);
  const logoGrayRef = useRef<HTMLHeadingElement>(null);
  const logoWhiteRef = useRef<HTMLHeadingElement>(null);
  const percentRef = useRef<HTMLDivElement>(null);

  const [progress, setProgress] = useState(0);
  const progressValRef = useRef(0);
  const targetProgressRef = useRef(15);
  const readyRef = useRef(ready);
  const splashStartedRef = useRef(false);

  useEffect(() => {
    readyRef.current = ready;
    if (ready) {
      targetProgressRef.current = 100;
    }
  }, [ready]);

  useEffect(() => {
    const handleLoadingProgress = (e: Event) => {
      const p = (e as CustomEvent).detail;
      if (typeof p === "number") {
        targetProgressRef.current = Math.max(targetProgressRef.current, p);
      }
    };
    window.addEventListener("loading-progress", handleLoadingProgress);
    return () => {
      window.removeEventListener("loading-progress", handleLoadingProgress);
    };
  }, []);

  useEffect(() => {
    // Disable scrolling during intro loading
    document.body.style.overflow = "hidden";

    // Set initial center layout
    if (logoWrapperRef.current) {
      gsap.set(logoWrapperRef.current, {
        left: "50%",
        top: "50%",
        xPercent: -50,
        yPercent: -50,
      });
    }

    let animId: number;

    const updateProgress = () => {
      const target = targetProgressRef.current;
      const current = progressValRef.current;

      if (current < target) {
        // Continuous smooth interpolation matching real loading progress
        const diff = target - current;
        const step = Math.max(0.4, diff * 0.08);
        progressValRef.current = Math.min(target, current + step);
        setProgress(Math.floor(progressValRef.current));
      }

      // ONLY start splash sequence when progress reaches 100% AND canvas is ready
      if (
        progressValRef.current >= 99.5 &&
        readyRef.current &&
        !splashStartedRef.current
      ) {
        progressValRef.current = 100;
        setProgress(100);
        splashStartedRef.current = true;
        triggerSplashSequence();
      } else {
        animId = requestAnimationFrame(updateProgress);
      }
    };

    animId = requestAnimationFrame(updateProgress);

    return () => {
      cancelAnimationFrame(animId);
      document.body.style.overflow = "";
    };
  }, []);

  const triggerSplashSequence = () => {
    const tl = gsap.timeline();

    // 1. Fade out percentage text softly
    tl.to(percentRef.current, {
      opacity: 0,
      y: 10,
      duration: 0.35,
      ease: "power2.out",
    });

    // 2. Expand & shift logo to final splash position
    tl.to(logoWrapperRef.current, {
      left: "50vw",
      top: "30vh",
      xPercent: -50,
      yPercent: -50,
      duration: 0.95,
      ease: "expo.inOut",
    });

    tl.to(
      [logoGrayRef.current, logoWhiteRef.current],
      {
        fontSize: "24vw",
        duration: 0.95,
        ease: "expo.inOut",
      },
      "<",
    );

    // 3. Slide up dark curtain
    tl.to(
      containerRef.current,
      {
        clipPath: "inset(0% 0% 100% 0%)",
        duration: 1.15,
        ease: "expo.inOut",
        onComplete: () => {
          document.body.style.overflow = "";
          onComplete();
        },
      },
      "-=0.25",
    );
  };

  return (
    <div
      ref={containerRef}
      id="loader-container"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "#0a0a0c",
        zIndex: 9999,
        clipPath: "inset(0% 0% 0% 0%)",
        overflow: "hidden",
        pointerEvents: "none",
      }}
    >
      <div
        ref={logoWrapperRef}
        style={{
          position: "fixed",
          left: "50%",
          top: "50%",
          transform: "translate(-50%, -50%)",
          padding: "0.3em 0.15em",
          whiteSpace: "nowrap",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          pointerEvents: "none",
        }}
      >
        <div style={{ position: "relative", display: "inline-block" }}>
          {/* Base Grayed-Out Text */}
          <h1
            ref={logoGrayRef}
            style={{
              margin: 0,
              padding: 0,
              color: "rgba(255, 255, 255, 0.18)",
              fontFamily: "'Inter Custom', sans-serif",
              fontWeight: 900,
              fontSize: "10vw",
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              lineHeight: 1.1,
              whiteSpace: "nowrap",
              fontOpticalSizing: "auto",
              display: "block",
              userSelect: "none",
            }}
          >
            ARVEX
          </h1>

          {/* Overlaid White Text (Fills from bottom to top) */}
          <h1
            ref={logoWhiteRef}
            style={{
              position: "absolute",
              inset: 0,
              margin: 0,
              padding: 0,
              color: "#ffffff",
              fontFamily: "'Inter Custom', sans-serif",
              fontWeight: 900,
              fontSize: "10vw",
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              lineHeight: 1.1,
              whiteSpace: "nowrap",
              fontOpticalSizing: "auto",
              display: "block",
              userSelect: "none",
              clipPath: `inset(${Math.max(0, 100 - progress)}% 0% 0% 0%)`,
              transition: "clip-path 0.05s linear",
            }}
          >
            ARVEX
          </h1>
        </div>

        {/* Live Percentage Counter */}
        <div
          ref={percentRef}
          style={{
            marginTop: "1.5rem",
            fontSize: "1.1rem",
            fontWeight: 600,
            fontFamily: "'Inter Custom', sans-serif",
            letterSpacing: "0.25em",
            color: "rgba(255, 255, 255, 0.7)",
            fontVariantNumeric: "tabular-nums",
            textAlign: "center",
          }}
        >
          {progress}%
        </div>
      </div>
    </div>
  );
}
