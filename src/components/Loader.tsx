"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";

export default function Loader({ ready, onComplete }: { ready: boolean; onComplete: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const logoWrapperRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLHeadingElement>(null);

  const readyRef = useRef(ready);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    readyRef.current = ready;
    if (ready && tlRef.current && tlRef.current.paused()) {
      tlRef.current.play();
    }
  }, [ready]);

  useEffect(() => {
    // Disable scrolling during intro
    document.body.style.overflow = "hidden";

    // 1. Initialize positions with GSAP
    gsap.set(logoWrapperRef.current, {
      left: "50%",
      top: "50%",
      xPercent: -50,
      yPercent: -50,
      overflow: "hidden",
    });
    gsap.set(logoRef.current, {
      yPercent: 110, // Shift down completely hidden
    });

    const tl = gsap.timeline();
    tlRef.current = tl;

    // Phase 1: Wait 0.6 seconds on a completely blank black screen, then slide up the logo
    tl.to(
      logoRef.current,
      {
        yPercent: 0,
        duration: 0.8,
        ease: "expo.out",
      },
      "+=0.6",
    ); // cinematic starting delay

    // Disable overflow clipping immediately after reveal so font scaling won't clip
    tl.set(logoWrapperRef.current, { overflow: "visible" });

    // Phase 2: Logo shifts to its final top-center display position
    tl.to(
      logoWrapperRef.current,
      {
        left: "50vw",
        top: "30vh",
        xPercent: -50,
        yPercent: -50,
        duration: 0.95,
        ease: "expo.inOut",
      },
      "+=0.4", // delay before shifting
    );

    tl.to(
      logoRef.current,
      {
        fontSize: "24vw",
        duration: 0.95,
        ease: "expo.inOut",
      },
      "<", // run simultaneously with shift
    );

    // Pause checkpoint: Wait until the canvas dispatches the canvas-ready event
    tl.add(() => {
      if (!readyRef.current) {
        tl.pause();
      }
    });

    // Phase 3: Curtain slides up (reveals bottom first)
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
      "-=0.25", // overlaps with end of shift
    );

    return () => {
      document.body.style.overflow = "";
    };
  }, [onComplete]);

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
          padding: "0.3em 0.15em", // prevents edge clipping
          whiteSpace: "nowrap",
        }}
      >
        <h1
          ref={logoRef}
          style={{
            margin: 0,
            padding: 0,
            color: "#ffffff",
            fontFamily: "'Inter Custom', sans-serif",
            fontWeight: 900,
            fontSize: "10vw",
            letterSpacing: "0.05em",
            textTransform: "uppercase",
            lineHeight: 1.1,
            pointerEvents: "none",
            whiteSpace: "nowrap",
            fontOpticalSizing: "auto",
            display: "block",
          }}
        >
          ARVEX
        </h1>
      </div>
    </div>
  );
}
