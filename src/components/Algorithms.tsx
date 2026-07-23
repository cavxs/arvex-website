"use client";
import React, { useRef, useEffect, useCallback, useState } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/dist/ScrollTrigger";
import { SITE_CONFIG } from "@/config/site";

gsap.registerPlugin(ScrollTrigger);

const GLITCH_CHARS = "!@#$%^&*_+-=|;<>?/~0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// ─── Component Inline Styles ───
const cardStyle = {
  background: "rgba(5, 5, 8, 0.85)",
  border: "1px solid rgba(16, 185, 129, 0.25)",
  boxShadow: "0 0 15px rgba(16, 185, 129, 0.05)",
  borderRadius: "12px",
  padding: "16px 20px",
  backdropFilter: "blur(12px)",
  fontFamily: "monospace",
  color: "#a7f3d0",
  fontSize: "0.85rem",
  lineHeight: "1.5",
  transition: "opacity 0.2s ease, transform 0.2s ease",
  width: "380px"
};

const tagStyle = {
  fontSize: "0.75rem",
  color: "#34d399",
  letterSpacing: "0.12em",
  fontWeight: "bold" as const,
  marginBottom: "10px",
  borderBottom: "1px solid rgba(16, 185, 129, 0.15)",
  paddingBottom: "6px"
};

const contentStyle = {
  margin: "10px 0"
};

const footerStyle = {
  fontSize: "0.7rem",
  color: "#52525b",
  marginTop: "10px",
  borderTop: "1px solid rgba(16, 185, 129, 0.1)",
  paddingTop: "6px"
};

// ─── CP-SAT Solver Widget ───
const CPSatWidget = React.memo(() => {
  const [stats, setStats] = useState({
    variables: 12840,
    constraints: 43150,
    objective: 843.05,
    timeMs: 12.4,
    status: "OPTIMAL"
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setStats(prev => ({
        variables: prev.variables + Math.floor((Math.random() - 0.5) * 6),
        constraints: prev.constraints + Math.floor((Math.random() - 0.5) * 10),
        objective: +(prev.objective + (Math.random() - 0.5) * 0.05).toFixed(2),
        timeMs: +(10 + Math.random() * 5).toFixed(1),
        status: Math.random() > 0.95 ? "FEASIBLE" : "OPTIMAL"
      }));
    }, 1500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={cardStyle}>
      <div style={tagStyle}>[ SOLVER: GOOGLE_CP_SAT ]</div>
      <div style={contentStyle}>
        <div>STATUS: <span style={{ color: stats.status === "OPTIMAL" ? "#10b981" : "#f59e0b" }}>{stats.status}</span></div>
        <div>VARIABLES: {stats.variables.toLocaleString()}</div>
        <div>CONSTRAINTS: {stats.constraints.toLocaleString()}</div>
        <div>OBJECTIVE VALUE: {stats.objective}</div>
        <div>SOLVE TIME: {stats.timeMs}ms</div>
      </div>
      <div style={footerStyle}>Constraint Satisfaction Solver Engaged</div>
    </div>
  );
});
CPSatWidget.displayName = "CPSatWidget";

// ─── QuickSort Visualizer Widget ───
const QuickSortWidget = React.memo(() => {
  const [array, setArray] = useState([40, 20, 80, 50, 10, 70, 30, 90]);
  const [sortingState, setSortingState] = useState("IDLE");

  useEffect(() => {
    const timer = setInterval(() => {
      setSortingState("PARTITIONING");
      const randomArr = Array.from({ length: 8 }, () => Math.floor(Math.random() * 90) + 10);
      setArray(randomArr);

      setTimeout(() => {
        setSortingState("SORTING");
        setArray(prev => [...prev].sort((a, b) => a - b));
        setTimeout(() => {
          setSortingState("SORTED");
        }, 600);
      }, 700);

    }, 2500);

    return () => clearInterval(timer);
  }, []);

  return (
    <div style={cardStyle}>
      <div style={tagStyle}>[ ALGO: MULTITHREADED_QUICKSORT ]</div>
      <div style={{ ...contentStyle, display: "flex", flexDirection: "column", gap: "10px" }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: "6px", height: "50px", padding: "5px 0" }}>
          {array.map((h, i) => (
            <div
              key={i}
              style={{
                width: "12px",
                height: `${h}%`,
                backgroundColor: sortingState === "SORTED" ? "#10b981" : sortingState === "SORTING" ? "#60a5fa" : "#34d399",
                borderRadius: "2px",
                transition: "height 0.4s ease, background-color 0.4s ease"
              }}
            />
          ))}
        </div>
        <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>
          COMPLEXITY: O(N log N) | STATE: {sortingState}
        </div>
      </div>
      <div style={footerStyle}>Recursive Array Sort Visualizer</div>
    </div>
  );
});
QuickSortWidget.displayName = "QuickSortWidget";

