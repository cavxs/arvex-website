"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

import { isMobilePhone } from "@/hooks/useIsMobilePhone";

// Fine-tuning configuration for matching the 3D particle ARVEX behind the loader across devices
export const LOADER_ANIMATION_CONFIG = {
  // Mobile devices (< 768px: iPhones, Android phones)
  mobile: {
    yOffset: "-17.5vh", // Upward translation on phones
    scale: 2, // Smaller expansion on phones
  },

  // Tablet / iPad (768px - 1023px)
  tablet: {
    yOffset: "-18.5vh", // Upward translation on iPads / tablets
    scale: 2.2, // Moderate expansion on tablets
  },

  // Desktop / PC (>= 1024px) - your perfected settings
  desktop: {
    yOffset: "-21.5vh",
    scale: 2.65,
  },

  // Animation duration and easing
  duration: 0.95,
  ease: "expo.inOut",
};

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

      // Start splash sequence when progress reaches 100% AND canvas is ready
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

  const getResponsiveConfig = () => {
    if (typeof window === "undefined") return LOADER_ANIMATION_CONFIG.desktop;
    const w = window.innerWidth;
    if (w < 768) {
      return LOADER_ANIMATION_CONFIG.mobile;
    }
    if (w < 1024) {
      return LOADER_ANIMATION_CONFIG.tablet;
    }
    return LOADER_ANIMATION_CONFIG.desktop;
  };

  const triggerSplashSequence = () => {
    const tl = gsap.timeline();
    const config = getResponsiveConfig();

    // 1. Fade out percentage text & mobile start button softly without transforming fixed position
    if (percentRef.current) {
      tl.to(percentRef.current, {
        opacity: 0,
        y: 10,
        duration: 0.25,
        ease: "power2.out",
      });
    }

    // 2. Expand & shift logo upwards using responsive config
    tl.to(
      logoWrapperRef.current,
      {
        y: config.yOffset,
        scale: config.scale,
        transformOrigin: "center center",
        duration: LOADER_ANIMATION_CONFIG.duration,
        ease: LOADER_ANIMATION_CONFIG.ease,
      },
      "<",
    );

    // 3. Slide up dark curtain (reveals site bottom first)
    tl.to(
      containerRef.current,
      {
        clipPath: "inset(0% 0% 100% 0%)",
        duration: 1.15,
        ease: "expo.inOut",
        onStart: () => {
          document.body.style.overflow = "";
          document.documentElement.style.overflow = "";
          window.dispatchEvent(new CustomEvent("loader-exit-start"));
        },
        onComplete: () => {
          document.body.style.overflow = "";
          document.documentElement.style.overflow = "";
          if (containerRef.current) {
            containerRef.current.style.display = "none";
          }
          window.dispatchEvent(new CustomEvent("loader-complete"));
          if (onComplete) onComplete();
        },
      },
      "-=0.25",
    );
  };

  return (
    <div
      ref={containerRef}
      id="loader-container"
      onTouchMove={(e) => {
        if (!splashStartedRef.current) e.preventDefault();
      }}
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        backgroundColor: "#0a0a0c",
        zIndex: 9999,
        clipPath: "inset(0% 0% 0% 0%)",
        overflow: "hidden",
        pointerEvents: "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        ref={logoWrapperRef}
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
          userSelect: "none",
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
              fontSize: "clamp(3.5rem, 11vw, 8.5rem)",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              lineHeight: 1.0,
              whiteSpace: "nowrap",
              fontOpticalSizing: "auto",
              display: "block",
              userSelect: "none",
            }}
          >
            ARV
            <span
              style={{
                display: "inline-block",
                transform: "scaleX(-1)",
                letterSpacing: "normal",
                marginRight: "0.06em",
              }}
            >
              E
            </span>
            X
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
              fontSize: "clamp(3.5rem, 11vw, 8.5rem)",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              lineHeight: 1.0,
              whiteSpace: "nowrap",
              fontOpticalSizing: "auto",
              display: "block",
              userSelect: "none",
              clipPath: `inset(${Math.max(0, 100 - progress)}% 0% 0% 0%)`,
              transition: "clip-path 0.05s linear",
            }}
          >
            ARV
            <span
              style={{
                display: "inline-block",
                transform: "scaleX(-1)",
                letterSpacing: "normal",
                marginRight: "0.06em",
              }}
            >
              E
            </span>
            X
          </h1>
        </div>

        {/* Live Percentage Counter positioned absolute below ARVEX */}
        <div
          ref={percentRef}
          style={{
            position: "absolute",
            top: "100%",
            left: "50%",
            transform: "translateX(-50%)",
            marginTop: "1.5rem",
            fontSize: "clamp(0.85rem, 1.2vw, 1.1rem)",
            fontWeight: 600,
            fontFamily: "'Inter Custom', sans-serif",
            letterSpacing: "0.25em",
            color: "rgba(255, 255, 255, 0.7)",
            fontVariantNumeric: "tabular-nums",
            textAlign: "center",
            whiteSpace: "nowrap",
            opacity: 1,
          }}
        >
          {progress}%
        </div>
      </div>
    </div>
  );
}
