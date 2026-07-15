"use client";
import { useEffect, useRef } from "react";

export default function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const isDragRef = useRef(false);
  const isClickableRef = useRef(false);

  // Updates cursor dimensions, colors, and borders using smooth CSS transitions
  const updateCursorStyle = () => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    if (isDragRef.current) {
      cursor.style.width = "40px";
      cursor.style.height = "40px";
      cursor.style.backgroundColor = "transparent";
      cursor.style.borderWidth = "1.5px";
      cursor.style.borderColor = "#ffffff"; // Inverts to black on white background
    } else if (isClickableRef.current) {
      // Expanded circular lens (56px) inverting whatever is underneath
      cursor.style.width = "56px";
      cursor.style.height = "56px";
      cursor.style.backgroundColor = "#ffffff"; // Inverts to black on white background
      cursor.style.borderWidth = "0px";
      cursor.style.borderColor = "transparent";
    } else {
      // Normal state: 8px solid white circle
      cursor.style.width = "8px";
      cursor.style.height = "8px";
      cursor.style.backgroundColor = "#ffffff"; // Inverts to black on white background
      cursor.style.borderWidth = "0px";
      cursor.style.borderColor = "transparent";
    }
  };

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

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseover", onMouseOver);

    // Initial paint of the cursor style
    updateCursorStyle();

    let animationFrameId: number;
    const updateCursor = () => {
      // Lerp custom cursor coordinates for a smooth organic follow feel
      currentX += (mouseX - currentX) * 0.55;
      currentY += (mouseY - currentY) * 0.55;

      if (cursor) {
        cursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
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
      window.removeEventListener("mouseover", onMouseOver);
      document.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("mouseenter", onMouseEnter);
      cancelAnimationFrame(animationFrameId);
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
        backgroundColor: "#ffffff",
        borderRadius: "50%",
        pointerEvents: "none",
        zIndex: 99999,
        opacity: 0,
        mixBlendMode: "difference", // Hardware-accelerated dynamic color inversion
        borderStyle: "solid",
        borderWidth: "0px",
        borderColor: "transparent",
        transition: "opacity 0.2s ease, transform 0.08s ease-out, width 0.25s cubic-bezier(0.25, 1, 0.5, 1), height 0.25s cubic-bezier(0.25, 1, 0.5, 1), background-color 0.3s ease, border-color 0.3s ease, border-width 0.3s ease",
      }}
    />
  );
}
