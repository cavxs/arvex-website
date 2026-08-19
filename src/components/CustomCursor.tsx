"use client";
import { useEffect, useRef } from "react";

export default function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDragRef = useRef(false);
  const isClickableRef = useRef(false);
  const isMatrixModeRef = useRef(false);

  const isLoadedRef = useRef(false);

  useEffect(() => {
    const handleLoaderStartExit = () => {
      isLoadedRef.current = true;
    };
    window.addEventListener("loader-exit-start", handleLoaderStartExit);
    window.addEventListener("loader-complete", handleLoaderStartExit);
    return () => {
      window.removeEventListener("loader-exit-start", handleLoaderStartExit);
      window.removeEventListener("loader-complete", handleLoaderStartExit);
    };
  }, []);

  // Updates cursor dimensions, colors, and borders using smooth CSS transitions
  const updateCursorStyle = () => {
    const cursor = cursorRef.current;
    if (!cursor || !isLoadedRef.current) return;

    if (isDragRef.current) {
      cursor.style.width = "40px";
      cursor.style.height = "40px";
      cursor.style.backgroundColor = "transparent";
      cursor.style.borderWidth = "1.5px";
      cursor.style.borderColor = isMatrixModeRef.current ? "#10b981" : "#ffffff";
    } else if (isClickableRef.current) {
      // Expanded circular lens (56px)
      cursor.style.width = "56px";
      cursor.style.height = "56px";
      cursor.style.backgroundColor = isMatrixModeRef.current ? "rgba(16, 185, 129, 0.3)" : "#ffffff";
      cursor.style.borderWidth = "0px";
      cursor.style.borderColor = "transparent";
    } else {
      // Normal state: 8px circle
      cursor.style.width = "8px";
      cursor.style.height = "8px";
      cursor.style.backgroundColor = isMatrixModeRef.current ? "#10b981" : "#ffffff";
      cursor.style.borderWidth = "0px";
      cursor.style.borderColor = "transparent";
    }
  };

  useEffect(() => {
    const handleMatrixMode = (e: Event) => {
      isMatrixModeRef.current = (e as CustomEvent).detail;
      updateCursorStyle();
    };
    window.addEventListener("matrix-mode", handleMatrixMode);
    return () => {
      window.removeEventListener("matrix-mode", handleMatrixMode);
    };
  }, []);

  useEffect(() => {
    const cursor = cursorRef.current;
    const canvas = canvasRef.current;
    if (!cursor || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();

    interface BinaryParticle {
      x: number;
      y: number;
      char: string;
      vx: number;
      vy: number;
      alpha: number;
      scale: number;
      life: number;
      maxLife: number;
    }

    const particles: BinaryParticle[] = [];
    let lastSpawnX = 0;
    let lastSpawnY = 0;

    let mouseX = -100;
    let mouseY = -100;
    let currentX = -100;
    let currentY = -100;

    const onMouseMove = (e: MouseEvent) => {
      if (!isLoadedRef.current) return;
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (cursor) {
        if (!document.documentElement.classList.contains("custom-cursor-active")) {
          document.documentElement.classList.add("custom-cursor-active");
        }
        cursor.style.display = "block";
        cursor.style.opacity = "1";
        cursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
      }

      if (isMatrixModeRef.current) {
        const dist = Math.hypot(e.clientX - lastSpawnX, e.clientY - lastSpawnY);
        // Spawn a green digit every 14 pixels of drag distance
        if (dist > 14) {
          particles.push({
            x: e.clientX,
            y: e.clientY,
            char: Math.random() > 0.5 ? "1" : "0",
            vx: (Math.random() - 0.5) * 1.6,
            vy: -Math.random() * 1.8 - 0.6, // Float upward
            alpha: 1.0,
            scale: 0.8 + Math.random() * 0.7,
            life: 0,
            maxLife: 40 + Math.random() * 20
          });
          lastSpawnX = e.clientX;
          lastSpawnY = e.clientY;
        }
      }
    };

    const onMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target) return;

      // 1. Drag indicator hover state
      if (target.closest(".algo-block")) {
        isDragRef.current = true;
        isClickableRef.current = false;
        updateCursorStyle();
        return;
      }

      // 2. Clickable indicator hover state
      const closestClickable = target.closest("a, button, [role='button'], .clickable, .btn, input[type='submit'], input[type='button']");
      let clickable = closestClickable !== null;

      // Fallback: check if the target has inline style cursor: pointer, or contains one
      if (!clickable) {
        if (
          target.style.cursor === "pointer" || 
          target.closest("[style*='cursor: pointer']") || 
          target.closest("[style*='cursor:pointer']")
        ) {
          clickable = true;
        }
      }

      isDragRef.current = false;
      isClickableRef.current = clickable;
      updateCursorStyle();
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mouseover", onMouseOver, { passive: true });

    // Initial paint of the cursor style
    updateCursorStyle();

    let animationFrameId: number;
    const updateLoop = () => {
      // Draw binary matrix particles on the overlay canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (particles.length > 0) {
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life++;
          p.x += p.vx;
          p.y += p.vy;
          p.alpha = 1.0 - p.life / p.maxLife;

          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.font = `bold ${Math.round(13 * p.scale)}px monospace`;
          ctx.shadowColor = "#10b981";
          ctx.shadowBlur = 5;
          ctx.fillStyle = `rgba(16, 185, 129, ${p.alpha})`;
          ctx.fillText(p.char, p.x, p.y);
          ctx.restore();
        }
      }

      animationFrameId = requestAnimationFrame(updateLoop);
    };

    updateLoop();

    const onMouseLeave = () => {
      if (cursor && isLoadedRef.current) cursor.style.opacity = "0";
    };
    const onMouseEnter = () => {
      if (cursor && isLoadedRef.current && mouseX > -50) cursor.style.opacity = "1";
    };

    document.addEventListener("mouseleave", onMouseLeave);
    document.addEventListener("mouseenter", onMouseEnter);

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseover", onMouseOver);
      document.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("mouseenter", onMouseEnter);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        style={{
          position: "fixed",
          inset: 0,
          width: "100vw",
          height: "100vh",
          pointerEvents: "none",
          zIndex: 99998,
        }}
      />
      <div
        ref={cursorRef}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "8px",
          height: "8px",
          backgroundColor: "#ffffff",
          borderRadius: "50%",
          pointerEvents: "none",
          zIndex: 99999,
          opacity: 0,
          display: "none",
          transform: "translate3d(-9999px, -9999px, 0)",
          mixBlendMode: "difference", // Hardware-accelerated dynamic color inversion
          borderStyle: "solid",
          borderWidth: "0px",
          borderColor: "transparent",
          transition: "opacity 0.2s ease, width 0.25s cubic-bezier(0.25, 1, 0.5, 1), height 0.25s cubic-bezier(0.25, 1, 0.5, 1), background-color 0.3s ease, border-color 0.3s ease, border-width 0.3s ease",
        }}
      />
    </>
  );
}
