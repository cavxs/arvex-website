"use client";
import { useRef, useEffect, useCallback } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/dist/ScrollTrigger";
import { SITE_CONFIG } from "@/config/site";

gsap.registerPlugin(ScrollTrigger);

export const Algorithms = ({
  bgAppsRef,
}: {
  bgAppsRef: React.RefObject<HTMLDivElement | null>;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const blocksContainerRef = useRef<HTMLDivElement>(null);
  const blockRefs = useRef<(HTMLDivElement | null)[]>([]);
  const slotsRef = useRef<HTMLDivElement>(null);
  const playBtnRef = useRef<HTMLButtonElement>(null);
  const arvexWatermarkRef = useRef<HTMLDivElement>(null);

  const blocks = SITE_CONFIG.algorithms.blocks;
  const TARGET_WORD = "ALGORITHMS";
  const GLITCH_CHARS = "!@#$%^&*_+-=|;<>?/~0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  // Dragging state
  const dragInfo = useRef<{
    activeIdx: number;
    startX: number;
    startY: number;
    blockStartX: number;
    blockStartY: number;
    lastMouseX: number;
    lastMouseY: number;
    lastTime: number;
  }>({
    activeIdx: -1,
    startX: 0,
    startY: 0,
    blockStartX: 0,
    blockStartY: 0,
    lastMouseX: 0,
    lastMouseY: 0,
    lastTime: 0,
  });

  // Real-time physics state for each block
  const blockStates = useRef<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    rot: number;
    vrot: number;
    isDragging: boolean;
    slotIndex: number; // -1 = free, 0 = slot 1, 1 = slot 2, 2 = slot 3
  }[]>([]);

  // Sequential run state
  const runState = useRef({
    isRunning: false,
    hasRun: false,
  });

  // Scramble transition helper
  const scrambleToWord = useCallback((from: string, to: string, duration: number, onUpdate: (txt: string) => void) => {
    const obj = { progress: 0 };
    return gsap.to(obj, {
      progress: 1,
      duration: duration,
      ease: "none",
      onUpdate: () => {
        const len = Math.max(from.length, to.length);
        const revealed = Math.floor(obj.progress * len);
        let current = "";
        for (let i = 0; i < len; i++) {
          if (i < revealed) {
            current += to[i] || "";
          } else {
            // Glitch intermediate letters
            current += GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)];
          }
        }
        onUpdate(current);
      }
    });
  }, []);

  // Text scramble function for initial scroll reveal
  const getScrambledText = useCallback((progress: number) => {
    const len = TARGET_WORD.length;
    const revealedCount = Math.floor(progress * len);
    let result = "";
    for (let i = 0; i < len; i++) {
      if (i < revealedCount) {
        result += TARGET_WORD[i];
      } else {
        result += GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)];
      }
    }
    return result;
  }, []);

  // Helper to fetch current slot positions relative to container
  const getSlotCoords = useCallback(() => {
    if (!slotsRef.current || !blocksContainerRef.current) return [];
    const containerRect = blocksContainerRef.current.getBoundingClientRect();
    const children = Array.from(slotsRef.current.children);
    return children.map((child) => {
      const rect = child.getBoundingClientRect();
      const x = (rect.left + rect.right) / 2 - (containerRect.left + containerRect.right) / 2;
      const y = (rect.top + rect.bottom) / 2 - containerRect.top - 50; // offset block height/2
      return { x, y };
    });
  }, []);

  // Drag and fling callbacks
  const handleMouseDown = useCallback((e: React.MouseEvent, index: number) => {
    if (runState.current.isRunning) return; // disable interactions during run
    e.preventDefault();
    e.stopPropagation();

    const el = blockRefs.current[index];
    const state = blockStates.current[index];
    if (!el || !state) return;

    state.isDragging = true;
    state.slotIndex = -1; // unsnap
    state.vy = 0;
    state.vx = 0;

    dragInfo.current = {
      activeIdx: index,
      startX: e.clientX,
      startY: e.clientY,
      blockStartX: state.x,
      blockStartY: state.y,
      lastMouseX: e.clientX,
      lastMouseY: e.clientY,
      lastTime: performance.now(),
    };

    el.style.zIndex = "100";
    el.style.boxShadow = "0 12px 40px rgba(0, 0, 0, 0.4)";
    el.style.cursor = "grabbing";
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const { activeIdx } = dragInfo.current;
      if (activeIdx < 0) return;

      const state = blockStates.current[activeIdx];
      const el = blockRefs.current[activeIdx];
      if (!state || !el) return;

      const now = performance.now();
      const dt = Math.max(1, now - dragInfo.current.lastTime);

      const dx = e.clientX - dragInfo.current.startX;
      const dy = e.clientY - dragInfo.current.startY;

      // Update positions
      state.x = dragInfo.current.blockStartX + dx;
      state.y = dragInfo.current.blockStartY + dy;

      // Track speed for flling velocity (pixels per frame)
      const mouseDx = e.clientX - dragInfo.current.lastMouseX;
      const mouseDy = e.clientY - dragInfo.current.lastMouseY;
      state.vx = (mouseDx / dt) * 16; // normalized to ~60fps
      state.vy = (mouseDy / dt) * 16;
      state.vrot = (mouseDx / dt) * 5;

      dragInfo.current.lastMouseX = e.clientX;
      dragInfo.current.lastMouseY = e.clientY;
      dragInfo.current.lastTime = now;
    };

    const handleMouseUp = () => {
      const { activeIdx } = dragInfo.current;
      if (activeIdx < 0) return;

      const state = blockStates.current[activeIdx];
      const el = blockRefs.current[activeIdx];
      if (!state || !el) return;

      state.isDragging = false;
      el.style.zIndex = "2";
      el.style.boxShadow = "0 8px 32px rgba(0,0,0,0.25)";
      el.style.cursor = "grab";

      // Snapping check
      const slots = getSlotCoords();
      let snapped = false;

      slots.forEach((slot, slotIdx) => {
        const dist = Math.hypot(state.x - slot.x, state.y - slot.y);
        if (dist < 60) {
          // Unsnap any block currently in this slot
          blockStates.current.forEach((otherState, otherIdx) => {
            if (otherIdx !== activeIdx && otherState.slotIndex === slotIdx) {
              otherState.slotIndex = -1;
              otherState.vx = (Math.random() - 0.5) * 5;
              otherState.vy = -10; // pop it up
            }
          });

          // Snap active block
          state.x = slot.x;
          state.y = slot.y;
          state.rot = 0;
          state.vx = 0;
          state.vy = 0;
          state.vrot = 0;
          state.slotIndex = slotIdx;
          snapped = true;
        }
      });

      dragInfo.current.activeIdx = -1;
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [getSlotCoords]);

  // Main 2D Physics Loop & Auto-Snapping Layout Override
  useEffect(() => {
    // Initialize block states: start falling from above with opacity 1
    blockStates.current = blocks.map((_, i) => ({
      x: (Math.random() - 0.5) * 200,
      y: -150 - i * 140, // start above viewport
      vx: (Math.random() - 0.5) * 4,
      vy: 0,
      rot: (Math.random() - 0.5) * 40,
      vrot: (Math.random() - 0.5) * 6,
      isDragging: false,
      slotIndex: -1,
    }));

    let animId: number;
    const gravity = 1800; // px/s²
    const dt = 0.016; // fixed timestep
    const bounceDamp = 0.45;
    const frictionX = 0.98;

    const tick = () => {
      const container = blocksContainerRef.current;
      if (!container) {
        animId = requestAnimationFrame(tick);
        return;
      }

      const floorY = container.clientHeight - 100; // bottom boundary
      const minX = -container.clientWidth / 2 + 50;
      const maxX = container.clientWidth / 2 - 50;

      blockStates.current.forEach((state, i) => {
        const el = blockRefs.current[i];
        if (!el) return;

        // Make sure blocks are always visible when running physics
        el.style.opacity = "1";

        // 1. Dragging state: skip physics updates
        if (state.isDragging) {
          el.style.transform = `translate(calc(-50% + ${state.x}px), ${state.y}px) rotate(0deg)`;
          return;
        }

        // 2. Snapped state: lock coordinate in slot
        if (state.slotIndex >= 0) {
          const slots = getSlotCoords();
          const slot = slots[state.slotIndex];
          if (slot) {
            state.x = slot.x;
            state.y = slot.y;
            state.rot = 0;
          }
          el.style.transform = `translate(calc(-50% + ${state.x}px), ${state.y}px) rotate(0deg)`;
          return;
        }

        // 3. Falling physics state
        state.vy += gravity * dt;
        state.x += state.vx;
        state.y += state.vy * dt;
        state.rot += state.vrot;

        // Apply friction
        state.vx *= frictionX;
        state.vrot *= 0.97;

        // Wall collisions
        if (state.x < minX) {
          state.x = minX;
          state.vx = -state.vx * bounceDamp;
          state.vrot = -state.vrot * bounceDamp;
        } else if (state.x > maxX) {
          state.x = maxX;
          state.vx = -state.vx * bounceDamp;
          state.vrot = -state.vrot * bounceDamp;
        }

        // Floor collisions
        if (state.y > floorY) {
          state.y = floorY;
          state.vy = -Math.abs(state.vy) * bounceDamp;
          state.vx *= 0.95; // floor sliding friction
          state.vrot *= 0.95;

          if (Math.abs(state.vy) < 18) {
            state.vy = 0;
          }
        }

        // Ceiling boundary
        if (state.y < -300) {
          state.y = -300;
          state.vy = Math.max(0, -state.vy * bounceDamp);
        }

        el.style.transform = `translate(calc(-50% + ${state.x}px), ${state.y}px) rotate(${state.rot}deg)`;
      });

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [blocks, getSlotCoords]);

  // Force snap arrangement function (scroll override)
  const autoArrangeBlocks = useCallback(() => {
    const slots = getSlotCoords();
    if (slots.length < 3) return;

    // Arrange SORT (index 1) to Slot 0, ENCRYPT (index 2) to Slot 1
    // And LIGHTS (index 0) to Slot 2 (rightmost)
    blockStates.current.forEach((state, i) => {
      if (state.slotIndex >= 0) return; // leave already slotted ones
      
      if (i === 0) {
        // LIGHTS goes to Slot 2
        blockStates.current.forEach((otherState) => {
          if (otherState.slotIndex === 2) {
            otherState.slotIndex = -1;
            otherState.vx = 22; // fling it out!
            otherState.vy = -18;
          }
        });
        state.slotIndex = 2;
      } else if (i === 1) {
        // SORT goes to Slot 0
        blockStates.current.forEach((otherState) => {
          if (otherState.slotIndex === 0) {
            otherState.slotIndex = -1;
            otherState.vx = -18;
            otherState.vy = -14;
          }
        });
        state.slotIndex = 0;
      } else if (i === 2) {
        // ENCRYPT goes to Slot 1
        blockStates.current.forEach((otherState) => {
          if (otherState.slotIndex === 1) {
            otherState.slotIndex = -1;
            otherState.vx = 8;
            otherState.vy = -16;
          }
        });
        state.slotIndex = 1;
      }
    });

    // Make sure LIGHTS is always in Slot 2 (the rightmost)
    const lightsState = blockStates.current[0];
    if (lightsState && lightsState.slotIndex !== 2) {
      blockStates.current.forEach((otherState) => {
        if (otherState.slotIndex === 2) {
          otherState.slotIndex = -1;
          otherState.vx = 24; // fling out
          otherState.vy = -15;
        }
      });
      lightsState.slotIndex = 2;
    }
  }, [getSlotCoords]);

  // Triggers the Sequential Run animation sequence
  const startAlgorithmsSequence = useCallback(() => {
    if (runState.current.isRunning || runState.current.hasRun) return;
    runState.current.isRunning = true;

    // Verify block alignment: force lights to slot 2 if not there
    autoArrangeBlocks();

    // Map slot indexes to block HTML elements currently inside them
    const getBlockInSlot = (slotIdx: number) => {
      const blockIdx = blockStates.current.findIndex(state => state.slotIndex === slotIdx);
      return {
        el: blockRefs.current[blockIdx],
        id: blocks[blockIdx]?.id
      };
    };

    const slot0 = getBlockInSlot(0);
    const slot1 = getBlockInSlot(1);
    const slot2 = getBlockInSlot(2); // this will always be LIGHTS

    const runTl = gsap.timeline({
      onComplete: () => {
        runState.current.isRunning = false;
        runState.current.hasRun = true;
      }
    });

    let currentText = "ALGORITHMS";

    // Step 1: Run Slot 1 block action
    if (slot0.el) {
      runTl.to(slot0.el, {
        keyframes: [
          { boxShadow: "0 0 20px #22c55e, 0 0 40px rgba(34,197,94,0.3)", scale: 1.06, duration: 0.3 },
          { boxShadow: "0 8px 32px rgba(0,0,0,0.25)", scale: 1.0, duration: 0.3 }
        ],
        ease: "power2.inOut",
      });

      runTl.add(() => {
        let transformed = currentText;
        if (slot0.id === "sort") {
          transformed = currentText.split("").sort().join("");
        } else if (slot0.id === "encrypt") {
          transformed = "NYTBEVGUZF"; // rot13
        } else if (slot0.id === "reverse") {
          transformed = currentText.split("").reverse().join("");
        } else if (slot0.id === "parse") {
          transformed = "ALG.RITHMS";
        }
        scrambleToWord(currentText, transformed, 0.6, (txt) => {
          if (headingRef.current) headingRef.current.textContent = txt;
          currentText = txt;
        });
      }, "-=0.3");
    }

    // Step 2: Run Slot 2 block action
    if (slot1.el) {
      runTl.to(slot1.el, {
        keyframes: [
          { boxShadow: "0 0 20px #22c55e, 0 0 40px rgba(34,197,94,0.3)", scale: 1.06, duration: 0.3 },
          { boxShadow: "0 8px 32px rgba(0,0,0,0.25)", scale: 1.0, duration: 0.3 }
        ],
        ease: "power2.inOut",
        delay: 0.5,
      });

      runTl.add(() => {
        let transformed = currentText;
        if (slot1.id === "sort") {
          transformed = currentText.split("").sort().join("");
        } else if (slot1.id === "encrypt") {
          transformed = "NYTBEVGUZF"; // rot13
        } else if (slot1.id === "reverse") {
          transformed = currentText.split("").reverse().join("");
        } else if (slot1.id === "parse") {
          transformed = "ALG.RITHMS";
        }
        scrambleToWord(currentText, transformed, 0.6, (txt) => {
          if (headingRef.current) headingRef.current.textContent = txt;
          currentText = txt;
        });
      }, "-=0.3");
    }

    // Step 3: Run Slot 3 (LIGHTS) -> Transition to ARVEX heading
    if (slot2.el) {
      runTl.to(slot2.el, {
        keyframes: [
          { boxShadow: "0 0 25px #f59e0b, 0 0 50px rgba(245,158,11,0.5)", scale: 1.08, duration: 0.4 },
          { boxShadow: "0 0 45px #f59e0b, 0 0 90px rgba(245,158,11,0.7)", scale: 1.04, duration: 0.4 }
        ],
        ease: "power2.inOut",
        delay: 0.5,
      });

      runTl.add(() => {
        scrambleToWord(currentText, "ARVEX", 0.8, (txt) => {
          if (headingRef.current) headingRef.current.textContent = txt;
          currentText = txt;
        });
      }, "-=0.3");
    }

    // Step 4: Lights off sequence
    runTl.add(() => {
      // 1. Flip white screen away
      const whiteBg = document.getElementById("white-bg-window");
      if (whiteBg) {
        gsap.to(whiteBg, {
          x: "-100vw",
          ease: "power3.in",
          duration: 0.8,
        });
      }

      // 2. Transition colors
      const dkObj = { progress: 0 };
      gsap.to(dkObj, {
        progress: 1,
        duration: 0.8,
        ease: "power3.in",
        onUpdate: () => {
          window.dispatchEvent(new CustomEvent("dark-progress", { detail: dkObj.progress }));
          if (dkObj.progress > 0.5) {
            document.documentElement.classList.add("dark-theme");
          } else {
            document.documentElement.classList.remove("dark-theme");
          }
        }
      });

      // 3. Invert algorithms text to glowing white
      if (headingRef.current) {
        gsap.to(headingRef.current, {
          color: "#ffffff",
          textShadow: "0 0 15px rgba(255,255,255,0.6)",
          duration: 0.8,
        });
      }

      // 4. Fade in the faint ARVEX watermark
      if (arvexWatermarkRef.current) {
        gsap.to(arvexWatermarkRef.current, {
          opacity: 0.08,
          duration: 1.0,
          ease: "power2.out",
        });
      }
    });
  }, [autoArrangeBlocks, scrambleToWord, blocks]);

  // Click handler fallback for scroll triggering
  const triggerPlayButtonFallback = useCallback(() => {
    if (playBtnRef.current) {
      gsap.to(playBtnRef.current, {
        scale: 0.85,
        backgroundColor: "#16a34a",
        duration: 0.15,
        yoyo: true,
        repeat: 1,
        onComplete: () => {
          startAlgorithmsSequence();
        }
      });
    }
  }, [startAlgorithmsSequence]);

  useEffect(() => {
    const section = containerRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: `+=${SITE_CONFIG.algorithms.scrollDurationPercent}%`,
          scrub: true,
          pin: true,
        },
      });

      // PHASE 1: Black → White transition (0% → 15%)
      const whiteBg = document.getElementById("white-bg-window");
      if (whiteBg) {
        tl.to(whiteBg, {
          x: "0",
          ease: "power2.inOut",
          duration: 0.15,
        }, 0);
      }

      // Hide canvas particle frames
      const phObj = { v: 0 };
      tl.to(phObj, {
        v: 1,
        duration: 0.01,
        onStart: () => {
          window.dispatchEvent(new CustomEvent("particles-hidden", { detail: true }));
        },
      }, 0);

      if (bgAppsRef.current) {
        tl.to(bgAppsRef.current, {
          opacity: 0,
          ease: "power2.inOut",
          duration: 0.12,
        }, 0);
      }

      const lightObj = { progress: 1 };
      tl.to(lightObj, {
        progress: 0,
        ease: "power2.inOut",
        duration: 0.15,
        onUpdate: () => {
          window.dispatchEvent(new CustomEvent("dark-progress", { detail: lightObj.progress }));
          if (lightObj.progress < 0.5) {
            document.documentElement.classList.remove("dark-theme");
          } else {
            document.documentElement.classList.add("dark-theme");
          }
        },
      }, 0);

      // PHASE 2: Scrambled Glitch Reveal (15% → 40%)
      const scrObj = { progress: 0 };
      tl.to(scrObj, {
        progress: 1,
        ease: "none",
        duration: 0.25,
        onUpdate: () => {
          if (headingRef.current && !runState.current.isRunning && !runState.current.hasRun) {
            headingRef.current.textContent = getScrambledText(scrObj.progress);
          }
        },
      }, 0.15);

      tl.fromTo(headingRef.current, { opacity: 0 }, { opacity: 0.07, ease: "power2.out", duration: 0.1 }, 0.15);

      // PHASE 3: Force snapping scroll check override (70%)
      tl.to({}, {
        duration: 0.05,
        onStart: () => {
          autoArrangeBlocks();
        }
      }, 0.70);

      // PHASE 4: Scroll fallback click trigger (85%)
      tl.to({}, {
        duration: 0.05,
        onStart: () => {
          if (!runState.current.isRunning && !runState.current.hasRun) {
            triggerPlayButtonFallback();
          }
        }
      }, 0.85);

      // PHASE 5: Faint ARVEX watermark lights up as you scroll out (85% → 100%)
      if (arvexWatermarkRef.current) {
        tl.to(arvexWatermarkRef.current, {
          opacity: 0.85,
          textShadow: "0 0 25px rgba(255, 255, 255, 0.4)",
          ease: "power2.out",
        }, 0.85);
      }

    }, containerRef);

    return () => {
      ctx.revert();
      window.dispatchEvent(new CustomEvent("particles-hidden", { detail: false }));
    };
  }, [bgAppsRef, getScrambledText, autoArrangeBlocks, triggerPlayButtonFallback]);

  return (
    <div
      id="algorithms"
      ref={containerRef}
      style={{
        position: "relative",
        height: "100vh",
        width: "100%",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-start",
        backgroundColor: "transparent",
      }}
    >
      {/* Faint ARVEX watermark that fades in during lights off */}
      <div
        ref={arvexWatermarkRef}
        style={{
          position: "absolute",
          left: "50%",
          top: "40%",
          transform: "translate(-50%, -50%) scale(6)",
          fontSize: "clamp(2rem, 6vw, 4.5rem)",
          fontWeight: 900,
          color: "rgba(255, 255, 255, 0.08)",
          opacity: 0,
          zIndex: 0,
          pointerEvents: "none",
          whiteSpace: "nowrap",
          fontFamily: "inherit",
          transition: "text-shadow 0.5s ease",
        }}
      >
        ARVEX
      </div>

      {/* Watermark heading */}
      <div
        ref={headingRef}
        style={{
          position: "absolute",
          left: "50%",
          top: "30%",
          transform: "translate(-50%, -50%) scale(3.5)",
          fontSize: "clamp(1.8rem, 4.5vw, 3.2rem)",
          fontWeight: 900,
          letterSpacing: "-0.03em",
          color: "#0a0a0c",
          opacity: 0,
          pointerEvents: "none",
          zIndex: 1,
          whiteSpace: "nowrap",
          lineHeight: 1,
        }}
      >
        ALGORITHMS
      </div>

      {/* Blocks container */}
      <div
        ref={blocksContainerRef}
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          zIndex: 2,
          pointerEvents: "auto",
        }}
      >
        {blocks.map((block, i) => (
          <div
            key={block.id}
            ref={(el) => { blockRefs.current[i] = el; }}
            className="algo-block"
            onMouseDown={(e) => handleMouseDown(e, i)}
            style={{
              backgroundColor: "#1a1a2e",
              left: "50%",
              top: "0",
              opacity: 1, // Visible by default so they fall down on mount
              flexDirection: "column",
              gap: "6px",
              cursor: "grab",
              userSelect: "none",
              pointerEvents: "auto",
            }}
          >
            <span style={{ fontSize: "1.5rem", lineHeight: 1 }}>{block.icon}</span>
            <span>{block.label}</span>
          </div>
        ))}
      </div>

      {/* 3 slot outlines — ALWAYS visible */}
      <div
        ref={slotsRef}
        style={{
          position: "absolute",
          bottom: "16vh",
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          gap: "40px",
          zIndex: 1,
        }}
      >
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="algo-slot"
          />
        ))}
      </div>

      {/* Green play button — ALWAYS visible */}
      <button
        ref={playBtnRef}
        onClick={startAlgorithmsSequence}
        style={{
          position: "absolute",
          bottom: "6vh",
          left: "50%",
          transform: "translateX(-50%)",
          width: "64px",
          height: "64px",
          borderRadius: "18px",
          border: "none",
          backgroundColor: "#22c55e",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 2,
          cursor: "grab",
          boxShadow: "0 4px 20px rgba(34, 197, 94, 0.4)",
          transition: "transform 0.2s, box-shadow 0.2s, background-color 0.2s",
        }}
      >
        <svg width="20" height="22" viewBox="0 0 18 20" fill="none">
          <path d="M3 1.5L16 10L3 18.5V1.5Z" fill="#ffffff" stroke="#ffffff" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
};
