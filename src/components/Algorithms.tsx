"use client";
import { useRef, useEffect, useCallback, useState } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/dist/ScrollTrigger";
import { SITE_CONFIG } from "@/config/site";

gsap.registerPlugin(ScrollTrigger);

const CPUS_DATA = [
  {
    id: "cp-sat-solving",
    name: "CP-SAT",
    title: "CP-SAT SOLVER",
    desc: "Google's leading-edge constraint programming and SAT solver. Rapidly solves massive scheduling, packing, and routing optimization problems with advanced branch-and-bound algorithms.",
    color1: "#10b981",
    color2: "#064e3b",
    color: "#22c55e",
    rgb: "34, 197, 94",
    num: "01",
    tag: "[ SOLVER: CONSTRAINT_SAT ]"
  },
  {
    id: "gurobi-optimizer",
    name: "GUROBI",
    title: "GUROBI OPTIMIZER",
    desc: "The world's fastest mathematical programming solver. Leverages highly parallelized simplex and barrier algorithms to optimize complex mixed-integer and quadratic models.",
    color1: "#0ea5e9",
    color2: "#0c4a6e",
    color: "#06b6d4",
    rgb: "6, 182, 212",
    num: "02",
    tag: "[ SOLVER: LINEAR_INTEGER_MIP ]"
  },
  {
    id: "z3-theorem-prover",
    name: "Z3 SMT",
    title: "Z3 THEOREM PROVER",
    desc: "Microsoft Research's state-of-the-art Satisfiability Modulo Theories solver. Resolves complex logical constraints and software verification assertions in microseconds.",
    color1: "#a855f7",
    color2: "#4c1d95",
    color: "#a78bfa",
    rgb: "167, 139, 250",
    num: "03",
    tag: "[ SOLVER: SATISFIABILITY_SMT ]"
  },
  {
    id: "legacy-stack",
    name: "LEGACY",
    title: "YOUR CURRENT ALGORITHMS",
    desc: "Standard, unoptimized infrastructure. Runs blocking main-thread calculations, resulting in high core temperatures, severe memory leaks, and complete system failure under peak stress.",
    color1: "#ef4444",
    color2: "#7f1d1d",
    color: "#ef4444",
    rgb: "239, 68, 68",
    num: "04",
    tag: "[ STATE: UNOPTIMIZED_STACK ]"
  }
];

const CORNER_WIRES = {
  topLeft: [
    "M 0 10 H 150 L 250 110 H 320 L 360 150",
    "M 0 30 H 120 L 220 130 H 280 V 250 L 330 300",
    "M 10 0 V 150 L 110 250 V 320 L 150 360"
  ],
  topRight: [
    "M 400 10 H 250 L 150 110 H 80 L 40 150",
    "M 400 30 H 280 L 180 130 H 120 V 250 L 70 300",
    "M 390 0 V 150 L 290 250 V 320 L 250 360"
  ],
  bottomLeft: [
    "M 0 380 H 280 L 360 300 V 180 L 400 140",
    "M 0 360 H 250 L 320 290 V 120 L 400 40",
    "M 20 400 V 320 L 120 220 V 100 L 160 60"
  ],
  bottomRight: [
    "M 400 380 H 120 L 40 300 V 180 L 0 140",
    "M 400 360 H 150 L 80 290 V 120 L 0 40",
    "M 380 400 V 320 L 280 220 V 100 L 240 60"
  ]
};

const GLITCH_CHARS = "!@#$%^&*_+-=|;<>?/~0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// High-performance DOM-based Smoke Emitter for the 4th CPU
interface SmokeParticle {
  id: number;
  x: number;
  y: number;
  size: number;
  opacity: number;
  speedY: number;
  speedX: number;
  life: number;
  maxLife: number;
}

const SmokeEmitter = ({ heat }: { heat: number }) => {
  const [particles, setParticles] = useState<SmokeParticle[]>([]);
  const nextId = useRef(0);

  useEffect(() => {
    if (heat <= 0.1) {
      setParticles([]);
      return;
    }

    const spawnInterval = Math.max(80, 600 - heat * 520);

    const spawnTimer = setInterval(() => {
      const pId = nextId.current++;
      const newParticle: SmokeParticle = {
        id: pId,
        x: 50 + (Math.random() - 0.5) * 60, // spawn across the width of the central core die
        y: 80,
        size: 12 + Math.random() * 24,
        opacity: 0.15 + Math.random() * 0.35,
        speedY: -(0.9 + heat * 1.8 + Math.random() * 0.8),
        speedX: (Math.random() - 0.5) * 0.7,
        life: 0,
        maxLife: 60 + Math.random() * 30
      };
      setParticles(prev => [...prev, newParticle].slice(-30));
    }, spawnInterval);

    return () => clearInterval(spawnTimer);
  }, [heat]);

  useEffect(() => {
    let animFrame: number;
    const update = () => {
      setParticles(prev =>
        prev
          .map(p => ({
            ...p,
            x: p.x + p.speedX,
            y: p.y + p.speedY,
            life: p.life + 1,
            size: p.size + 0.35,
            opacity: p.opacity * 0.95
          }))
          .filter(p => p.life < p.maxLife && p.opacity > 0.01)
      );
      animFrame = requestAnimationFrame(update);
    };
    animFrame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animFrame);
  }, []);

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 10 }}>
      {particles.map(p => (
        <div
          key={p.id}
          style={{
            position: "absolute",
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(160, 160, 170, 0.45) 0%, rgba(160, 160, 170, 0) 70%)",
            filter: "blur(6px)",
            opacity: p.opacity * Math.min(1.0, heat * 1.5),
            transform: "translate(-50%, -50%)",
            willChange: "left, top, width, height, opacity"
          }}
        />
      ))}
    </div>
  );
};

