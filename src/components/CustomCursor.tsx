"use client";
import { useEffect, useRef } from "react";

export default function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    let mouseX = -100;
    let mouseY = -100;
    let currentX = -100;
    let currentY = -100;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    window.addEventListener("mousemove", onMouseMove);

    let animationFrameId: number;
    const updateCursor = () => {
      // Smooth interpolation (lerp) for premium organic feel
      currentX += (mouseX - currentX) * 0.15;
      currentY += (mouseY - currentY) * 0.15;

      if (cursor) {
        cursor.style.transform = `translate3d(${currentX - 4}px, ${currentY - 4}px, 0)`;
      }

      animationFrameId = requestAnimationFrame(updateCursor);
    };

    updateCursor();

    const onMouseLeave = () => {
      if (cursor) cursor.style.opacity = "0";
    };
    const onMouseEnter = () => {
      if (cursor) cursor.style.opacity = "1";
    };

    document.addEventListener("mouseleave", onMouseLeave);
    document.addEventListener("mouseenter", onMouseEnter);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("mouseenter", onMouseEnter);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    const handleDarkProgress = (e: Event) => {
      const progress = (e as CustomEvent).detail;
      // Interpolate cursor background from dark slate #0a0a0c (rgb 10, 10, 12) to white (rgb 255, 255, 255)
      const r = Math.round(10 + (255 - 10) * progress);
      const g = Math.round(10 + (255 - 10) * progress);
      const b = Math.round(12 + (255 - 12) * progress);
      cursor.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;
    };

    window.addEventListener("dark-progress", handleDarkProgress);
    return () => {
      window.removeEventListener("dark-progress", handleDarkProgress);
    };
  }, []);

  return (
    <div
      ref={cursorRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "8px",
        height: "8px",
        backgroundColor: "#0a0a0c",
        borderRadius: "50%",
        pointerEvents: "none",
        zIndex: 99999,
        opacity: 0,
        transition: "opacity 0.2s ease, transform 0.08s ease-out",
      }}
    />
  );
}