// ─── Binary Search Tree SVG Widget ───
const BSTWidget = React.memo(() => {
  const [activeNode, setActiveNode] = useState(0);

  useEffect(() => {
    const path = [0, 1, 3, 1, 0, 2, 6, 2, 0];
    let idx = 0;
    const timer = setInterval(() => {
      setActiveNode(path[idx]);
      idx = (idx + 1) % path.length;
    }, 1200);
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={cardStyle}>
      <div style={tagStyle}>[ TRAVERSAL: BST_DFS_BFS ]</div>
      <div style={{ ...contentStyle, display: "flex", gap: "25px", alignItems: "center" }}>
        <svg width="140" height="90" viewBox="0 0 140 90" style={{ overflow: "visible" }}>
          <line x1="70" y1="15" x2="35" y2="45" stroke={activeNode === 1 || activeNode === 3 ? "#10b981" : "#1e293b"} strokeWidth="2" />
          <line x1="70" y1="15" x2="105" y2="45" stroke={activeNode === 2 || activeNode === 6 ? "#10b981" : "#1e293b"} strokeWidth="2" />
          <line x1="35" y1="45" x2="15" y2="75" stroke={activeNode === 3 ? "#10b981" : "#1e293b"} strokeWidth="2" />
          <line x1="105" y1="45" x2="125" y2="75" stroke={activeNode === 6 ? "#10b981" : "#1e293b"} strokeWidth="2" />

          <circle cx="70" cy="15" r="10" fill={activeNode === 0 ? "#10b981" : "#0f172a"} stroke={activeNode === 0 ? "#34d399" : "#475569"} strokeWidth="2" style={{ transition: "fill 0.3s ease, stroke 0.3s ease" }} />
          <text x="70" y="19" textAnchor="middle" fill="#fff" fontSize="10" fontFamily="monospace">A</text>

          <circle cx="35" cy="45" r="10" fill={activeNode === 1 ? "#10b981" : "#0f172a"} stroke={activeNode === 1 ? "#34d399" : "#475569"} strokeWidth="2" style={{ transition: "fill 0.3s ease, stroke 0.3s ease" }} />
          <text x="35" y="49" textAnchor="middle" fill="#fff" fontSize="10" fontFamily="monospace">B</text>

          <circle cx="105" cy="45" r="10" fill={activeNode === 2 ? "#10b981" : "#0f172a"} stroke={activeNode === 2 ? "#34d399" : "#475569"} strokeWidth="2" style={{ transition: "fill 0.3s ease, stroke 0.3s ease" }} />
          <text x="105" y="49" textAnchor="middle" fill="#fff" fontSize="10" fontFamily="monospace">C</text>

          <circle cx="15" cy="75" r="10" fill={activeNode === 3 ? "#10b981" : "#0f172a"} stroke={activeNode === 3 ? "#34d399" : "#475569"} strokeWidth="2" style={{ transition: "fill 0.3s ease, stroke 0.3s ease" }} />
          <text x="15" y="79" textAnchor="middle" fill="#fff" fontSize="10" fontFamily="monospace">D</text>

          <circle cx="125" cy="75" r="10" fill={activeNode === 6 ? "#10b981" : "#0f172a"} stroke={activeNode === 6 ? "#34d399" : "#475569"} strokeWidth="2" style={{ transition: "fill 0.3s ease, stroke 0.3s ease" }} />
          <text x="125" y="79" textAnchor="middle" fill="#fff" fontSize="10" fontFamily="monospace">E</text>
        </svg>
        <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>
          SEARCH PATH:<br />
          <span style={{ color: "#34d399" }}>
            {activeNode === 0 ? "[ A ]" :
             activeNode === 1 ? "[ A → B ]" :
             activeNode === 3 ? "[ A → B → D ]" :
             activeNode === 2 ? "[ A → C ]" : "[ A → C → E ]"}
          </span>
        </div>
      </div>
      <div style={footerStyle}>Binary Node Graph Traversal</div>
    </div>
  );
});
BSTWidget.displayName = "BSTWidget";

// ─── A* Pathfinding Visualizer Widget ───
const AStarWidget = React.memo(() => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((s) => (s + 1) % 12); // Cycle steps (9 path steps + 3 pause steps)
    }, 450);
    return () => clearInterval(timer);
  }, []);

  const walls = [7, 13, 14, 20, 26, 27];
  const pathSteps = [
    [0, 35],
    [0, 1, 35],
    [0, 1, 2, 35],
    [0, 1, 2, 8, 35],
    [0, 1, 2, 8, 9, 35],
    [0, 1, 2, 8, 9, 15, 35],
    [0, 1, 2, 8, 9, 15, 21, 35],
    [0, 1, 2, 8, 9, 15, 21, 22, 35],
    [0, 1, 2, 8, 9, 15, 21, 22, 28, 29, 35],
  ];

  const currentPath = step < pathSteps.length ? pathSteps[step] : pathSteps[pathSteps.length - 1];
  const isFinished = step >= pathSteps.length - 1;

  return (
    <div style={cardStyle}>
      <div style={tagStyle}>[ ALGO: A_STAR_PATHFINDING ]</div>
      <div style={{ ...contentStyle, display: "flex", gap: "25px", alignItems: "center" }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(6, 18px)",
          gap: "2px",
          background: "rgba(16, 185, 129, 0.05)",
          padding: "4px",
          borderRadius: "4px",
          border: "1px solid rgba(16, 185, 129, 0.1)"
        }}>
          {Array.from({ length: 36 }).map((_, idx) => {
            let bg = "rgba(15, 23, 42, 0.6)";
            let text = "";
            let color = "transparent";

            if (idx === 0) {
              bg = "#1e293b";
              text = "S";
              color = "#60a5fa";
            } else if (idx === 35) {
              bg = "#1e293b";
              text = "E";
              color = "#10b981";
            } else if (walls.includes(idx)) {
              bg = "#3f3f46";
            } else if (currentPath.includes(idx)) {
              bg = isFinished ? "rgba(16, 185, 129, 0.5)" : "rgba(96, 165, 250, 0.25)";
            }

            return (
              <div
                key={idx}
                style={{
                  width: "18px",
                  height: "18px",
                  backgroundColor: bg,
                  borderRadius: "2px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "9px",
                  fontWeight: "bold",
                  color: color,
                  transition: "background-color 0.2s ease, transform 0.2s ease",
                  transform: currentPath.includes(idx) && !walls.includes(idx) && idx !== 0 && idx !== 35 ? "scale(1.05)" : "scale(1)"
                }}
              >
                {text}
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>
          GRID SIZE: 6x6 CELLS<br />
          HEURISTIC: MANHATTAN<br />
          PATH: {isFinished ? <span style={{ color: "#10b981", fontWeight: "bold" }}>FOUND (10 steps)</span> : <span style={{ color: "#60a5fa" }}>CALCULATING...</span>}
        </div>
      </div>
      <div style={footerStyle}>A* Grid Shortest Path Solver</div>
    </div>
  );
});
AStarWidget.displayName = "AStarWidget";

export const Algorithms = ({
  bgAppsRef,
  headingRef,
}: {
  bgAppsRef: React.RefObject<HTMLDivElement | null>;
  headingRef: React.RefObject<HTMLDivElement | null>;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetsContainerRef = useRef<HTMLDivElement>(null);
  const scrollIndicationRef = useRef<HTMLDivElement>(null);

  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [, setIsSeqRunning] = useState(false);
  const [, setHasOverloaded] = useState(false);

  const runState = useRef({
    isRunning: false,
    hasRun: false,
  });

  const runTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const activeScrambleRef = useRef<gsap.core.Tween | null>(null);
  const currentTextRef = useRef("ALGORITHMS");

  const scrambleToWord = useCallback((from: string, to: string, duration: number, onUpdate: (txt: string) => void) => {
    if (activeScrambleRef.current) activeScrambleRef.current.kill();
    const obj = { progress: 0 };
    activeScrambleRef.current = gsap.to(obj, {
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
            current += GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)];
          }
        }
        onUpdate(current);
      }
    });
    return activeScrambleRef.current;
  }, []);

  const getScrambledText = useCallback((progress: number) => {
    const target = "ALGORITHMS";
    const len = target.length;
    const revealedCount = Math.floor(progress * len);
    let result = "";
    for (let i = 0; i < len; i++) {
      if (i < revealedCount) {
        result += target[i];
      } else {
        result += GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)];
      }
    }
    return result;
  }, []);

  const playBlackoutFlicker = useCallback(() => {
    scrambleToWord(currentTextRef.current, "ARVEX", 0.5, (txt) => {
      if (headingRef.current) headingRef.current.textContent = txt;
      currentTextRef.current = txt;
    });

    const flickerTl = gsap.timeline({
      onComplete: () => {
        runState.current.isRunning = false;
        runState.current.hasRun = true;
        setHasOverloaded(true);

        const isMobile = typeof window !== "undefined" ? window.innerWidth < 768 : false;
        if (headingRef.current) {
          gsap.set(headingRef.current, {
            color: "#ffffff",
            textShadow: "0 0 35px rgba(255, 255, 255, 0.8)",
            left: "50%",
            top: "50%",
            xPercent: -50,
            yPercent: -50,
            scale: isMobile ? 3.5 : 4.5,
            transformOrigin: "center center"
          });
          headingRef.current.style.opacity = "1";
          headingRef.current.textContent = "ARVEX";
          currentTextRef.current = "ARVEX";
        }

        gsap.delayedCall(1.5, () => {
          if (headingRef.current) {
            headingRef.current.style.opacity = "0";
          }

          gsap.delayedCall(1.0, () => {
            window.dispatchEvent(new CustomEvent("show-team-page"));
            window.dispatchEvent(new CustomEvent("team-particles", { detail: { active: true, shape: "team1", opacity: 0.95 } }));
          });
        });
      }
    });

    // Flickering overlay sequence simulating power overload
    flickerTl.add(() => window.dispatchEvent(new CustomEvent("dark-progress", { detail: 1 })), 0.1);
    flickerTl.add(() => window.dispatchEvent(new CustomEvent("dark-progress", { detail: 0 })), 0.18);
    flickerTl.add(() => window.dispatchEvent(new CustomEvent("dark-progress", { detail: 1 })), 0.25);
    flickerTl.add(() => window.dispatchEvent(new CustomEvent("dark-progress", { detail: 0 })), 0.31);
    flickerTl.add(() => window.dispatchEvent(new CustomEvent("dark-progress", { detail: 1 })), 0.37);
  }, [scrambleToWord, headingRef]);

  const triggerBlackoutSequence = useCallback(() => {
    if (runState.current.isRunning || runState.current.hasRun) return;
    runState.current.isRunning = true;
    setIsSeqRunning(true);

    if (typeof window !== "undefined" && (window as any).lenis) {
      (window as any).lenis.stop();
    }

    // Fade out widgets container rapidly
    if (widgetsContainerRef.current) {
      gsap.to(widgetsContainerRef.current, { opacity: 0, duration: 0.4 });
    }

    const blackoutTl = gsap.timeline({
      onComplete: () => {
        playBlackoutFlicker();
      }
    });
    runTimelineRef.current = blackoutTl;

    // Jitter sequence simulating system crash
    const shakeWrapper = widgetsContainerRef.current;
    if (shakeWrapper) {
      const shakes = Array.from({ length: 12 }, () => ({
        x: (Math.random() - 0.5) * 14,
        y: (Math.random() - 0.5) * 14,
        duration: 0.05
      }));
      blackoutTl.to(shakeWrapper, {
        keyframes: shakes,
        ease: "none"
      });
    }
  }, [playBlackoutFlicker]);

  const updateCardTransforms = useCallback((p: number) => {
    let opacity = 0;
    let yOffset = 30;

    if (p >= 0.15 && p <= 0.85) {
      opacity = Math.min(1.0, (p - 0.15) / 0.15);
      yOffset = Math.max(0, 30 - opacity * 30);
    } else if (p > 0.85) {
      opacity = Math.max(0, 1.0 - (p - 0.85) / 0.1);
      yOffset = (p - 0.85) * -120;
    }

    const isJittering = p >= 0.85 && p < 0.98 && opacity > 0;
    const heat = isJittering ? (p - 0.85) / 0.13 : 0;

    cardRefs.current.forEach((cardEl) => {
      if (!cardEl) return;
      let jitterX = 0;
      let jitterY = 0;
      if (isJittering) {
        jitterX = (Math.random() - 0.5) * heat * 16;
        jitterY = (Math.random() - 0.5) * heat * 16;
      }
      cardEl.style.opacity = `${opacity}`;
      cardEl.style.transform = `translate3d(${jitterX}px, ${yOffset + jitterY}px, 0)`;
      cardEl.style.pointerEvents = opacity > 0.1 ? "auto" : "none";
    });
  }, []);

  const resetAlgorithms = useCallback(() => {
    if (typeof window !== "undefined" && (window as any).lenis) {
      (window as any).lenis.start();
    }

    window.dispatchEvent(new CustomEvent("team-particles", { detail: { active: false, shape: "arvex", opacity: 0 } }));
    window.dispatchEvent(new CustomEvent("matrix-mode", { detail: false }));
    window.dispatchEvent(new CustomEvent("matrix-progress", { detail: 0 }));
    const canvasContainer = document.getElementById("canvas-container");
    if (canvasContainer) canvasContainer.style.zIndex = "-1";

    runState.current.isRunning = false;
    runState.current.hasRun = false;
    setHasOverloaded(false);
    setIsSeqRunning(false);
    updateCardTransforms(0);

    if (runTimelineRef.current) {
      runTimelineRef.current.kill();
      runTimelineRef.current = null;
    }
    if (activeScrambleRef.current) {
      activeScrambleRef.current.kill();
      activeScrambleRef.current = null;
    }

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

    if (widgetsContainerRef.current) {
      gsap.set(widgetsContainerRef.current, { opacity: 1, x: 0, y: 0 });
    }

    // NOTE: Do NOT dispatch dark-progress here. The Works section's scrubbed timeline
    // naturally handles the dark→light transition when scrolling backwards. Dispatching
    // dark-progress: 1 here would fight the Works scrub (going 1→0), causing the Apps
    // entrance/exit animations to fire in a rapid ping-pong loop (hundreds of overlapping
    // GSAP timelines on hundreds of DOM elements = catastrophic lag).
    document.documentElement.classList.add("dark-theme");
  }, [headingRef, bgAppsRef, updateCardTransforms]);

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
    updateCardTransforms(0);
  }, [headingRef, updateCardTransforms]);

  // Scroll triggers setups
  useEffect(() => {
    let lastMatrixP = -1;
    let lastMatrixMode: boolean | null = null;

    const ctx = gsap.context(() => {
      const section = containerRef.current;
      if (!section) return;

      // 1. Transition from Apps to Algorithms (No white-bg overlay slide in)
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
        },
        onUpdate: (self) => {
          const p = self.progress;
          const tP = Math.min(1.0, p / 0.6);

          // Broadcast matrix-progress for binary formation into ALGORITHMS text (with black waiting scroll delay)
          const delay = 0.60;
          const matrixP = p > delay ? Math.min(1.0, (p - delay) / (1.0 - delay)) : 0.0;
          if (Math.abs(matrixP - lastMatrixP) > 0.01) {
            window.dispatchEvent(new CustomEvent("matrix-progress", { detail: matrixP }));
            lastMatrixP = matrixP;
          }

          const whiteBg = document.getElementById("white-bg-window");
          if (whiteBg) {
            // Enforce white window offscreen
            gsap.set(whiteBg, { x: "-100vw", y: 0 });
          }

          if (headingRef.current) {
            const scaleVal = 0.2 + 3.3 * tP;
            // Opacity smoothly reveals as matrix particles assemble into text
            const headingOpacity = tP > 0.4 ? Math.min(1, (tP - 0.4) / 0.5) : 0;
            gsap.set(headingRef.current, {
              scale: scaleVal,
              opacity: headingOpacity,
              y: (1 - tP) * 150
            });
          }

          // Maintain dark mode throughout transition (only when scrolling forward)
          if (self.direction === 1) {
            window.dispatchEvent(new CustomEvent("dark-progress", { detail: 1.0 }));
          }
          document.documentElement.classList.add("dark-theme");
        }
      });

      // 2. Pinned Algorithms Section Timeline
      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: `+=${SITE_CONFIG.algorithms.scrollDurationPercent}%`,
        scrub: true,
        pin: true,
        onUpdate: (self) => {
          const p = self.progress;
          updateCardTransforms(p);

          // Compute current text stage (0: ALGORITHMS, 1: EMPLOYEE SCHEDULING, 2: FLIGHT & TRIP PLANNING, 3: MARKET ANALYZER)
          let stage = 0;
          let stageP = 0;
          if (p < 0.22) {
            stage = 0;
            stageP = p / 0.22;
          } else if (p < 0.48) {
            stage = 1;
            stageP = (p - 0.22) / 0.26;
          } else if (p < 0.74) {
            stage = 2;
            stageP = (p - 0.48) / 0.26;
          } else {
            stage = 3;
            stageP = (p - 0.74) / 0.26;
          }

          window.dispatchEvent(
            new CustomEvent("matrix-stage-change", {
              detail: { stage, stageProgress: stageP, totalProgress: p }
            })
          );

          // Keep matrix progress at 1.0 while pinned in ALGORITHMS
          if (lastMatrixP !== 1.0) {
            window.dispatchEvent(new CustomEvent("matrix-progress", { detail: 1.0 }));
            lastMatrixP = 1.0;
          }

          // Digital fluid trails active throughout pinned state until team page overload
          const isOverloading = p >= 0.98;
          if (lastMatrixMode !== !isOverloading) {
            window.dispatchEvent(new CustomEvent("matrix-mode", { detail: !isOverloading }));
            lastMatrixMode = !isOverloading;
          }

          // Trigger power overload collapse sequence at top-end scroll progress
          if (self.direction === 1 && p >= 0.99 && !runState.current.isRunning && !runState.current.hasRun) {
            triggerBlackoutSequence();
          }
        },
        onToggle: (self) => {
          if (self.isActive) {
            window.dispatchEvent(new CustomEvent("particles-hidden", { detail: true }));
          } else {
            if (self.direction === -1) {
              window.dispatchEvent(new CustomEvent("matrix-mode", { detail: false }));
              lastMatrixMode = false;
            }
          }
        }
      });
    }, containerRef);

    return () => ctx.revert();
  }, [resetAlgorithms, headingRef, bgAppsRef, getScrambledText, triggerBlackoutSequence, updateCardTransforms]);

  return (
    <div
      ref={containerRef}
      style={{
        position: "relative",
        height: "100vh",
        width: "100%",
        overflow: "hidden",
        backgroundColor: "#030306", // Dark logical space
      }}
    >
      {/* Examples Widgets container aligned right (2x2 grid) */}
      <div
        ref={widgetsContainerRef}
        style={{
          position: "absolute",
          right: "6vw",
          top: "53%",
          transform: "translateY(-50%)",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.2rem",
          zIndex: 10,
          maxWidth: "800px"
        }}
      >
        <div ref={(el) => { cardRefs.current[0] = el; }} style={{ opacity: 0, transform: "translate3d(0, 30px, 0)", pointerEvents: "none", transition: "opacity 0.15s linear" }}>
          <CPSatWidget />
        </div>
        <div ref={(el) => { cardRefs.current[1] = el; }} style={{ opacity: 0, transform: "translate3d(0, 30px, 0)", pointerEvents: "none", transition: "opacity 0.15s linear" }}>
          <QuickSortWidget />
        </div>
        <div ref={(el) => { cardRefs.current[2] = el; }} style={{ opacity: 0, transform: "translate3d(0, 30px, 0)", pointerEvents: "none", transition: "opacity 0.15s linear" }}>
          <BSTWidget />
        </div>
        <div ref={(el) => { cardRefs.current[3] = el; }} style={{ opacity: 0, transform: "translate3d(0, 30px, 0)", pointerEvents: "none", transition: "opacity 0.15s linear" }}>
          <AStarWidget />
        </div>
      </div>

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