export const Algorithms = ({
  bgAppsRef,
  headingRef,
}: {
  bgAppsRef: React.RefObject<HTMLDivElement | null>;
  headingRef: React.RefObject<HTMLDivElement | null>;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollIndicationRef = useRef<HTMLDivElement>(null);

  const [isSeqRunning, setIsSeqRunning] = useState(false);
  const [scale, setScale] = useState(1);
  const [isMobile, setIsMobile] = useState(false);
  const [hasOverloaded, setHasOverloaded] = useState(false);

  // States for interactive spec panels
  const [activeCpuIdx, setActiveCpuIdx] = useState(0);
  const [cpu4Heat, setCpu4Heat] = useState(0);
  const [activeModalCpu, setActiveModalCpu] = useState<number | null>(null);

  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      setIsMobile(w < 768);
      const maxW = 900;
      setScale(w < maxW ? w / maxW : 1);
    };
    window.addEventListener("resize", handleResize);
    handleResize();
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const TARGET_WORD = "ALGORITHMS";

  const runState = useRef({
    isRunning: false,
    hasRun: false,
  });

  const runTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const entranceTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const entranceTriggered = useRef(false);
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

  const setLightState = useCallback((isDark: boolean) => {
    const whiteBg = document.getElementById("white-bg-window");
    if (whiteBg) {
      gsap.killTweensOf(whiteBg);
      gsap.set(whiteBg, { x: isDark ? "-100vw" : 0, y: 0 });
    }
    window.dispatchEvent(new CustomEvent("dark-progress", { detail: isDark ? 1 : 0 }));
    if (isDark) {
      document.documentElement.classList.add("dark-theme");
    } else {
      document.documentElement.classList.remove("dark-theme");
    }
    if (headingRef.current) {
      gsap.set(headingRef.current, {
        color: isDark ? "#ffffff" : "#000000",
        textShadow: isDark ? "0 0 35px rgba(255, 255, 255, 0.8)" : "none",
      });
    }
  }, [headingRef]);

  const playBlackoutFlicker = useCallback(() => {
    const shakeEl = document.getElementById("cpu-shake-wrapper");

    scrambleToWord(currentTextRef.current, "ARVEX", 0.5, (txt) => {
      if (headingRef.current) headingRef.current.textContent = txt;
      currentTextRef.current = txt;
    });

    const flickerTl = gsap.timeline({
      onComplete: () => {
        runState.current.isRunning = false;
        runState.current.hasRun = true;
        setHasOverloaded(true);
        setActiveModalCpu(null);

        setLightState(true);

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

        const warningEl = document.getElementById("hud-val-warning");
        if (warningEl) {
          warningEl.style.opacity = "0";
        }
        
        if (shakeEl) {
          gsap.set(shakeEl, { opacity: 0 });
        }

        const gridBg = document.getElementById("panning-grid-bg");
        if (gridBg) {
          gsap.set(gridBg, { opacity: 0 });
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

    // Rapid screen-wide lights flicker
    flickerTl.add(() => setLightState(true), 0.1);
    flickerTl.add(() => setLightState(false), 0.18);
    flickerTl.add(() => setLightState(true), 0.25);
    flickerTl.add(() => setLightState(false), 0.31);
    flickerTl.add(() => setLightState(true), 0.37);
    flickerTl.add(() => setLightState(false), 0.42);
    flickerTl.add(() => setLightState(true), 0.47);
    flickerTl.add(() => setLightState(false), 0.51);
    flickerTl.add(() => setLightState(true), 0.55);
    flickerTl.add(() => setLightState(false), 0.63);
    flickerTl.add(() => setLightState(true), 0.69);
    flickerTl.add(() => setLightState(false), 0.73);
    flickerTl.add(() => setLightState(true), 0.77);

  }, [scrambleToWord, headingRef, setLightState]);

  // Triggers critical overload collapse and blackout sequence
  const triggerBlackoutSequence = useCallback(() => {
    if (runState.current.isRunning || runState.current.hasRun) return;
    runState.current.isRunning = true;
    setIsSeqRunning(true);
    setActiveModalCpu(null);

    if (typeof window !== "undefined" && (window as any).lenis) {
      (window as any).lenis.stop();
    }

    const cornerWires = document.getElementById("corner-wires-container");
    if (cornerWires) {
      gsap.to(cornerWires, { opacity: 0, duration: 0.5 });
    }

    const shakeEl = document.getElementById("cpu-shake-wrapper");

    const blackoutTl = gsap.timeline({
      onComplete: () => {
        playBlackoutFlicker();
      }
    });
    runTimelineRef.current = blackoutTl;

    // Shake violently for 1 second before fuses blow
    if (shakeEl) {
      const shakes = Array.from({ length: 15 }, () => ({
        x: (Math.random() - 0.5) * 16,
        y: (Math.random() - 0.5) * 16,
        duration: 0.06
      }));
      blackoutTl.to(shakeEl, {
        keyframes: shakes,
        ease: "none"
      });
    }
  }, [playBlackoutFlicker]);

  const playEntranceAnimation = useCallback(() => {
    if (entranceTriggered.current) return;
    entranceTriggered.current = true;

    if (entranceTimelineRef.current) {
      entranceTimelineRef.current.kill();
    }

    const tl = gsap.timeline();
    entranceTimelineRef.current = tl;

    if (headingRef.current) {
      headingRef.current.style.color = "#000000";
      tl.set(headingRef.current, { opacity: 0 }, 0);
      tl.to(headingRef.current, { opacity: 0.4, duration: 0.04 }, 0.02);
      tl.to(headingRef.current, { opacity: 0.1, duration: 0.03 }, 0.06);
      tl.to(headingRef.current, { opacity: 0.9, duration: 0.08 }, 0.09);
      tl.to(headingRef.current, { opacity: 0.3, duration: 0.05 }, 0.17);
      tl.to(headingRef.current, { opacity: 1, duration: 0.1 }, 0.22);
    }
  }, [headingRef]);

  const resetAlgorithms = useCallback(() => {
    if (typeof window !== "undefined" && (window as any).lenis) {
      (window as any).lenis.start();
    }

    window.dispatchEvent(new CustomEvent("team-particles", { detail: { active: false, shape: "arvex", opacity: 0 } }));
    const canvasContainer = document.getElementById("canvas-container");
    if (canvasContainer) canvasContainer.style.zIndex = "-1";

    runState.current.isRunning = false;
    runState.current.hasRun = false;
    entranceTriggered.current = false;
    setActiveModalCpu(null);

    if (runTimelineRef.current) {
      runTimelineRef.current.kill();
      runTimelineRef.current = null;
    }
    if (entranceTimelineRef.current) {
      entranceTimelineRef.current.kill();
      entranceTimelineRef.current = null;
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
      gsap.set(bgAppsRef.current, { x: "22vw", y: 0, scale: 3.2, opacity: 0.85 });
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
      headingRef.current.textContent = getScrambledText(0);
      headingRef.current.style.color = "#000000";
      headingRef.current.style.textShadow = "none";
      currentTextRef.current = getScrambledText(0);
    }

    setHasOverloaded(false);

    if (scrollIndicationRef.current) {
      scrollIndicationRef.current.style.opacity = "0";
    }

    setIsSeqRunning(false);
    
    setActiveCpuIdx(0);
    setCpu4Heat(0);

    const shakeEl = document.getElementById("cpu-shake-wrapper");
    if (shakeEl) {
      gsap.killTweensOf(shakeEl);
      gsap.set(shakeEl, { x: 0, y: 0, opacity: 1 });
    }

    for (let i = 0; i < 4; i++) {
      const card = document.getElementById(`cpu-card-${i}`);
      if (card) {
        gsap.killTweensOf(card);
        gsap.set(card, { x: 0, y: 0, scale: 1, opacity: 1 });
      }
    }

    const cornerWires = document.getElementById("corner-wires-container");
    if (cornerWires) {
      gsap.killTweensOf(cornerWires);
      gsap.set(cornerWires, { x: 0, y: 0, opacity: 1 });
    }

    const gridBg = document.getElementById("panning-grid-bg");
    if (gridBg) {
      gsap.killTweensOf(gridBg);
      gsap.set(gridBg, { x: 0, y: 0, opacity: 0 });
    }

    const wirePaths = document.querySelectorAll(".corner-wire-path");
    wirePaths.forEach((path) => {
      const p = path as SVGPathElement;
      const len = p.getTotalLength();
      p.style.strokeDashoffset = `${len}`;
    });

    window.dispatchEvent(new CustomEvent("dark-progress", { detail: 1 }));
    document.documentElement.classList.add("dark-theme");
    window.dispatchEvent(new CustomEvent("particles-hidden", { detail: false }));
  }, [headingRef, bgAppsRef, getScrambledText]);

  const restoreWhiteMotherboardState = useCallback(() => {
    window.dispatchEvent(new CustomEvent("team-particles", { detail: { active: false, shape: "arvex", opacity: 0 } }));
    const canvasContainer = document.getElementById("canvas-container");
    if (canvasContainer) canvasContainer.style.zIndex = "-1";

    runState.current.isRunning = false;
    runState.current.hasRun = false;
    entranceTriggered.current = false;
    setActiveModalCpu(null);

    if (runTimelineRef.current) {
      runTimelineRef.current.kill();
      runTimelineRef.current = null;
    }
    if (entranceTimelineRef.current) {
      entranceTimelineRef.current.kill();
      entranceTimelineRef.current = null;
    }
    if (activeScrambleRef.current) {
      activeScrambleRef.current.kill();
      activeScrambleRef.current = null;
    }

    gsap.killTweensOf(headingRef.current);

    const whiteBg = document.getElementById("white-bg-window");
    if (whiteBg) {
      gsap.killTweensOf(whiteBg);
      gsap.set(whiteBg, { x: 0, y: 0 });
    }

    if (bgAppsRef.current) {
      gsap.killTweensOf(bgAppsRef.current);
      gsap.set(bgAppsRef.current, { opacity: 0 });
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
      headingRef.current.style.opacity = "1";
      headingRef.current.textContent = "ALGORITHMS";
      headingRef.current.style.color = "#000000";
      headingRef.current.style.textShadow = "none";
      currentTextRef.current = "ALGORITHMS";
    }

    setHasOverloaded(false);

    if (scrollIndicationRef.current) {
      scrollIndicationRef.current.style.opacity = "0";
    }

    setIsSeqRunning(false);
    
    setActiveCpuIdx(0);
    setCpu4Heat(0);

    const shakeEl = document.getElementById("cpu-shake-wrapper");
    if (shakeEl) {
      gsap.killTweensOf(shakeEl);
      gsap.set(shakeEl, { x: 0, y: 0, opacity: 1 });
    }

    for (let i = 0; i < 4; i++) {
      const card = document.getElementById(`cpu-card-${i}`);
      if (card) {
        gsap.killTweensOf(card);
        gsap.set(card, { x: 0, y: 0, scale: 1, opacity: 1 });
      }
    }

    const cornerWires = document.getElementById("corner-wires-container");
    if (cornerWires) {
      gsap.killTweensOf(cornerWires);
      gsap.set(cornerWires, { x: 0, y: 0, opacity: 1 });
    }

    const gridBg = document.getElementById("panning-grid-bg");
    if (gridBg) {
      gsap.killTweensOf(gridBg);
      gsap.set(gridBg, { x: 0, y: 0, opacity: 0 });
    }

    const wirePaths = document.querySelectorAll(".corner-wire-path");
    wirePaths.forEach((path) => {
      const p = path as SVGPathElement;
      const len = p.getTotalLength();
      p.style.strokeDashoffset = `${len}`;
    });

    window.dispatchEvent(new CustomEvent("dark-progress", { detail: 0 }));
    document.documentElement.classList.remove("dark-theme");
    window.dispatchEvent(new CustomEvent("particles-hidden", { detail: true }));
  }, [headingRef, bgAppsRef]);

  useEffect(() => {
    const handleReset = () => {
      restoreWhiteMotherboardState();
    };
    window.addEventListener("reset-algorithms", handleReset);
    return () => window.removeEventListener("reset-algorithms", handleReset);
  }, [restoreWhiteMotherboardState]);

  // Scramble heading watermark on mount
  useEffect(() => {
    if (headingRef.current) {
      headingRef.current.textContent = getScrambledText(0);
      currentTextRef.current = getScrambledText(0);

      const isMobile = window.innerWidth < 768;
      gsap.set(headingRef.current, {
        left: isMobile ? "20%" : "12vw",
        top: isMobile ? "9vh" : "12vh",
        xPercent: 0,
        transformOrigin: "left center"
      });
    }
  }, [headingRef, getScrambledText]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const section = containerRef.current;
      if (!section) return;

      const wirePaths = gsap.utils.toArray<SVGPathElement>(".corner-wire-path");
      wirePaths.forEach((path) => {
        const length = path.getTotalLength();
        gsap.set(path, {
          strokeDasharray: length,
          strokeDashoffset: length,
        });
      });

      // 1. Transition ScrollTrigger (from Apps into Algorithms)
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

          const whiteBg = document.getElementById("white-bg-window");
          if (whiteBg) {
            gsap.set(whiteBg, { x: 0, y: `${(1 - tP) * 100}vh` });
          }

          if (bgAppsRef.current) {
            gsap.set(bgAppsRef.current, {
              y: `${-tP * 50}vh`,
              opacity: 0.85 * (1 - tP)
            });
          }

          if (headingRef.current) {
            gsap.set(headingRef.current, {
              y: (1 - tP) * 150,
              opacity: tP
            });
          }

          const darkProgress = 1 - tP;
          window.dispatchEvent(new CustomEvent("dark-progress", { detail: darkProgress }));
          if (darkProgress < 0.5) {
            document.documentElement.classList.remove("dark-theme");
          } else {
            document.documentElement.classList.add("dark-theme");
          }
        }
      });

      // Pinned GSAP timeline for multi-directional slides
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: `+=${SITE_CONFIG.algorithms.scrollDurationPercent}%`,
          scrub: true,
          pin: true,
          snap: {
            snapTo: [0.0, 0.40, 0.70, 0.95],
            duration: { min: 0.25, max: 0.55 },
            delay: 0.08,
            ease: "power2.inOut"
          },
          onUpdate: (self) => {
            if (self.direction === -1 && self.progress < 0.25 && runState.current.hasRun) {
              restoreWhiteMotherboardState();
            }
            if (self.direction === -1 && self.progress < 0.10) {
              entranceTriggered.current = false;
            }

            const p = self.progress;

            // Determine active index
            let idx = 0;
            if (p < 0.25) idx = 0;
            else if (p < 0.55) idx = 1;
            else if (p < 0.85) idx = 2;
            else idx = 3;

            setActiveCpuIdx((prev) => {
              if (prev !== idx) return idx;
              return prev;
            });

            // Real-time overheat calculation for CPU 4
            if (!runState.current.isRunning && !runState.current.hasRun) {
              if (p > 0.85) {
                const normP = Math.min(1.0, (p - 0.85) / 0.13); // scales from 0.85 to 0.98
                setCpu4Heat((prev) => {
                  if (Math.abs(prev - normP) > 0.005) return normP;
                  return prev;
                });

                // Shake CPU 4 directly based on heat (vibration effect)
                const shakeIntensity = normP * 6;
                const rx = (Math.random() - 0.5) * shakeIntensity;
                const ry = (Math.random() - 0.5) * shakeIntensity;
                gsap.set("#cpu-card-3", {
                  x: rx,
                  y: ry
                });
              } else {
                setCpu4Heat((prev) => {
                  if (prev !== 0) return 0;
                  return prev;
                });
                gsap.set("#cpu-card-3", {
                  x: 0,
                  y: 0
                });
              }
            }

            // Trigger critical collapse sequence at progress >= 0.99
            if (self.direction === 1 && self.progress >= 0.99 && !runState.current.isRunning && !runState.current.hasRun) {
              triggerBlackoutSequence();
            }
          },
          onToggle: (self) => {
            if (self.isActive && self.direction === 1) {
              playEntranceAnimation();
            }
          },
        },
      });

      // 1. Scramble "ALGORITHMS" watermark on scroll from 0 to 0.08
      const scrambleObj = { progress: 0 };
      tl.to(scrambleObj, {
        progress: 1,
        ease: "none",
        duration: 0.08,
        onUpdate: () => {
          if (headingRef.current && !runState.current.isRunning && !runState.current.hasRun) {
            headingRef.current.textContent = getScrambledText(scrambleObj.progress);
            currentTextRef.current = headingRef.current.textContent;
          }
        }
      }, 0);

      // Fade out "ALGORITHMS" watermark as we scroll deeper into the CPU cores (from 0.12 to 0.18)
      if (headingRef.current) {
        tl.to(headingRef.current, {
          opacity: 0,
          ease: "power1.inOut",
          duration: 0.06
        }, 0.12);
      }

      // 2. Corner Wires Growth (0.0 to 0.20) (Commented out)
      // const wireEase = "power1.inOut";
      // const wireStagger = 0.05;
      // tl.to(".top-left-wire-path", { strokeDashoffset: 0, ease: wireEase, stagger: wireStagger, duration: 0.20 }, 0);
      // tl.to(".top-right-wire-path", { strokeDashoffset: 0, ease: wireEase, stagger: wireStagger, duration: 0.20 }, 0);
      // tl.to(".bottom-left-wire-path", { strokeDashoffset: 0, ease: wireEase, stagger: wireStagger, duration: 0.20 }, 0);
      // tl.to(".bottom-right-wire-path", { strokeDashoffset: 0, ease: wireEase, stagger: wireStagger, duration: 0.20 }, 0);

      // 3. Grid backdrop fades in (0.0 to 0.20)
      tl.fromTo("#panning-grid-bg", {
        opacity: 0
      }, {
        opacity: 1,
        ease: "power1.inOut",
        duration: 0.20
      }, 0);

      // 4. Full Screen Motherboard Panning (50% screen offsets for closer, denser spacing!)

      // Pan 1: Stop 1 -> Stop 2 (0.20 -> 0.30)
      tl.to("#panning-grid-bg", {
        y: "-50vh",
        ease: "power1.inOut",
        duration: 0.10
      }, 0.20);

      // Pan 2: Stop 2 -> Stop 3 (0.50 -> 0.60)
      tl.to("#panning-grid-bg", {
        x: "-50vw",
        ease: "power1.inOut",
        duration: 0.10
      }, 0.50);

      // Pan 3: Stop 3 -> Stop 4 (0.80 -> 0.90)
      tl.to("#panning-grid-bg", {
        y: "-100vh",
        ease: "power1.inOut",
        duration: 0.10
      }, 0.80);

      // Dummy tween to pad out timeline to exactly 1.0 duration
      tl.to({}, { duration: 0.10 }, 0.90);

    }, containerRef);

    return () => {
      ctx.revert();
      window.dispatchEvent(new CustomEvent("particles-hidden", { detail: false }));
    };
  }, [bgAppsRef, getScrambledText, triggerBlackoutSequence, playBlackoutFlicker, resetAlgorithms, restoreWhiteMotherboardState]);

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
      {/* Panning Grid Background */}
      <div
        id="panning-grid-bg"
        style={{
          position: "absolute",
          left: "-100vw",
          top: "-100vh",
          width: "300vw",
          height: "350vh",
          backgroundImage: `
            linear-gradient(to right, var(--grid-color) 1.5px, transparent 1.5px),
            linear-gradient(to bottom, var(--grid-color) 1.5px, transparent 1.5px)
          `,
          backgroundSize: "60px 60px",
          backgroundPosition: "center center",
          zIndex: 0,
          pointerEvents: "none"
        }}
      >
        {/* Motherboard HTML circuit traces connecting the socket centers directly at their pins */}
        <div style={{ position: "absolute", left: 0, top: 0, width: "300vw", height: "350vh", pointerEvents: "none", zIndex: 1 }}>
          {/* Socket 1 <-> Socket 2: Vertical 11-lane Bus */}
          <div
            style={{
              position: "absolute",
              left: `calc(150vw - ${isMobile ? "70vw" : "clamp(280px, 32vw, 380px)"} / 2)`,
              top: "150vh",
              width: isMobile ? "70vw" : "clamp(280px, 32vw, 380px)",
              height: "50vh"
            }}
          >
            <div
              style={{
                position: "absolute",
                left: "28px",
                right: "28px",
                top: 0,
                bottom: 0,
                display: "flex",
                justifyContent: "space-between"
              }}
            >
                {Array.from({ length: 11 }).map((_, i) => {
                  const isFlowLane = i === 2 || i === 5 || i === 8;
                  const isForward = i === 2 || i === 8;
                  return (
                    <div
                      key={i}
                      style={{
                        width: "8px",
                        height: "100%",
                        position: "relative",
                        display: "flex",
                        justifyContent: "center"
                      }}
                    >
                      <div
                        style={{
                          width: "2px",
                          height: "100%",
                          backgroundColor: "var(--trace-color)",
                          position: "relative"
                        }}
                      >
                        {isFlowLane && (
                          <>
                            <div style={{ position: "absolute", left: "-2px", width: "6px", height: "20px", borderRadius: "3px", backgroundColor: "var(--trace-glow)", boxShadow: "0 0 8px var(--trace-glow), 0 0 16px var(--trace-glow)", animation: isForward ? "flow-lane-forward 3.2s linear infinite" : "flow-lane-backward 3.2s linear infinite", animationDelay: isForward ? (i === 2 ? "0s" : "0.4s") : "0.8s" }} />
                            <div style={{ position: "absolute", left: "-2px", width: "6px", height: "20px", borderRadius: "3px", backgroundColor: "var(--trace-glow)", boxShadow: "0 0 8px var(--trace-glow), 0 0 16px var(--trace-glow)", animation: isForward ? "flow-lane-forward 3.2s linear infinite" : "flow-lane-backward 3.2s linear infinite", animationDelay: isForward ? (i === 2 ? "1.6s" : "2.0s") : "2.4s" }} />
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
          </div>

          {/* Socket 2 <-> Socket 3: Horizontal 11-lane Bus */}
          <div
            style={{
              position: "absolute",
              left: "150vw",
              top: `calc(200vh - ${isMobile ? "70vw" : "clamp(280px, 32vw, 380px)"} / 2)`,
              width: "50vw",
              height: isMobile ? "70vw" : "clamp(280px, 32vw, 380px)"
            }}
          >
            <div
              style={{
                position: "absolute",
                top: "28px",
                bottom: "28px",
                left: 0,
                right: 0,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between"
              }}
            >
                {Array.from({ length: 11 }).map((_, i) => {
                  const isFlowLane = i === 2 || i === 5 || i === 8;
                  const isForward = i === 2 || i === 8;
                  return (
                    <div
                      key={i}
                      style={{
                        height: "8px",
                        width: "100%",
                        position: "relative",
                        display: "flex",
                        alignItems: "center"
                      }}
                    >
                      <div
                        style={{
                          height: "2px",
                          width: "100%",
                          backgroundColor: "var(--trace-color)",
                          position: "relative"
                        }}
                      >
                        {isFlowLane && (
                          <>
                            <div style={{ position: "absolute", top: "-2px", width: "20px", height: "6px", borderRadius: "3px", backgroundColor: "var(--trace-glow)", boxShadow: "0 0 8px var(--trace-glow), 0 0 16px var(--trace-glow)", animation: isForward ? "flow-lane-horiz-forward 3.2s linear infinite" : "flow-lane-horiz-backward 3.2s linear infinite", animationDelay: isForward ? (i === 2 ? "0.2s" : "0.6s") : "1.0s" }} />
                            <div style={{ position: "absolute", top: "-2px", width: "20px", height: "6px", borderRadius: "3px", backgroundColor: "var(--trace-glow)", boxShadow: "0 0 8px var(--trace-glow), 0 0 16px var(--trace-glow)", animation: isForward ? "flow-lane-horiz-forward 3.2s linear infinite" : "flow-lane-horiz-backward 3.2s linear infinite", animationDelay: isForward ? (i === 2 ? "1.8s" : "2.2s") : "2.6s" }} />
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
          </div>

          {/* Socket 3 <-> Socket 4: Vertical 11-lane Bus */}
          <div
            style={{
              position: "absolute",
              left: `calc(200vw - ${isMobile ? "70vw" : "clamp(280px, 32vw, 380px)"} / 2)`,
              top: "200vh",
              width: isMobile ? "70vw" : "clamp(280px, 32vw, 380px)",
              height: "50vh"
            }}
          >
            <div
              style={{
                position: "absolute",
                left: "28px",
                right: "28px",
                top: 0,
                bottom: 0,
                display: "flex",
                justifyContent: "space-between"
              }}
            >
                {Array.from({ length: 11 }).map((_, i) => {
                  const isFlowLane = i === 2 || i === 5 || i === 8;
                  const isForward = i === 2 || i === 8;
                  return (
                    <div
                      key={i}
                      style={{
                        width: "8px",
                        height: "100%",
                        position: "relative",
                        display: "flex",
                        justifyContent: "center"
                      }}
                    >
                      <div
                        style={{
                          width: "2px",
                          height: "100%",
                          backgroundColor: "var(--trace-color)",
                          position: "relative"
                        }}
                      >
                        {isFlowLane && (
                          <>
                            <div style={{ position: "absolute", left: "-2px", width: "6px", height: "20px", borderRadius: "3px", backgroundColor: "var(--trace-glow)", boxShadow: "0 0 8px var(--trace-glow), 0 0 16px var(--trace-glow)", animation: isForward ? "flow-lane-forward 3.2s linear infinite" : "flow-lane-backward 3.2s linear infinite", animationDelay: isForward ? (i === 2 ? "0.4s" : "0.8s") : "1.2s" }} />
                            <div style={{ position: "absolute", left: "-2px", width: "6px", height: "20px", borderRadius: "3px", backgroundColor: "var(--trace-glow)", boxShadow: "0 0 8px var(--trace-glow), 0 0 16px var(--trace-glow)", animation: isForward ? "flow-lane-forward 3.2s linear infinite" : "flow-lane-backward 3.2s linear infinite", animationDelay: isForward ? (i === 2 ? "2.0s" : "2.4s") : "2.8s" }} />
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
          </div>
        </div>
        {/* Spatial Sockets: Placing CPUs closer at 50vh/50vw offsets */}
        {CPUS_DATA.map((cpu, index) => {
          const isActive = activeCpuIdx === index;
          const isLast = index === 3;
          
          let centerX = "150vw";
          let centerY = "150vh";
          if (index === 1) {
            centerX = "150vw";
            centerY = "200vh";
          } else if (index === 2) {
            centerX = "200vw";
            centerY = "200vh";
          } else if (index === 3) {
            centerX = "200vw";
            centerY = "250vh";
          }

          const cardSize = isMobile ? "70vw" : "clamp(280px, 32vw, 380px)";

          return (
            <div
              key={cpu.id}
              id={`cpu-card-${index}`}
              style={{
                position: "absolute",
                left: `calc(${centerX} - ${cardSize} / 2)`,
                top: `calc(${centerY} - ${cardSize} / 2)`,
                width: cardSize,
                height: cardSize,
                opacity: 1, // CPU chips are permanently mounted on the motherboard
                transform: "scale(1)",
                borderRadius: "20px",
                background: "#121214",
                border: isLast
                  ? `1.5px solid rgba(239, 68, 68, ${0.15 + cpu4Heat * 0.85})`
                  : (isActive ? `1.5px solid rgba(${cpu.rgb}, 0.5)` : "1.5px solid rgba(255, 255, 255, 0.08)"),
                boxShadow: isLast
                  ? `0 25px 60px rgba(0, 0, 0, 0.6), 0 0 ${40 * cpu4Heat}px rgba(239, 68, 68, ${cpu4Heat * 0.65})`
                  : (isActive 
                      ? `0 25px 60px rgba(0, 0, 0, 0.45), 0 0 35px rgba(${cpu.rgb}, 0.35)`
                      : `0 15px 40px rgba(0, 0, 0, 0.35)`),
                transition: isLast ? "none" : "border-color 0.4s ease, box-shadow 0.4s ease, transform 0.3s ease",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "visible",
                pointerEvents: "none",
                cursor: "default",
                zIndex: 2
              }}
            >
                {/* Silver Connector Pins (protruding outside the substrate block) */}
                {/* Top Pins */}
                <div style={{ position: "absolute", top: "-15px", left: "28px", right: "28px", height: "15px", display: "flex", justifyContent: "space-between" }}>
                  {Array.from({ length: 11 }).map((_, i) => (
                    <div key={i} style={{
                      width: "8px",
                      height: "15px",
                      background: "linear-gradient(to right, #e2e8f0 0%, #cbd5e1 50%, #94a3b8 100%)",
                      borderRadius: "1px 1px 0 0",
                      boxShadow: "0 2px 4px rgba(0,0,0,0.15)"
                    }} />
                  ))}
                </div>
                {/* Bottom Pins */}
                <div style={{ position: "absolute", bottom: "-15px", left: "28px", right: "28px", height: "15px", display: "flex", justifyContent: "space-between" }}>
                  {Array.from({ length: 11 }).map((_, i) => (
                    <div key={i} style={{
                      width: "8px",
                      height: "15px",
                      background: "linear-gradient(to right, #e2e8f0 0%, #cbd5e1 50%, #94a3b8 100%)",
                      borderRadius: "0 0 1px 1px",
                      boxShadow: "0 -2px 4px rgba(0,0,0,0.15)"
                    }} />
                  ))}
                </div>
                {/* Left Pins */}
                <div style={{ position: "absolute", left: "-15px", top: "28px", bottom: "28px", width: "15px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  {Array.from({ length: 11 }).map((_, i) => (
                    <div key={i} style={{
                      width: "15px",
                      height: "8px",
                      background: "linear-gradient(to bottom, #e2e8f0 0%, #cbd5e1 50%, #94a3b8 100%)",
                      borderRadius: "1px 0 0 1px",
                      boxShadow: "2px 0 4px rgba(0,0,0,0.15)"
                    }} />
                  ))}
                </div>
                {/* Right Pins */}
                <div style={{ position: "absolute", right: "-15px", top: "28px", bottom: "28px", width: "15px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  {Array.from({ length: 11 }).map((_, i) => (
                    <div key={i} style={{
                      width: "15px",
                      height: "8px",
                      background: "linear-gradient(to bottom, #e2e8f0 0%, #cbd5e1 50%, #94a3b8 100%)",
                      borderRadius: "0 1px 1px 0",
                      boxShadow: "-2px 0 4px rgba(0,0,0,0.15)"
                    }} />
                  ))}
                </div>

                {/* Diagonal Notch Marker (top-left) */}
                <div style={{
                  position: "absolute",
                  top: "12px",
                  left: "12px",
                  width: "0",
                  height: "0",
                  borderStyle: "solid",
                  borderWidth: "10px 10px 0 0",
                  borderColor: isLast && cpu4Heat > 0.8 ? "#991b1b transparent transparent transparent" : "#cbd5e1 transparent transparent transparent",
                  opacity: 0.85,
                  transition: "border-color 0.3s"
                }} />

                {/* Smoke Emitter for CPU 4 (placed behind core die so it billows around it) */}
                {isLast && <SmokeEmitter heat={cpu4Heat} />}

                {/* Inner Core Die */}
                <div
                  style={{
                    width: "74%",
                    height: "74%",
                    borderRadius: "16px",
                    background: isLast
                      ? `linear-gradient(135deg, rgb(${Math.floor(220 + cpu4Heat * 35)}, ${Math.floor(38 * (1 - cpu4Heat))}, ${Math.floor(38 * (1 - cpu4Heat))}) 0%, rgb(${Math.floor(127 * (1 - cpu4Heat) + cpu4Heat * 128)}, 10, 10) 100%)`
                      : `linear-gradient(135deg, ${cpu.color1} 0%, ${cpu.color2} 100%)`,
                    border: isLast
                      ? `3px solid rgba(239, 68, 68, ${0.3 + cpu4Heat * 0.7})`
                    : `3px solid rgba(255, 255, 255, 0.15)`,
                    boxShadow: isLast
                      ? `inset 0 4px 15px rgba(0, 0, 0, 0.6), 0 0 20px rgba(239, 68, 68, ${cpu4Heat * 0.4})`
                      : `inset 0 4px 15px rgba(0, 0, 0, 0.4)`,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                    overflow: "hidden",
                    zIndex: 2,
                  }}
                >
                  {/* Specular Gloss Overlay */}
                  <div style={{
                    position: "absolute",
                    inset: 0,
                    background: "linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0) 50%)",
                    borderRadius: "12px",
                    pointerEvents: "none"
                  }} />

                  {/* Central CPU Core Name */}
                  <span
                    style={{
                      fontFamily: "monospace",
                      fontSize: "2.1rem",
                      fontWeight: 900,
                      color: "#ffffff",
                      letterSpacing: "1px",
                      textShadow: "0 2px 10px rgba(0,0,0,0.45)",
                      marginBottom: "0.2rem",
                      animation: isLast && cpu4Heat > 0.8 ? "hud-flash 0.3s infinite steps(2)" : "none"
                    }}
                  >
                    {cpu.name}
                  </span>

                  {/* Subtitle / Algorithm Name */}
                  <span
                    style={{
                      fontFamily: "monospace",
                      fontSize: "0.55rem",
                      fontWeight: 700,
                      color: "rgba(255,255,255,0.75)",
                      letterSpacing: "1.5px",
                      textTransform: "uppercase",
                      textShadow: "0 1px 4px rgba(0,0,0,0.3)"
                    }}
                  >
                    {cpu.title}
                  </span>

                  {/* Barcode connection lines */}
                  <div style={{ display: "flex", gap: "3.5px", justifyContent: "center", alignItems: "flex-end", height: "18px", opacity: 0.75, marginTop: "1.5rem" }}>
                    {[8, 14, 10, 6, 18, 8, 14, 4, 12, 18, 10, 6].map((h, i) => (
                      <div key={i} style={{ width: "2px", height: `${h}px`, backgroundColor: "#ffffff", borderRadius: "0.5px" }} />
                    ))}
                  </div>
                </div>
              </div>
          );
        })}
      </div>

      {/* Corner Wires Container (Disabled) */}

      {/* Scroll to continue indication */}
      <div
        ref={scrollIndicationRef}
        style={{
          position: "absolute",
          bottom: "8vh",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 2,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "8px",
          opacity: 0,
          pointerEvents: "none",
          transition: "opacity 0.4s ease",
        }}
      >
        <span style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.25em", color: "#ffffff", opacity: 0.7, textTransform: "uppercase" }}>
          scroll to continue
        </span>
        <svg width="12" height="18" viewBox="0 0 12 18" fill="none" style={{ animation: "scroll-bounce 1.6s infinite ease-in-out" }}>
          <path d="M6 1V17M6 17L1 12M6 17L11 12" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {/* Danger Warning Alert HUD */}
      <div
        id="hud-val-warning"
        style={{
          position: "fixed",
          bottom: "6vh",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 10,
          padding: "0.8rem 1.6rem",
          backgroundColor: cpu4Heat > 0.7 ? "rgba(239, 68, 68, 0.15)" : "rgba(239, 68, 68, 0.05)",
          border: cpu4Heat > 0.7 ? "1.5px solid #ef4444" : "1.5px solid rgba(239, 68, 68, 0.3)",
          borderRadius: "8px",
          color: "#ef4444",
          fontSize: "0.8rem",
          fontWeight: 700,
          fontFamily: "monospace",
          textAlign: "center",
          opacity: cpu4Heat > 0.5 && !hasOverloaded ? 1 : 0,
          pointerEvents: "none",
          transition: "opacity 0.2s ease, border-color 0.2s, color 0.2s, background-color 0.2s",
          letterSpacing: "1px",
          boxShadow: cpu4Heat > 0.7 ? "0 0 15px rgba(239, 68, 68, 0.35)" : "none",
          animation: cpu4Heat > 0.8 ? "hud-flash 0.4s infinite steps(2)" : "none"
        }}
      >
        [ SYSTEM OVERLOAD: CORE TEMPERATURE CRITICAL ({Math.floor(55 + cpu4Heat * 70)}°C) ]
      </div>

      {/* Main CPU Shake Wrapper (alignment bounds) */}
      <div
        id="cpu-shake-wrapper"
        style={{
          position: "absolute",
          top: isMobile ? "40%" : "28%",
          left: 0,
          right: 0,
          height: isMobile ? "55%" : "64%",
          pointerEvents: "none",
          overflow: "visible",
        }}
      />

      {/* Interactive Glassmorphic Details Modal */}
      {activeModalCpu !== null && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.65)",
            backdropFilter: "blur(14px)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "auto",
          }}
          onClick={() => setActiveModalCpu(null)} // Click background to close
        >
          <div
            style={{
              width: "90vw",
              maxWidth: "520px",
              backgroundColor: "rgba(18, 18, 22, 0.95)",
              border: `1.5px solid rgba(${CPUS_DATA[activeModalCpu].rgb}, 0.35)`,
              borderRadius: "20px",
              padding: "2.4rem",
              boxShadow: `0 30px 70px rgba(0,0,0,0.85), 0 0 45px rgba(${CPUS_DATA[activeModalCpu].rgb}, 0.2)`,
              position: "relative",
              animation: "modal-open 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards",
            }}
            onClick={(e) => e.stopPropagation()} // Prevent close on modal click
          >
            {/* Close Button */}
            <button
              onClick={() => setActiveModalCpu(null)}
              style={{
                position: "absolute",
                top: "1.2rem",
                right: "1.2rem",
                background: "none",
                border: "none",
                color: "rgba(255, 255, 255, 0.4)",
                cursor: "pointer",
                fontSize: "1.1rem",
                fontFamily: "monospace",
                transition: "color 0.2s"
              }}
              onMouseEnter={(e) => e.currentTarget.style.color = "#ffffff"}
              onMouseLeave={(e) => e.currentTarget.style.color = "rgba(255,255,255,0.4)"}
            >
              [X]
            </button>

            {/* Core Classification Tag */}
            <span style={{
              display: "block",
              fontSize: "0.7rem",
              fontWeight: 800,
              letterSpacing: "0.2em",
              color: `rgba(${CPUS_DATA[activeModalCpu].rgb}, 0.85)`,
              textTransform: "uppercase",
              fontFamily: "monospace",
              marginBottom: "0.8rem"
            }}>
              {CPUS_DATA[activeModalCpu].tag}
            </span>

            {/* Core Full Title */}
            <h3 style={{
              fontSize: "1.8rem",
              fontWeight: 900,
              color: "#ffffff",
              fontFamily: "monospace",
              letterSpacing: "1px",
              marginBottom: "1.4rem",
              borderBottom: "1.5px solid rgba(255,255,255,0.1)",
              paddingBottom: "0.8rem"
            }}>
              {CPUS_DATA[activeModalCpu].title}
            </h3>

            {/* Core Dynamic Writeup */}
            <p style={{
              fontSize: "0.95rem",
              lineHeight: 1.6,
              color: "rgba(255, 255, 255, 0.8)",
              marginBottom: "2rem"
            }}>
              {CPUS_DATA[activeModalCpu].desc}
            </p>

            {/* Hardware Metrics Table */}
            <div style={{
              fontFamily: "monospace",
              fontSize: "0.78rem",
              backgroundColor: "rgba(0, 0, 0, 0.22)",
              border: "1px solid rgba(255,255,255,0.06)",
              borderRadius: "8px",
              padding: "1rem"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                <span style={{ color: "#64748b" }}>CORE TYPE:</span>
                <span style={{ color: "#ffffff", fontWeight: 700 }}>{CPUS_DATA[activeModalCpu].name} LAYER</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                <span style={{ color: "#64748b" }}>SCHEDULER:</span>
                <span style={{ color: "#ffffff", fontWeight: 700 }}>HARDWARE_SYNCHRONOUS</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>STATUS:</span>
                <span style={{ color: activeModalCpu === 3 ? "#ef4444" : "#22c55e", fontWeight: 700 }}>
                  {activeModalCpu === 3 ? "UNOPTIMIZED_STACK_ERROR" : "OPTIMAL_ACTIVE"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        :root {
          --wire-color: rgba(0, 0, 0, 0.22);
          --grid-color: rgba(0, 0, 0, 0.05);
          --trace-color: rgba(0, 0, 0, 0.16);
          --trace-glow: rgba(14, 165, 233, 0.85);
        }
        .dark-theme {
          --wire-color: rgba(255, 255, 255, 0.26);
          --grid-color: rgba(255, 255, 255, 0.05);
          --trace-color: rgba(255, 255, 255, 0.16);
          --trace-glow: rgba(6, 182, 212, 0.9);
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes spin-reverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @keyframes ping-slow {
          0% { transform: scale(0.5); opacity: 0.8; }
          100% { transform: scale(1.8); opacity: 0; }
        }
        @keyframes pulse-glow {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 1.0; }
        }
        @keyframes hud-flash {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }
        @keyframes scroll-bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(6px); }
        }
        @keyframes modal-open {
          from { opacity: 0; transform: scale(0.92) translateY(10px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes flow-lane-forward {
          0% { top: 0; opacity: 0; }
          8% { opacity: 1; }
          92% { opacity: 1; }
          100% { top: 100%; opacity: 0; }
        }
        @keyframes flow-lane-backward {
          0% { top: 100%; opacity: 0; }
          8% { opacity: 1; }
          92% { opacity: 1; }
          100% { top: 0; opacity: 0; }
        }
        @keyframes flow-lane-horiz-forward {
          0% { left: 0; opacity: 0; }
          8% { opacity: 1; }
          92% { opacity: 1; }
          100% { left: 100%; opacity: 0; }
        }
        @keyframes flow-lane-horiz-backward {
          0% { left: 100%; opacity: 0; }
          8% { opacity: 1; }
          92% { opacity: 1; }
          100% { left: 0; opacity: 0; }
        }
      ` }} />
    </div>
  );
};
