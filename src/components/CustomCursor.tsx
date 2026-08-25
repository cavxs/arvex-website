"use client";
import { useEffect, useRef, useState } from "react";

type GuideMode =
  | "open-music"
  | "press-play"
  | "go-back"
  | "open-camera"
  | "set-wallpaper"
  | "send-message"
  | null;

export default function CustomCursor() {
  const [isEnabled, setIsEnabled] = useState(false);
  const cursorRef = useRef<HTMLDivElement>(null);
  const textWrapperRef = useRef<HTMLDivElement>(null);
  const textContentRef = useRef<HTMLSpanElement>(null);
  const pointerOrbitRef = useRef<HTMLDivElement>(null);
  const pointerIndicatorRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isDragRef = useRef(false);
  const isClickableRef = useRef(false);
  const isOverTargetBtnRef = useRef(false);
  const isMatrixModeRef = useRef(false);
  const isLoadedRef = useRef(false);

  const guideModeRef = useRef<GuideMode>(null);
  const hasPlayedMusicRef = useRef(false);
  const hasOpenedCameraRef = useRef(false);
  const isPhotoCapturedRef = useRef(false);
  const hasSetWallpaperRef = useRef(false);
  const hasOpenedMessagesRef = useRef(false);
  const hasCompletedTutorialRef = useRef(false);

  const appsProgressRef = useRef(0);
  const activeAppRef = useRef("home");

  const lastMousePosRef = useRef({ x: -100, y: -100 });

  // Evaluates which onboarding stage the user is currently at
  const checkGuideState = () => {
    const p = appsProgressRef.current;
    const app = activeAppRef.current;
    const hasPlayed = hasPlayedMusicRef.current;
    const isPhotoCaptured = isPhotoCapturedRef.current;
    const hasWallpaper = hasSetWallpaperRef.current;
    const isTutorialComplete = hasCompletedTutorialRef.current;

    let nextMode: GuideMode = null;

    if (!isTutorialComplete && p >= 0.58 && p < 0.84) {
      if (app === "home" || app === "explore") {
        if (!hasPlayed) {
          nextMode = "open-music";
        } else if (!hasWallpaper) {
          nextMode = "open-camera";
        } else if (!hasOpenedMessagesRef.current) {
          nextMode = "send-message";
        } else {
          // Closed out of messages: tutorial complete!
          hasCompletedTutorialRef.current = true;
          nextMode = null;
        }
      } else if (app === "music") {
        if (!hasPlayed) {
          nextMode = "press-play";
        } else {
          nextMode = "go-back";
        }
      } else if (app === "camera") {
        if (isPhotoCaptured && !hasWallpaper) {
          nextMode = "set-wallpaper";
        } else {
          nextMode = null;
        }
      } else if (app === "messages") {
        hasOpenedMessagesRef.current = true;
        nextMode = null;
      }
    }

    if (guideModeRef.current !== nextMode) {
      guideModeRef.current = nextMode;
      if (!nextMode) {
        isOverTargetBtnRef.current = false;
      }
      updateCursorStyle();

      if (nextMode && lastMousePosRef.current.x > 0) {
        updateArrowAngle(
          lastMousePosRef.current.x,
          lastMousePosRef.current.y,
        );
      }
    }
  };

  const updateArrowAngle = (clientX: number, clientY: number) => {
    if (!pointerOrbitRef.current) return;
    const mode = guideModeRef.current;

    let targetEl: HTMLElement | null = null;
    let fallbackX = window.innerWidth / 2;
    let fallbackY = window.innerHeight / 2 + 100;

    if (mode === "open-music") {
      targetEl = document.getElementById("dock-music-btn");
      fallbackX = window.innerWidth / 2 + 40;
      fallbackY = window.innerHeight / 2 + 220;
    } else if (mode === "press-play") {
      targetEl = document.getElementById("music-play-btn");
      fallbackX = window.innerWidth / 2;
      fallbackY = window.innerHeight / 2 + 140;
    } else if (mode === "go-back") {
      targetEl = document.getElementById("music-back-btn");
      fallbackX = window.innerWidth / 2 - 90;
      fallbackY = window.innerHeight / 2 - 200;
    } else if (mode === "open-camera") {
      targetEl = document.getElementById("home-camera-btn");
      fallbackX = window.innerWidth / 2 + 40;
      fallbackY = window.innerHeight / 2 - 100;
    } else if (mode === "set-wallpaper") {
      targetEl = document.getElementById("camera-set-wallpaper-btn");
      fallbackX = window.innerWidth / 2;
      fallbackY = window.innerHeight / 2 + 180;
    } else if (mode === "send-message") {
      targetEl = document.getElementById("dock-messages-btn");
      fallbackX = window.innerWidth / 2 - 40;
      fallbackY = window.innerHeight / 2 + 220;
    }

    let targetX = fallbackX;
    let targetY = fallbackY;

    if (targetEl) {
      const rect = targetEl.getBoundingClientRect();
      targetX = rect.left + rect.width / 2;
      targetY = rect.top + rect.height / 2;
    }

    const angleRad = Math.atan2(targetY - clientY, targetX - clientX);
    const angleDeg = (angleRad * 180) / Math.PI;
    pointerOrbitRef.current.style.transform = `rotate(${angleDeg.toFixed(1)}deg)`;
  };

  // Strictly checks whether a hovered element is a true interactive button/link
  const isTargetClickable = (el: HTMLElement | null): boolean => {
    if (!el || el === document.body || el === document.documentElement)
      return false;

    const tagName = el.tagName.toLowerCase();
    if (
      tagName === "button" ||
      tagName === "a" ||
      tagName === "input" ||
      tagName === "select" ||
      tagName === "textarea"
    ) {
      return true;
    }

    const clickableParent = el.closest(
      "a, button, [role='button'], .btn, .contact-channel-card, .footer-hero-line, .footer-click-indicator, #footer-work-together-btn, [data-clickable], #dock-music-btn, #music-play-btn, #music-back-btn, #home-camera-btn, #camera-set-wallpaper-btn, #dock-messages-btn",
    );
    if (clickableParent) return true;

    return false;
  };

  // Updates cursor dimensions, colors, and borders using smooth CSS transitions
  const updateCursorStyle = () => {
    const cursor = cursorRef.current;
    if (!cursor || !isLoadedRef.current) return;

    const textEl = textWrapperRef.current;
    const textSpan = textContentRef.current;
    const arrowEl = pointerOrbitRef.current;
    const arrowIndicator = pointerIndicatorRef.current;
    const mode = guideModeRef.current;

    const isHoveringTarget =
      isClickableRef.current || (Boolean(mode) && isOverTargetBtnRef.current);

    // ─── 1. INTERACTIVE GUIDE MODES ───────────────────────────────────────
    if (mode && !isHoveringTarget) {
      let size = 275;
      let arrowRadius = 146;
      let text = "OPEN THE MUSIC APP";

      if (mode === "press-play") {
        size = 210;
        arrowRadius = 112;
        text = "PRESS PLAY";
      } else if (mode === "go-back") {
        size = 180;
        arrowRadius = 98;
        text = "GO BACK";
      } else if (mode === "open-camera") {
        size = 265;
        arrowRadius = 140;
        text = "OPEN THE CAMERA";
      } else if (mode === "set-wallpaper") {
        size = 270;
        arrowRadius = 142;
        text = "SET AS WALLPAPER";
      } else if (mode === "send-message") {
        size = 275;
        arrowRadius = 146;
        text = "SEND US A MESSAGE";
      }

      cursor.style.width = `${size}px`;
      cursor.style.height = `${size}px`;
      cursor.style.backgroundColor = "#ffffff";
      cursor.style.backdropFilter = "none";
      (cursor.style as any).WebkitBackdropFilter = "none";
      cursor.style.borderWidth = "0px";
      cursor.style.borderColor = "transparent";
      cursor.style.boxShadow = "none";
      cursor.style.mixBlendMode = "difference";

      if (textSpan) {
        textSpan.textContent = text;
      }
      if (textEl) {
        textEl.style.opacity = "1";
        textEl.style.transform = "scale(1)";
        textEl.style.display = "flex";
      }
      if (arrowIndicator) {
        arrowIndicator.style.left = `${arrowRadius}px`;
      }
      if (arrowEl) {
        arrowEl.style.opacity = "1";
        arrowEl.style.display = "block";
      }
      return;
    }

    // Reset special guide styling when inactive or hovering directly over target
    if (textEl) {
      textEl.style.opacity = "0";
      textEl.style.transform = "scale(0.65)";
    }
    if (arrowEl) {
      arrowEl.style.opacity = "0";
    }

    cursor.style.backdropFilter = "none";
    (cursor.style as any).WebkitBackdropFilter = "none";
    cursor.style.boxShadow = "none";
    cursor.style.mixBlendMode = "difference";

    // ─── 2. DRAG / MATRIX / CLICKABLE / NORMAL STATES ──────────────────
    if (isDragRef.current) {
      cursor.style.width = "40px";
      cursor.style.height = "40px";
      cursor.style.backgroundColor = "transparent";
      cursor.style.borderWidth = "1.5px";
      cursor.style.borderColor = isMatrixModeRef.current
        ? "#10b981"
        : "#ffffff";
    } else if (isClickableRef.current) {
      // Selection circle (56px) ONLY when hovering an interactive button/icon
      cursor.style.width = "56px";
      cursor.style.height = "56px";
      cursor.style.backgroundColor = isMatrixModeRef.current
        ? "rgba(16, 185, 129, 0.3)"
        : "#ffffff";
      cursor.style.borderWidth = "0px";
      cursor.style.borderColor = "transparent";
    } else {
      // Normal state: Smallest 8px circle when not selecting anything
      cursor.style.width = "8px";
      cursor.style.height = "8px";
      cursor.style.backgroundColor = isMatrixModeRef.current
        ? "#10b981"
        : "#ffffff";
      cursor.style.borderWidth = "0px";
      cursor.style.borderColor = "transparent";
    }
  };

  // Detect whether the device has a precision pointer (mouse/trackpad) and supports hover.
  // This explicitly excludes touchscreens (mobile, iPad, tablets) while preserving
  // custom cursor on desktop/laptop PCs regardless of their viewport size / window resizing.
  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

    const updateSupport = () => {
      const supported = mediaQuery.matches;
      setIsEnabled(supported);
      if (!supported) {
        document.documentElement.classList.remove("custom-cursor-active");
      }
    };

    updateSupport();

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", updateSupport);
      return () => mediaQuery.removeEventListener("change", updateSupport);
    } else {
      mediaQuery.addListener(updateSupport);
      return () => mediaQuery.removeListener(updateSupport);
    }
  }, []);

  // Listen to Timeline, App, Camera & Music states
  useEffect(() => {
    if (!isEnabled) return;

    const handleAppsProgress = (e: Event) => {
      appsProgressRef.current = (e as CustomEvent).detail;
      checkGuideState();
    };
    const handleActiveAppChange = (e: Event) => {
      const app = (e as CustomEvent).detail;
      const prevApp = activeAppRef.current;
      activeAppRef.current = app;

      if (app === "camera") {
        hasOpenedCameraRef.current = true;
      }
      if (app === "messages") {
        hasOpenedMessagesRef.current = true;
      }
      if (prevApp === "messages" && (app === "home" || app === "explore")) {
        hasCompletedTutorialRef.current = true;
      }
      checkGuideState();
    };
    const handleMusicPlayingState = (e: Event) => {
      const isPlaying = (e as CustomEvent).detail;
      if (isPlaying) {
        hasPlayedMusicRef.current = true;
      }
      checkGuideState();
    };
    const handleCameraPhotoTaken = () => {
      isPhotoCapturedRef.current = true;
      checkGuideState();
    };
    const handleCameraPhotoReset = () => {
      isPhotoCapturedRef.current = false;
      checkGuideState();
    };
    const handleWallpaperSetComplete = () => {
      hasSetWallpaperRef.current = true;
      isPhotoCapturedRef.current = false;
      checkGuideState();
    };
    const handleMessageSentComplete = () => {
      hasOpenedMessagesRef.current = true;
      checkGuideState();
    };
    const handleMatrixMode = (e: Event) => {
      isMatrixModeRef.current = (e as CustomEvent).detail;
      updateCursorStyle();
    };

    window.addEventListener("apps-progress", handleAppsProgress);
    window.addEventListener("active-app-change", handleActiveAppChange);
    window.addEventListener("music-playing-state", handleMusicPlayingState);
    window.addEventListener("camera-photo-taken", handleCameraPhotoTaken);
    window.addEventListener("camera-photo-reset", handleCameraPhotoReset);
    window.addEventListener(
      "wallpaper-set-complete",
      handleWallpaperSetComplete,
    );
    window.addEventListener("message-sent-complete", handleMessageSentComplete);
    window.addEventListener("matrix-mode", handleMatrixMode);

    return () => {
      window.removeEventListener("apps-progress", handleAppsProgress);
      window.removeEventListener("active-app-change", handleActiveAppChange);
      window.removeEventListener(
        "music-playing-state",
        handleMusicPlayingState,
      );
      window.removeEventListener("camera-photo-taken", handleCameraPhotoTaken);
      window.removeEventListener("camera-photo-reset", handleCameraPhotoReset);
      window.removeEventListener(
        "wallpaper-set-complete",
        handleWallpaperSetComplete,
      );
      window.removeEventListener(
        "message-sent-complete",
        handleMessageSentComplete,
      );
      window.removeEventListener("matrix-mode", handleMatrixMode);
    };
  }, [isEnabled]);

  useEffect(() => {
    if (!isEnabled) return;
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

    // Check if loader is already gone on mount
    const loaderContainer = typeof document !== "undefined" ? document.getElementById("loader-container") : null;
    if (!loaderContainer || loaderContainer.style.display === "none") {
      isLoadedRef.current = true;
    }

    const handleLoaderExitStart = () => {
      isLoadedRef.current = true;
      if (cursor) {
        cursor.style.display = "block";
        if (lastMousePosRef.current.x > 0) {
          cursor.style.opacity = "1";
          cursor.style.transform = `translate3d(${lastMousePosRef.current.x}px, ${lastMousePosRef.current.y}px, 0) translate(-50%, -50%)`;
          if (
            !document.documentElement.classList.contains("custom-cursor-active")
          ) {
            document.documentElement.classList.add("custom-cursor-active");
          }
          updateCursorStyle();
        }
      }
    };

    window.addEventListener("loader-exit-start", handleLoaderExitStart);
    window.addEventListener("loader-complete", handleLoaderExitStart);

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      lastMousePosRef.current.x = e.clientX;
      lastMousePosRef.current.y = e.clientY;

      if (cursor && isLoadedRef.current) {
        if (
          !document.documentElement.classList.contains("custom-cursor-active")
        ) {
          document.documentElement.classList.add("custom-cursor-active");
        }
        cursor.style.display = "block";
        cursor.style.opacity = "1";
        cursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
      }

      // Real-time hover detection over leaf elements
      const target = e.target as HTMLElement;
      const clickable = isTargetClickable(target);
      if (clickable !== isClickableRef.current) {
        isClickableRef.current = clickable;
        updateCursorStyle();
      }

      const mode = guideModeRef.current;
      if (mode) {
        updateArrowAngle(e.clientX, e.clientY);

        let targetId = "dock-music-btn";
        if (mode === "press-play") targetId = "music-play-btn";
        else if (mode === "go-back") targetId = "music-back-btn";
        else if (mode === "open-camera") targetId = "home-camera-btn";
        else if (mode === "set-wallpaper") targetId = "camera-set-wallpaper-btn";
        else if (mode === "send-message") targetId = "dock-messages-btn";

        const targetEl = document.getElementById(targetId);
        let isOver = false;

        if (targetEl) {
          const rect = targetEl.getBoundingClientRect();
          isOver =
            e.clientX >= rect.left - 8 &&
            e.clientX <= rect.right + 8 &&
            e.clientY >= rect.top - 8 &&
            e.clientY <= rect.bottom + 8;
        }

        if (isOver !== isOverTargetBtnRef.current) {
          isOverTargetBtnRef.current = isOver;
          updateCursorStyle();
        }
      } else {
        if (isOverTargetBtnRef.current) {
          isOverTargetBtnRef.current = false;
          updateCursorStyle();
        }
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
            maxLife: 40 + Math.random() * 20,
          });
          lastSpawnX = e.clientX;
          lastSpawnY = e.clientY;
        }
      }
    };

    const onMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target) return;

      if (target.closest(".algo-block")) {
        isDragRef.current = true;
        isClickableRef.current = false;
        updateCursorStyle();
        return;
      }

      isDragRef.current = false;
      const clickable = isTargetClickable(target);
      if (clickable !== isClickableRef.current) {
        isClickableRef.current = clickable;
        updateCursorStyle();
      }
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
      if (cursor) cursor.style.opacity = "0";
    };
    const onMouseEnter = () => {
      if (cursor && isLoadedRef.current && mouseX > -50) cursor.style.opacity = "1";
    };

    document.addEventListener("mouseleave", onMouseLeave);
    document.addEventListener("mouseenter", onMouseEnter);

    return () => {
      document.documentElement.classList.remove("custom-cursor-active");
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("loader-exit-start", handleLoaderExitStart);
      window.removeEventListener("loader-complete", handleLoaderExitStart);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseover", onMouseOver);
      document.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("mouseenter", onMouseEnter);
      cancelAnimationFrame(animationFrameId);
    };
  }, [isEnabled]);

  if (!isEnabled) return null;

  return (
    <>
      <style jsx global>{`
        @keyframes cursor-pointer-pulse {
          0% {
            transform: translateX(0px);
            opacity: 0.8;
          }
          100% {
            transform: translateX(6px);
            opacity: 1;
          }
        }
      `}</style>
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
        id="custom-cursor-element"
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
          mixBlendMode: "difference",
          borderStyle: "solid",
          borderWidth: "0px",
          borderColor: "transparent",
          willChange: "transform, width, height",
          transition:
            "opacity 0.2s ease, width 0.45s cubic-bezier(0.16, 1, 0.3, 1), height 0.45s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.35s ease, border-color 0.35s ease, border-width 0.35s ease, box-shadow 0.35s ease",
        }}
      >
        {/* Large Bold Single-Line Typography */}
        <div
          ref={textWrapperRef}
          style={{
            position: "absolute",
            inset: 0,
            display: "none",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            opacity: 0,
            transform: "scale(0.65)",
            transition:
              "opacity 0.3s ease, transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
            userSelect: "none",
            pointerEvents: "none",
            textAlign: "center",
            padding: "16px",
            boxSizing: "border-box",
          }}
        >
          <span
            ref={textContentRef}
            style={{
              fontSize: "18px",
              fontWeight: 900,
              letterSpacing: "0.15em",
              color: "#000000",
              textTransform: "uppercase",
              lineHeight: 1,
              whiteSpace: "nowrap",
              fontFamily:
                "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
              display: "block",
              textAlign: "center",
            }}
          >
            OPEN THE MUSIC APP
          </span>
        </div>

        {/* Orbiting Directional Pointer */}
        <div
          ref={pointerOrbitRef}
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            width: "0px",
            height: "0px",
            opacity: 0,
            display: "none",
            transition: "opacity 0.3s ease",
            pointerEvents: "none",
          }}
        >
          <div
            ref={pointerIndicatorRef}
            style={{
              position: "absolute",
              left: "146px",
              top: "-16px",
              width: "32px",
              height: "32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              animation:
                "cursor-pointer-pulse 1s ease-in-out infinite alternate",
            }}
          >
            {/* White Difference Arrow Icon */}
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              style={{
                filter: "drop-shadow(0 0 6px rgba(255, 255, 255, 0.8))",
              }}
            >
              <path
                d="M5 12h14M12 5l7 7-7 7"
                stroke="#ffffff"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>
    </>
  );
}
