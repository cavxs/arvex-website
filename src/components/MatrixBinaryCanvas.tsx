"use client";
import React, { useEffect, useRef } from "react";
import { SITE_CONFIG } from "@/config/site";

// ─── FLYWEIGHT PATTERN IMPLEMENTATION ──────────────────────────────────────────
interface GlyphFlyweights {
  bgZero: HTMLCanvasElement;
  bgOne: HTMLCanvasElement;
  algoZero: HTMLCanvasElement;
  algoOne: HTMLCanvasElement;
  algoZeroAccent: HTMLCanvasElement;
  algoOneAccent: HTMLCanvasElement;
  fluidZeroEmerald: HTMLCanvasElement;
  fluidOneEmerald: HTMLCanvasElement;
  fluidZeroCyan: HTMLCanvasElement;
  fluidOneCyan: HTMLCanvasElement;
  fluidZeroBright: HTMLCanvasElement;
  fluidOneBright: HTMLCanvasElement;
  size: number;
}

const createGlyphFlyweights = (fontSize: number): GlyphFlyweights => {
  const size = Math.ceil(fontSize * 3.0);
  const blurAmount = Math.max(3, Math.min(14, fontSize * 1.2));

  const makeSprite = (
    char: string,
    color: string,
    glowColor?: string,
    blur = 0,
  ): HTMLCanvasElement => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.font = `900 ${fontSize}px monospace, 'Courier New', monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (glowColor && blur > 0) {
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = blur;
        ctx.fillStyle = glowColor;
        ctx.fillText(char, size / 2, size / 2);
        ctx.fillText(char, size / 2, size / 2);
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = color;
      ctx.fillText(char, size / 2, size / 2);
    }
    return canvas;
  };

  return {
    bgZero: makeSprite("0", "rgba(52, 211, 153, 0.65)", "rgba(52, 211, 153, 0.3)", 3),
    bgOne: makeSprite("1", "rgba(52, 211, 153, 0.65)", "rgba(52, 211, 153, 0.3)", 3),
    algoZero: makeSprite("0", "#ffffff", "#10b981", blurAmount),
    algoOne: makeSprite("1", "#ffffff", "#10b981", blurAmount),
    algoZeroAccent: makeSprite("0", "#f0fdf4", "#34d399", blurAmount * 1.25),
    algoOneAccent: makeSprite("1", "#e0f2fe", "#38bdf8", blurAmount * 1.25),
    fluidZeroEmerald: makeSprite("0", "#34d399", "#10b981", blurAmount),
    fluidOneEmerald: makeSprite("1", "#34d399", "#10b981", blurAmount),
    fluidZeroCyan: makeSprite("0", "#38bdf8", "#0284c7", blurAmount),
    fluidOneCyan: makeSprite("1", "#38bdf8", "#0284c7", blurAmount),
    fluidZeroBright: makeSprite("0", "#ffffff", "#34d399", blurAmount * 1.4),
    fluidOneBright: makeSprite("1", "#ffffff", "#34d399", blurAmount * 1.4),
    size,
  };
};

const flyweightCache = new Map<number, GlyphFlyweights>();

const getGlyphFlyweights = (fontSize: number): GlyphFlyweights => {
  if (flyweightCache.has(fontSize)) {
    return flyweightCache.get(fontSize)!;
  }
  const flyweights = createGlyphFlyweights(fontSize);
  flyweightCache.set(fontSize, flyweights);
  return flyweights;
};

const STAGES_DATA = [
  { title: "ALGORITHMS", scrollText: "SCROLL" },
  { title: "EMPLOYEE SCHEDULING" },
  { title: "FLIGHT & TRIP PLANNING" },
  { title: "MARKET ANALYZER" },
];

interface GridCell {
  x: number;
  y: number;
  currentChar: "0" | "1";
  threshold: number;
  morphThreshold: number;
  isTargetMasks: boolean[];
  isAccent: boolean;
  flipSpeed: number;
  timer: number;
  isBgNode?: boolean;
}

interface FluidParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  char: "0" | "1";
  life: number;
  maxLife: number;
  size: number;
  flipTimer: number;
  flipSpeed: number;
  type: "emerald" | "cyan" | "bright";
}

interface VelocityCell {
  vx: number;
  vy: number;
  density: number;
}

// Helper: Binary User Avatar Icon pixel-mask check with distinct round head, neck gap & curved shoulders
const isInsideUserIcon = (
  ax: number,
  ay: number,
  cx: number,
  cy: number,
): { hit: boolean; isHead: boolean; isCore: boolean } => {
  const iconSize = 85; // total screen size in pixels
  const relX = (cx - ax) / iconSize; // -0.5 to 0.5
  const relY = (cy - ay) / iconSize; // -0.5 to 0.5

  if (Math.abs(relX) > 0.5 || Math.abs(relY) > 0.5) {
    return { hit: false, isHead: false, isCore: false };
  }

  // 1. Distinct Round Head: center at (0, -0.22), radius = 0.18
  const headDist = Math.hypot(relX, relY - -0.22);
  if (headDist <= 0.18) {
    return { hit: true, isHead: true, isCore: headDist <= 0.08 };
  }

  // 2. Clear Neck Gap: between relY = -0.04 and relY = 0.04 (creates clear visual separation)
  if (relY > -0.04 && relY < 0.04) {
    return { hit: false, isHead: false, isCore: false };
  }

  // 3. Smooth Curved Shoulders / Torso: from relY = 0.04 to relY = 0.44
  if (relY >= 0.04 && relY <= 0.44) {
    const progress = (relY - 0.04) / 0.4; // 0 to 1
    const shoulderW = 0.42 * Math.sin(progress * Math.PI * 0.85); // smooth curved silhouette
    if (Math.abs(relX) <= shoulderW) {
      return {
        hit: true,
        isHead: false,
        isCore: Math.abs(relX) <= shoulderW * 0.4,
      };
    }
  }

  return { hit: false, isHead: false, isCore: false };
};

// Helper: Top & Bottom Animated HUD Icons per Stage (Employee User Avatars, Nodes, Radar Airplanes, Quant Waves)
let cachedFlightsData: any = null;
let cachedWidth = 0;
let cachedHeight = 0;

const getFlightsData = (width: number, height: number) => {
  if (cachedFlightsData && cachedWidth === width && cachedHeight === height) {
    return cachedFlightsData;
  }

  const isMobile = width < 768;

  const clusters = isMobile
    ? [
        // West Cluster (Americas)
        [
          { cx: width * 0.18, cy: height * 0.38 },
          { cx: width * 0.28, cy: height * 0.32 },
          { cx: width * 0.34, cy: height * 0.44 },
          { cx: width * 0.22, cy: height * 0.5 },
        ],
        // Central Cluster (Europe / MidEast / Africa)
        [
          { cx: width * 0.44, cy: height * 0.56 },
          { cx: width * 0.58, cy: height * 0.52 },
          { cx: width * 0.54, cy: height * 0.66 },
          { cx: width * 0.4, cy: height * 0.62 },
        ],
        // East Cluster (Asia / Pacific)
        [
          { cx: width * 0.72, cy: height * 0.38 },
          { cx: width * 0.85, cy: height * 0.32 },
          { cx: width * 0.82, cy: height * 0.44 },
          { cx: width * 0.68, cy: height * 0.5 },
        ],
      ]
    : [
        [
          { cx: width * 0.18, cy: height * 0.38 },
          { cx: width * 0.28, cy: height * 0.28 },
          { cx: width * 0.34, cy: height * 0.42 },
          { cx: width * 0.22, cy: height * 0.5 },
        ],
        [
          { cx: width * 0.45, cy: height * 0.75 },
          { cx: width * 0.58, cy: height * 0.7 },
          { cx: width * 0.52, cy: height * 0.88 },
          { cx: width * 0.38, cy: height * 0.85 },
        ],
        [
          { cx: width * 0.72, cy: height * 0.35 },
          { cx: width * 0.85, cy: height * 0.28 },
          { cx: width * 0.82, cy: height * 0.45 },
          { cx: width * 0.68, cy: height * 0.5 },
        ],
      ];

  const rawConns: any[] = [];
  const addIntraCluster = (cIdx: number, startP: number, endP: number) => {
    const cluster = clusters[cIdx];
    for (let i = 0; i < cluster.length; i++) {
      for (let j = i + 1; j < cluster.length; j++) {
        rawConns.push({
          p0: cluster[i],
          p1: cluster[j],
          startP: startP + (i + j) * 0.015,
          endP,
          curvature: 0.15,
        });
      }
    }
  };

  addIntraCluster(0, 0.0, 0.15);
  rawConns.push({
    p0: clusters[0][2],
    p1: clusters[1][0],
    startP: 0.1,
    endP: 0.25,
    curvature: 0.25,
  });
  rawConns.push({
    p0: clusters[0][3],
    p1: clusters[1][3],
    startP: 0.15,
    endP: 0.3,
    curvature: 0.25,
  });
  addIntraCluster(1, 0.2, 0.4);
  rawConns.push({
    p0: clusters[1][1],
    p1: clusters[2][0],
    startP: 0.35,
    endP: 0.5,
    curvature: 0.25,
  });
  rawConns.push({
    p0: clusters[1][2],
    p1: clusters[2][2],
    startP: 0.4,
    endP: 0.55,
    curvature: 0.25,
  });
  addIntraCluster(2, 0.45, 0.6);
  rawConns.push({
    p0: clusters[2][3],
    p1: clusters[0][1],
    startP: 0.5,
    endP: 0.6,
    curvature: 0.3,
  });

  const arcs = rawConns.map((c) => {
    const dx = c.p1.cx - c.p0.cx;
    const dy = c.p1.cy - c.p0.cy;
    const L = Math.hypot(dx, dy);

    let nx = -dy / L;
    let ny = dx / L;
    if (ny < 0) {
      nx = -nx;
      ny = -ny;
    }

    const H = L * c.curvature;
    const R = (0.25 * L * L + H * H) / (2 * H);

    const mx = c.p0.cx + dx / 2;
    const my = c.p0.cy + dy / 2;
    const cx = mx + nx * (R - H);
    const cy = my + ny * (R - H);

    const theta0 = Math.atan2(c.p0.cy - cy, c.p0.cx - cx);
    const theta1 = Math.atan2(c.p1.cy - cy, c.p1.cx - cx);

    let dTheta = theta1 - theta0;
    while (dTheta > Math.PI) dTheta -= 2 * Math.PI;
    while (dTheta < -Math.PI) dTheta += 2 * Math.PI;

    return { ...c, cx, cy, R, theta0, dTheta, L };
  });

  cachedFlightsData = { clusters, arcs };
  cachedWidth = width;
  cachedHeight = height;
  return cachedFlightsData;
};

let cachedCandlesData: any = null;
const getCandlesData = (width: number, height: number) => {
  if (cachedCandlesData && cachedWidth === width && cachedHeight === height) {
    return cachedCandlesData;
  }

  const candles = [];
  const candleWidth = 32;
  const numCandles = Math.floor((width * 2) / candleWidth); // Generate enough to scroll

  let currentPrice = height * 0.5;

  // Generate right to left (index 0 is left-most, meaning oldest)
  // Actually, we'll just generate an array and scroll it leftwards.
  for (let i = 0; i < numCandles; i++) {
    const move = (Math.random() - 0.45) * height * 0.25;
    const close = currentPrice - move;
    const open = currentPrice;

    const high = Math.min(open, close) - Math.random() * height * 0.15;
    const low = Math.max(open, close) + Math.random() * height * 0.15;

    const isBullish = close < open;

    candles.push({
      open,
      close,
      high,
      low,
      isBullish,
    });

    currentPrice = close;

    // Keep price bounded between 0.28 and 0.72 so it doesn't overlap text at 0.85
    if (currentPrice < height * 0.28)
      currentPrice = height * 0.28 + Math.random() * 40;
    if (currentPrice > height * 0.72)
      currentPrice = height * 0.72 - Math.random() * 40;
  }

  cachedCandlesData = candles;
  return candles;
};
const getTopAnimatedHUDMask = (
  stage: number,
  stageProgress: number,
  x: number,
  y: number,
  width: number,
  height: number,
  time: number,
  clockAngle: number,
  clockVelocity: number,
  clockTrailLength: number,
): {
  isHUD: boolean;
  isAccent: boolean;
  colorType: "emerald" | "cyan" | "bright";
} => {
  const topY = height * 0.18;
  const isMobile = width < 768;

  if (stage === 1) {
    // ─── STAGE 1: EMPLOYEE SCHEDULING - Magnificent Matrix Clock & Radar ───
    const cx = width / 2;
    const cy = height / 2;
    const r = Math.min(width, height) * (isMobile ? 0.43 : 0.38);

    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.hypot(dx, dy);
    const textZoneH = isMobile ? 55 : 45;
    const textZoneW = width * (isMobile ? 0.44 : 0.4);
    const inTextZone = Math.abs(dy) < textZoneH && Math.abs(dx) < textZoneW;

    if (inTextZone) {
      return { isHUD: false, isAccent: false, colorType: "emerald" };
    }

    // Dotted Crosshairs (Background structural lines)
    if (dist > 45 && dist < r * 1.15) {
      const lineThick = isMobile ? 4.0 : 1.5;
      if (Math.abs(dx) <= lineThick || Math.abs(dy) <= lineThick) {
        if (dist % 24 < 12) {
          return { isHUD: true, isAccent: false, colorType: "emerald" };
        }
      }
    }

    if (dist <= r + 15) {
      // High-Tech Outer Ring
      if (Math.abs(dist - r) <= 4.5) {
        const angle = Math.atan2(dy, dx);
        const tick = Math.abs(Math.sin(angle * 12));
        if (tick > 0.85)
          return { isHUD: true, isAccent: true, colorType: "bright" };
        return { isHUD: true, isAccent: false, colorType: "emerald" };
      }

      // Inner Track 1 (Fast rotating cyan dashes)
      const r1 = r * 0.85;
      if (Math.abs(dist - r1) <= (isMobile ? 5.0 : 3)) {
        const angle = Math.atan2(dy, dx);
        if (Math.sin(angle * 24 - time * 2.5) > 0.4)
          return { isHUD: true, isAccent: false, colorType: "cyan" };
      }

      // Inner Track 2 (Slow counter-rotating thick emerald dashes)
      const r2 = r * 0.6;
      if (Math.abs(dist - r2) <= (isMobile ? 6.5 : 5.5)) {
        const angle = Math.atan2(dy, dx);
        if (Math.sin(angle * 8 + time * 1.0) > 0.6)
          return { isHUD: true, isAccent: true, colorType: "emerald" };
      }

      // Center Core Structure
      if (dist <= 10)
        return { isHUD: true, isAccent: true, colorType: "bright" };
      if (Math.abs(dist - 20) <= 2.5) {
        const angle = Math.atan2(dy, dx);
        if (Math.sin(angle * 6 + time * 3.0) > 0.0)
          return { isHUD: true, isAccent: true, colorType: "cyan" };
      }

      const targetAngle = clockAngle;
      const cellAngle = Math.atan2(dy, dx);

      // Dynamic Radar sweep trailing the clock hand
      let angleDiff = targetAngle - cellAngle;
      const isClockwise = clockVelocity >= 0;

      if (isClockwise) {
        angleDiff = ((angleDiff % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      } else {
        angleDiff = -angleDiff;
        angleDiff = ((angleDiff % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      }

      const trailLength = clockTrailLength;
      const innerTrailR = 25;
      const outerTrailR = r * 0.98;

      if (
        trailLength > 0.02 &&
        dist > innerTrailR &&
        dist < outerTrailR &&
        angleDiff > 0 &&
        angleDiff < trailLength
      ) {
        const cellNoise = ((x * 17 + y * 31) % 100) / 100;
        if (cellNoise < ((trailLength - angleDiff) / trailLength) * 0.7) {
          return { isHUD: true, isAccent: false, colorType: "cyan" };
        }
      }

      // Main Targeting Hand (tracks mouse directly)
      const minCos = Math.cos(targetAngle);
      const minSin = Math.sin(targetAngle);
      const minProj = dx * minCos + dy * minSin;
      const minPerp = Math.abs(dx * -minSin + dy * minCos);

      if (minProj > 0 && minProj <= r * 0.95 && minPerp <= (isMobile ? 6 : 3.5)) {
        return { isHUD: true, isAccent: true, colorType: "bright" };
      }

      // Secondary Sweeping Hand (Hour hand)
      const hrAngle = time * 0.35;
      const hrCos = Math.cos(hrAngle);
      const hrSin = Math.sin(hrAngle);
      const hrProj = dx * hrCos + dy * hrSin;
      const hrPerp = Math.abs(dx * -hrSin + dy * hrCos);

      if (hrProj > 0 && hrProj <= r * 0.55 && hrPerp <= (isMobile ? 8 : 5)) {
        return { isHUD: true, isAccent: true, colorType: "emerald" };
      }
    }
  } else if (stage === 0) {
    // ─── STAGE 0: ALGORITHMS ───
    // Clean - no arrow overlay
  } else if (stage === 2) {
    // ─── STAGE 2: FLIGHT & TRIP PLANNING - Circular Arc Flight Network ───
    const { clusters, arcs } = getFlightsData(width, height);

    const coreR = isMobile ? 8 : 8;
    const bodyR = isMobile ? 18 : 22;
    const ringR = isMobile ? 22 : 26;
    const pulseBaseR = isMobile ? 26 : 30;
    const maxDist = isMobile ? 32 : 36;

    // Render airports (nodes / terminals)
    for (let c = 0; c < clusters.length; c++) {
      for (let i = 0; i < clusters[c].length; i++) {
        const ap = clusters[c][i];
        const dist = Math.hypot(x - ap.cx, y - ap.cy);

        const activeThresh = c === 0 ? 0.0 : c === 1 ? 0.2 : 0.45;
        const isActive = stageProgress >= activeThresh;

        if (dist <= maxDist) {
          // Bright white center core
          if (dist <= coreR) {
            return {
              isHUD: true,
              isAccent: isActive,
              colorType: isActive ? "bright" : "emerald",
            };
          }
          // Solid glowing cyan body fill across the entire terminal hub!
          if (dist <= bodyR) {
            return {
              isHUD: true,
              isAccent: false,
              colorType: isActive ? "cyan" : "emerald",
            };
          }
          // Accent ring around the hub
          if (Math.abs(dist - ringR) <= (isMobile ? 3.5 : 3)) {
            return {
              isHUD: true,
              isAccent: isActive,
              colorType: isActive ? "bright" : "emerald",
            };
          }
          // Outer dynamic pulse halo
          const pulseR =
            pulseBaseR + Math.sin(time * 3 + c * 2 + i) * (isMobile ? 3 : 3);
          if (Math.abs(dist - pulseR) <= (isMobile ? 3 : 2)) {
            return {
              isHUD: true,
              isAccent: false,
              colorType: isActive ? "cyan" : "emerald",
            };
          }
        }
      }
    }

    // Render circular flight paths (arcs)
    for (let i = 0; i < arcs.length; i++) {
      const arc = arcs[i];
      if (stageProgress > arc.startP) {
        const flightProgress = Math.min(
          1.0,
          (stageProgress - arc.startP) / (arc.endP - arc.startP),
        );

        const dxC = x - arc.cx;
        const dyC = y - arc.cy;
        const dist = Math.hypot(dxC, dyC);

        if (Math.abs(dist - arc.R) <= (isMobile ? 5 : 6)) {
          const theta = Math.atan2(dyC, dxC);
          let cellDTheta = theta - arc.theta0;
          while (cellDTheta > Math.PI) cellDTheta -= 2 * Math.PI;
          while (cellDTheta < -Math.PI) cellDTheta += 2 * Math.PI;

          let t = cellDTheta / arc.dTheta;

          if (t >= -0.05 && t <= flightProgress) {
            const arcDist = t * Math.abs(arc.dTheta) * arc.R;
            const currentArcLen = flightProgress * Math.abs(arc.dTheta) * arc.R;

            const dashPos = arcDist - time * 180;
            if (((dashPos % 180) + 180) % 180 < 45) {
              return { isHUD: false, isAccent: false, colorType: "emerald" };
            }

            if (currentArcLen - arcDist < 25 && currentArcLen - arcDist >= -5) {
              return { isHUD: true, isAccent: true, colorType: "bright" };
            }

            if (Math.abs(dist - arc.R) <= (isMobile ? 5.5 : 3)) {
              return { isHUD: true, isAccent: false, colorType: "cyan" };
            }
          }
        }
      }
    }
  } else if (stage === 3) {
    // ─── STAGE 3: MARKET ANALYZER - Clean Quant Sine Wave & Bounded Laser Scanner ───
    const midLineY = height * 0.48;

    // 2. Clean Quant Sine Wave Line
    const maY =
      midLineY +
      Math.sin(x * 0.008 + time * 2.0) * (height * 0.16) +
      Math.cos(x * 0.016 - time * 2.8) * 12;
    if (Math.abs(y - maY) <= (isMobile ? 4.5 : 2.5)) {
      return { isHUD: true, isAccent: true, colorType: "bright" };
    }

    // 3. Laser Scanner (Sweeps strictly from topLineY [0.28] to bottomLineY [0.68])
    const laserY = midLineY + Math.sin(time * 1.2) * (height * 0.2);
    const isLaser = Math.abs(y - laserY) <= (isMobile ? 4.5 : 1.5);

    // Laser crosshair reticle line (vertical beam at scanner focal point)
    const focalX = width * 0.5 + Math.sin(time * 1.4) * width * 0.35;
    const isLaserCrosshair =
      Math.abs(x - focalX) <= (isMobile ? 4.5 : 1.5) && Math.abs(y - laserY) <= 30;

    if (isLaser || isLaserCrosshair) {
      return { isHUD: true, isAccent: true, colorType: "bright" };
    }
  }

  return { isHUD: false, isAccent: false, colorType: "emerald" };
};

export const MatrixBinaryCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const matrixProgressRef = useRef(0);
  const stageRef = useRef(0);
  const stageProgressRef = useRef(0);
  const totalProgressRef = useRef(0);
  const stage1EntryTimeRef = useRef<number | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const flyweightsRef = useRef<GlyphFlyweights | null>(null);

  const bgCellsRef = useRef<GridCell[]>([]);
  const algoCellsRef = useRef<GridCell[]>([]);
  const particlesRef = useRef<FluidParticle[]>([]);

  // 2D Fluid Simulation Grid
  const velColsRef = useRef(0);
  const velRowsRef = useRef(0);
  const velGridRef = useRef<VelocityCell[]>([]);
  const widthRef = useRef(0);
  const heightRef = useRef(0);

  const mouseRef = useRef({
    x: -999,
    y: -999,
    prevX: -999,
    prevY: -999,
    vx: 0,
    vy: 0,
    angularVel: 1.0,
    clockAngle: 0,
    clockVelocity: 0,
    clockTrailLength: 0,
    clockDir: 1,
    lastTime: 0,
    active: false,
  });

  useEffect(() => {
    const handleMatrixProgress = (e: Event) => {
      const p = (e as CustomEvent).detail;
      matrixProgressRef.current = Math.max(0, Math.min(1, p));
    };

    const handleStageChange = (e: Event) => {
      const { stage, stageProgress, totalProgress } = (e as CustomEvent).detail;
      stageRef.current = stage;
      stageProgressRef.current = stageProgress ?? 0;
      totalProgressRef.current = totalProgress ?? 0;
    };

    const handleScroll = () => {
      // On scroll, invalidate previous mouse position to prevent phantom velocity explosions
      mouseRef.current.prevX = -999;
      mouseRef.current.prevY = -999;
      mouseRef.current.vx = 0;
      mouseRef.current.vy = 0;
    };

    window.addEventListener("matrix-progress", handleMatrixProgress);
    window.addEventListener("matrix-stage-change", handleStageChange);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("matrix-progress", handleMatrixProgress);
      window.removeEventListener("matrix-stage-change", handleStageChange);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Mouse fluid interaction
  useEffect(() => {
    const injectFluidSplats = (
      x: number,
      y: number,
      vx: number,
      vy: number,
    ) => {
      const clampedVx = Math.max(-18, Math.min(18, vx));
      const clampedVy = Math.max(-18, Math.min(18, vy));
      const speed = Math.hypot(clampedVx, clampedVy);
      const cols = velColsRef.current;
      const rows = velRowsRef.current;
      const gridW = widthRef.current / (cols || 1);
      const gridH = heightRef.current / (rows || 1);
      const grid = velGridRef.current;

      if (grid.length > 0 && cols > 0 && rows > 0) {
        const centerC = Math.floor(x / gridW);
        const centerR = Math.floor(y / gridH);
        const radiusCells = 4;

        for (
          let r = Math.max(0, centerR - radiusCells);
          r <= Math.min(rows - 1, centerR + radiusCells);
          r++
        ) {
          for (
            let c = Math.max(0, centerC - radiusCells);
            c <= Math.min(cols - 1, centerC + radiusCells);
            c++
          ) {
            const cx = (c + 0.5) * gridW;
            const cy = (r + 0.5) * gridH;
            const dist = Math.hypot(cx - x, cy - y);
            const maxR = radiusCells * Math.max(gridW, gridH);
            if (dist < maxR) {
              const falloff = Math.pow(1 - dist / maxR, 2);
              const idx = r * cols + c;
              if (grid[idx]) {
                grid[idx].vx += clampedVx * 0.35 * falloff;
                grid[idx].vy += clampedVy * 0.35 * falloff;
                grid[idx].density = Math.min(
                  1.0,
                  grid[idx].density +
                    (0.35 + Math.min(0.35, speed * 0.03)) * falloff,
                );
              }
            }
          }
        }
      }

      // Spawn dynamic fluid 0/1 particles (heavily reduced)
      const particles = particlesRef.current;
      const maxParticles = 30;

      // Spawn at most 1 particle per motion step, and only 30% of the time
      if (Math.random() < 0.30 && particles.length < maxParticles) {
        const angle = Math.random() * Math.PI * 2;
        const offsetR = Math.random() * 14;
        const px = x + Math.cos(angle) * offsetR;
        const py = y + Math.sin(angle) * offsetR;

        const splatSpeed = 0.5 + Math.random() * 1.5;
        const pVx = clampedVx * 0.12 + Math.cos(angle) * splatSpeed;
        const pVy = clampedVy * 0.12 + Math.sin(angle) * splatSpeed;

        const randType = Math.random();
        const type =
          randType < 0.65 ? "emerald" : randType < 0.85 ? "cyan" : "bright";

        particles.push({
          x: px,
          y: py,
          vx: pVx,
          vy: pVy,
          char: Math.random() > 0.5 ? "1" : "0",
          life: 0,
          maxLife: Math.floor(15 + Math.random() * 15),
          size: Math.floor(10 + Math.random() * 5),
          flipTimer: 0,
          flipSpeed: Math.floor(Math.random() * 3) + 2,
          type,
        });
      }
    };

    const handlePointerMove = (e: MouseEvent) => {
      const isMobile =
        typeof window !== "undefined" &&
        (window.innerWidth < 768 ||
          window.matchMedia("(pointer: coarse)").matches);
      if (isMobile) return;

      const now = performance.now();
      const lastTime = mouseRef.current.lastTime || now;
      const dt = Math.max(16, Math.min(100, now - lastTime));
      mouseRef.current.lastTime = now;

      const currentX = e.clientX;
      const currentY = e.clientY;

      let vx = 0;
      let vy = 0;
      if (mouseRef.current.prevX !== -999) {
        const rawVx = (currentX - mouseRef.current.prevX) / (dt / 16.6);
        const rawVy = (currentY - mouseRef.current.prevY) / (dt / 16.6);
        // Strictly clamp calculated velocities so they never explode
        vx = Math.max(-18, Math.min(18, rawVx));
        vy = Math.max(-18, Math.min(18, rawVy));
      }

      mouseRef.current.x = currentX;
      mouseRef.current.y = currentY;
      mouseRef.current.vx = vx;
      mouseRef.current.vy = vy;
      mouseRef.current.prevX = currentX;
      mouseRef.current.prevY = currentY;
      mouseRef.current.active = true;

      if (Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05) {
        injectFluidSplats(currentX, currentY, vx, vy);
      }
    };

    window.addEventListener("mousemove", handlePointerMove);
    return () => window.removeEventListener("mousemove", handlePointerMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    widthRef.current = width;
    heightRef.current = height;

    const initGrid = () => {
      const isMobile = width < 768;
      const fontSize = isMobile ? 6 : 10;
      const cellW = isMobile ? 3 : 9;
      const cellH = isMobile ? 5 : 11;

      flyweightsRef.current = getGlyphFlyweights(fontSize);

      // Helper function to split multi-word stage titles cleanly on mobile viewports
      const getTitleLines = (title: string, isMobile: boolean): string[] => {
        if (!isMobile) return [title];
        if (title === "EMPLOYEE SCHEDULING") return ["EMPLOYEE", "SCHEDULING"];
        if (title === "FLIGHT & TRIP PLANNING")
          return ["FLIGHT & TRIP", "PLANNING"];
        if (title === "MARKET ANALYZER") return ["MARKET", "ANALYZER"];
        return [title];
      };

      // Build Mask Canvases for stage titles only
      const maskDatas: (Uint8ClampedArray | null)[] = STAGES_DATA.map(
        (item, idx) => {
          const maskCanvas = document.createElement("canvas");
          maskCanvas.width = width;
          maskCanvas.height = height;
          const maskCtx = maskCanvas.getContext("2d");
          if (!maskCtx) return null;

          maskCtx.fillStyle = "#ffffff";
          maskCtx.textBaseline = "middle";
          maskCtx.textAlign = "center";

          const fontStack = `'Inter', 'Outfit', 'Montserrat', 'Arial Black', system-ui, sans-serif`;

          const lines = getTitleLines(item.title, isMobile);

          let algoFontSize = isMobile
            ? lines.length > 1
              ? Math.floor(width * 0.19)
              : Math.floor(width * 0.22)
            : Math.floor(width * 0.085);

          maskCtx.font = `900 ${algoFontSize}px ${fontStack}`;

          if ("letterSpacing" in maskCtx) {
            (maskCtx as any).letterSpacing = isMobile ? "2.5px" : "0px";
          }

          const targetWidth = width * (isMobile ? 0.95 : 0.82);

          let maxMeasured = 0;
          lines.forEach((l) => {
            const w = maskCtx.measureText(l).width;
            if (w > maxMeasured) maxMeasured = w;
          });

          if (maxMeasured > 0) {
            const scaleFactor = targetWidth / maxMeasured;
            algoFontSize = Math.min(
              algoFontSize,
              Math.floor(algoFontSize * scaleFactor),
            );
            maskCtx.font = `900 ${algoFontSize}px ${fontStack}`;
            if ("letterSpacing" in maskCtx) {
              (maskCtx as any).letterSpacing = isMobile ? "2.5px" : "0px";
            }
          }

          let titleY = height / 2;
          if (idx === 2) {
            titleY = height * 0.15; // Flight & trip planning at top
          } else if (idx === 3) {
            titleY = height * 0.85; // Market Analyzer at bottom
          }

          if (lines.length === 1) {
            maskCtx.fillText(lines[0], width / 2, titleY);
          } else {
            const lineHeight = algoFontSize * 1.18;
            const startY = titleY - lineHeight / 2 + algoFontSize * 0.05;
            maskCtx.fillText(lines[0], width / 2, startY);
            maskCtx.fillText(lines[1], width / 2, startY + lineHeight);
          }

          if ("letterSpacing" in maskCtx) {
            (maskCtx as any).letterSpacing = "0px";
          }

          if (item.scrollText) {
            const scrollFontSize = isMobile ? Math.floor(width * 0.12) : 96;
            maskCtx.font = `900 ${scrollFontSize}px ${fontStack}`;
            if ("letterSpacing" in maskCtx) {
              (maskCtx as any).letterSpacing = isMobile ? "3px" : "14px";
            }
            const scrollY = height * (isMobile ? 0.72 : 0.84);
            maskCtx.fillText(item.scrollText, width / 2, scrollY);
            if ("letterSpacing" in maskCtx) {
              (maskCtx as any).letterSpacing = "0px";
            }
          }

          return maskCtx.getImageData(0, 0, width, height).data;
        },
      );

      const checkMask = (maskIdx: number, x: number, y: number): boolean => {
        const data = maskDatas[maskIdx];
        if (!data || x < 0 || x >= width || y < 0 || y >= height) return false;
        const idx = (Math.floor(y) * width + Math.floor(x)) * 4;
        return data[idx + 3] > (isMobile ? 75 : 110);
      };

      const cols = Math.ceil(width / cellW);
      const rows = Math.ceil(height / cellH);

      velColsRef.current = cols;
      velRowsRef.current = rows;
      const vGrid: VelocityCell[] = [];
      for (let i = 0; i < cols * rows; i++) {
        vGrid.push({ vx: 0, vy: 0, density: 0 });
      }
      velGridRef.current = vGrid;

      const bgCells: GridCell[] = [];
      const algoCells: GridCell[] = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = Math.floor(c * cellW + cellW / 2);
          const cy = Math.floor(r * cellH + cellH / 2);

          const isTargetMasks = STAGES_DATA.map((_, i) => checkMask(i, cx, cy));
          const isAnyAlgo = isTargetMasks.some(Boolean);

          if (isAnyAlgo) {
            const threshold = 0.05 + Math.random() * 0.75;
            algoCells.push({
              x: cx,
              y: cy,
              currentChar: Math.random() > 0.5 ? "1" : "0",
              threshold,
              morphThreshold: Math.random(),
              isTargetMasks,
              isAccent: Math.random() < 0.15,
              flipSpeed: Math.floor(Math.random() * 3) + 2,
              timer: Math.floor(Math.random() * 4),
              isBgNode: Math.random() < 0.55,
            });
          } else {
            if (Math.random() < 0.55) {
              const bgThreshold = 0.2 + Math.random() * 0.6;
              bgCells.push({
                x: cx,
                y: cy,
                currentChar: Math.random() > 0.5 ? "1" : "0",
                threshold: bgThreshold,
                morphThreshold: Math.random(),
                isTargetMasks: [false, false, false, false],
                isAccent: Math.random() < 0.15,
                flipSpeed: Math.floor(Math.random() * 3) + 2,
                timer: Math.floor(Math.random() * 4),
                isBgNode: true,
              });
            }
          }
        }
      }

      bgCellsRef.current = bgCells;
      algoCellsRef.current = algoCells;
    };

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      widthRef.current = width;
      heightRef.current = height;
      initGrid();
    };

    window.addEventListener("resize", handleResize);
    initGrid();

    let wasActive = false;
    const startTime = performance.now();

    // Main render loop
    const render = () => {
      const progress = matrixProgressRef.current;
      const currentStage = Math.max(0, Math.min(3, stageRef.current));
      const stageProgress = stageProgressRef.current;
      const currentTime = (performance.now() - startTime) / 1000;

      if (progress <= 0.01) {
        if (wasActive) {
          ctx.clearRect(0, 0, width, height);
          wasActive = false;
        }
        animFrameRef.current = requestAnimationFrame(render);
        return;
      }
      wasActive = true;

      ctx.clearRect(0, 0, width, height);

      const flyweights = flyweightsRef.current;
      if (!flyweights) {
        animFrameRef.current = requestAnimationFrame(render);
        return;
      }

      const halfSize = flyweights.size / 2;
      const bgCells = bgCellsRef.current;
      const algoCells = algoCellsRef.current;

      const cols = velColsRef.current;
      const rows = velRowsRef.current;
      const vGrid = velGridRef.current;
      const gridW = width / (cols || 1);
      const gridH = height / (rows || 1);

      const isMobile =
        width < 768 ||
        (typeof window !== "undefined" &&
          (window.innerWidth < 768 ||
            window.matchMedia("(pointer: coarse)").matches));
      const centerX = width / 2;
      const centerY = height / 2;
      const algoFontSize = isMobile
        ? Math.floor(width * 0.12)
        : Math.floor(width * 0.095);
      const halfTextW = (width * (isMobile ? 0.94 : 0.84)) / 2;
      const halfTextH = algoFontSize / 2;
      const maxTextDist = Math.max(height * 0.45, 260);

      // 1. Fluid Velocity Grid Step (Damping & Viscous Diffusion) - Desktop PC only
      if (!isMobile && vGrid.length === cols * rows && cols > 0 && rows > 0) {
        for (let i = 0; i < vGrid.length; i++) {
          vGrid[i].vx *= 0.94;
          vGrid[i].vy *= 0.94;
          vGrid[i].density *= 0.93;
        }
        for (let r = 1; r < rows - 1; r++) {
          for (let c = 1; c < cols - 1; c++) {
            const idx = r * cols + c;
            const cell = vGrid[idx];
            const left = vGrid[idx - 1];
            const right = vGrid[idx + 1];
            const up = vGrid[idx - cols];
            const down = vGrid[idx + cols];

            const avgVx = (left.vx + right.vx + up.vx + down.vx) * 0.25;
            const avgVy = (left.vy + right.vy + up.vy + down.vy) * 0.25;
            cell.vx += (avgVx - cell.vx) * 0.12;
            cell.vy += (avgVy - cell.vy) * 0.12;
          }
        }
      }

      // Emit ambient fluid aura if mouse is active but stationary (Desktop PC only)
      if (!isMobile && mouseRef.current.active && Math.random() < 0.03) {
        const mx = mouseRef.current.x;
        const my = mouseRef.current.y;
        if (mx > 0 && my > 0) {
          const particles = particlesRef.current;
          if (particles.length < 40) {
            const angle = Math.random() * Math.PI * 2;
            const offsetR = Math.random() * 20;
            particles.push({
              x: mx + Math.cos(angle) * offsetR,
              y: my + Math.sin(angle) * offsetR,
              vx: (Math.random() - 0.5) * 0.8,
              vy: (Math.random() - 0.5) * 0.8,
              char: Math.random() > 0.5 ? "1" : "0",
              life: 0,
              maxLife: Math.floor(30 + Math.random() * 30),
              size: Math.floor(10 + Math.random() * 6),
              flipTimer: 0,
              flipSpeed: Math.floor(Math.random() * 3) + 2,
              type: Math.random() < 0.7 ? "emerald" : "bright",
            });
          }
        }
      }

      // 2. Clock Angle Tween & Smooth Trail Length (Once per frame)
      const mCx = width / 2;
      const mCy = height / 2;
      let userMouseAngle = currentTime * 0.5;
      if (mouseRef.current.active && mouseRef.current.x !== -999) {
        userMouseAngle = Math.atan2(
          mouseRef.current.y - mCy,
          mouseRef.current.x - mCx,
        );
      }

      let desiredAngle = userMouseAngle;
      let isSpinningEntrance = false;

      if (currentStage === 0) {
        // While in Stage 0, reset entry timer and park clock hand at 12 o'clock (-PI / 2)
        stage1EntryTimeRef.current = null;
        mouseRef.current.clockAngle = -Math.PI / 2;
        mouseRef.current.clockVelocity = 0;
        mouseRef.current.clockTrailLength = 0;
        desiredAngle = -Math.PI / 2;
      } else if (currentStage === 1) {
        // When entering Stage 1, record start timestamp and play entrance animation
        if (stage1EntryTimeRef.current === null) {
          stage1EntryTimeRef.current = currentTime;
          mouseRef.current.clockAngle = -Math.PI / 2;
        }

        const spinDuration = 1.3; // Total duration in seconds
        const elapsed = currentTime - stage1EntryTimeRef.current;
        const spinP = Math.min(1.0, Math.max(0.0, elapsed / spinDuration));

        if (spinP < 1.0) {
          isSpinningEntrance = true;
          // Smooth deceleration easing
          const easedP = 1.0 - Math.pow(1.0 - spinP, 2.5);

          const startAngle = -Math.PI / 2;
          // Clockwise angular distance from 12 o'clock to the current mouse position
          let offsetToMouse =
            (((userMouseAngle - startAngle) % (Math.PI * 2)) + Math.PI * 2) %
            (Math.PI * 2);
          // If mouse is almost directly at 12 o'clock (very small offset), ensure it does a healthy 3rd sweep
          if (offsetToMouse < 0.15) offsetToMouse += Math.PI * 2;

          // 2 full 360-degree rotations, then sweep directly to the mouse on the 3rd rotation
          const totalTravelAngle = 2 * (Math.PI * 2) + offsetToMouse;
          desiredAngle = startAngle + easedP * totalTravelAngle;
        } else {
          desiredAngle = userMouseAngle;
        }
      } else {
        stage1EntryTimeRef.current = null;
        desiredAngle = userMouseAngle;
      }

      let diff = desiredAngle - mouseRef.current.clockAngle;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;

      const lerpSpeed = isSpinningEntrance ? 0.28 : 0.14;
      const newVel = diff * lerpSpeed;
      const newDir = newVel >= 0 ? 1 : -1;

      // Reset trail to 0 when direction flips
      if (mouseRef.current.clockDir !== newDir && Math.abs(newVel) > 0.001) {
        mouseRef.current.clockDir = newDir;
        mouseRef.current.clockTrailLength = 0;
      }

      mouseRef.current.clockVelocity = newVel;
      mouseRef.current.clockAngle += newVel;

      // Target trail length scales smoothly with rotational speed + energetic boost during entrance sweep
      const speed = Math.abs(newVel);
      const entranceBoost = isSpinningEntrance ? 0.35 : 0.0;
      const targetTrailLength = Math.min(
        1.6,
        speed * 18.0 + entranceBoost,
      );
      mouseRef.current.clockTrailLength +=
        (targetTrailLength - mouseRef.current.clockTrailLength) * 0.1;

      // Decay linear velocity slightly each frame so it doesn't get stuck if mouse stops
      mouseRef.current.vx *= 0.88;
      mouseRef.current.vy *= 0.88;

      const drawBgCell = (cell: GridCell) => {
        if (progress >= cell.threshold) {
          const cCol = Math.min(
            cols - 1,
            Math.max(0, Math.floor(cell.x / gridW)),
          );
          const cRow = Math.min(
            rows - 1,
            Math.max(0, Math.floor(cell.y / gridH)),
          );
          const gCell = vGrid[cRow * cols + cCol];
          const gVx = gCell ? gCell.vx : 0;
          const gVy = gCell ? gCell.vy : 0;
          const density = gCell ? gCell.density : 0;

          // Evaluate Top Animated HUD Mask (Staff Avatars, Radar Airplanes, Nodes, Ticker Waves)
          const hudState = getTopAnimatedHUDMask(
            currentStage,
            stageProgress,
            cell.x,
            cell.y,
            width,
            height,
            currentTime,
            mouseRef.current.clockAngle,
            mouseRef.current.clockVelocity,
            mouseRef.current.clockTrailLength,
          );

          const dx = Math.max(0, Math.abs(cell.x - centerX) - halfTextW * 0.95);
          const dy = Math.max(0, Math.abs(cell.y - centerY) - halfTextH * 1.2);
          const distToText = Math.hypot(dx, dy);
          const falloff = Math.max(0.20, 1.0 - distToText / maxTextDist);

          // Ambient matrix background presence: vibrant, luminous matrix digits across the algorithms view
          let baseAlpha =
            Math.min(0.48, Math.max(0, (progress - cell.threshold) * 2.5)) *
            falloff *
            0.70;

          // Compute stageFade for smooth component transparency synced with text
          const tp = totalProgressRef.current;
          const stages = SITE_CONFIG.algorithms.stages;
          const fadeDuration = SITE_CONFIG.algorithms.fadeDuration;
          const currentStageConfig = stages[currentStage] || stages[0];
          
          let stageFade = 1.0;
          if (currentStage === 0) {
            stageFade =
              tp < currentStageConfig.end - fadeDuration
                ? 1.0
                : Math.max(
                    0,
                    1.0 -
                      (tp - (currentStageConfig.end - fadeDuration)) /
                        fadeDuration,
                  );
          } else if (currentStage === stages.length - 1) {
            if (tp < currentStageConfig.start) stageFade = 0;
            else if (tp < currentStageConfig.start + fadeDuration)
              stageFade = (tp - currentStageConfig.start) / fadeDuration;
            else if (tp < 0.90) stageFade = 1.0;
            else stageFade = Math.max(0, 1.0 - (tp - 0.90) / 0.10);
          } else {
            if (tp < currentStageConfig.start) stageFade = 0;
            else if (tp < currentStageConfig.start + fadeDuration)
              stageFade = (tp - currentStageConfig.start) / fadeDuration;
            else if (tp < currentStageConfig.end - fadeDuration) stageFade = 1.0;
            else
              stageFade = Math.max(
                0,
                1.0 -
                  (tp - (currentStageConfig.end - fadeDuration)) /
                    fadeDuration,
              );
          }

          if (hudState.isHUD && stageFade > 0.02) {
            baseAlpha = Math.min(
              0.95,
              baseAlpha + (hudState.isAccent ? 0.75 : 0.45) * stageFade * progress,
            );
            cell.timer += 2;
          } else if (!isMobile && density > 0.01) {
            baseAlpha = Math.min(0.9, baseAlpha + density * 0.75 * progress);
            cell.timer += 2;
          } else {
            cell.timer++;
          }

          if (cell.timer >= cell.flipSpeed * (hudState.isHUD ? 1 : 2)) {
            cell.currentChar = Math.random() > 0.5 ? "1" : "0";
            cell.timer = 0;
          }

          const renderX = isMobile ? cell.x : cell.x + gVx * 1.8;
          const renderY = isMobile ? cell.y : cell.y + gVy * 1.8;

          if (baseAlpha > 0.01) {
            ctx.globalAlpha = baseAlpha;
            let sprite: HTMLCanvasElement;
            if (hudState.isHUD) {
              if (hudState.colorType === "bright") {
                sprite =
                  cell.currentChar === "0"
                    ? flyweights.fluidZeroBright
                    : flyweights.fluidOneBright;
              } else if (hudState.colorType === "cyan") {
                sprite =
                  cell.currentChar === "0"
                    ? flyweights.fluidZeroCyan
                    : flyweights.fluidOneCyan;
              } else {
                sprite =
                  cell.currentChar === "0"
                    ? flyweights.fluidZeroEmerald
                    : flyweights.fluidOneEmerald;
              }
            } else if (!isMobile && density > 0.15) {
              sprite =
                cell.currentChar === "0"
                  ? flyweights.fluidZeroEmerald
                  : flyweights.fluidOneEmerald;
            } else {
              sprite =
                cell.currentChar === "0" ? flyweights.bgZero : flyweights.bgOne;
            }
            ctx.drawImage(sprite, renderX - halfSize, renderY - halfSize);
          }
        }
      };

      // 2. Draw ambient background matrix cells
      for (let i = 0; i < bgCells.length; i++) {
        drawBgCell(bgCells[i]);
      }

      // 3. Render dynamic fluid 0/1 particles (Desktop PC only)
      if (!isMobile) {
        const particles = particlesRef.current;
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life++;
          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
            continue;
          }

          const pCol = Math.min(cols - 1, Math.max(0, Math.floor(p.x / gridW)));
          const pRow = Math.min(rows - 1, Math.max(0, Math.floor(p.y / gridH)));
          const cellIdx = pRow * cols + pCol;
          if (vGrid[cellIdx]) {
            p.vx = p.vx * 0.94 + vGrid[cellIdx].vx * 0.14;
            p.vy = p.vy * 0.94 + vGrid[cellIdx].vy * 0.14;
          } else {
            p.vx *= 0.94;
            p.vy *= 0.94;
          }

          p.x += p.vx;
          p.y += p.vy;

          p.flipTimer++;
          if (p.flipTimer >= p.flipSpeed) {
            p.char = Math.random() > 0.5 ? "1" : "0";
            p.flipTimer = 0;
          }

          const progressRatio = p.life / p.maxLife;
          const fadeIn = Math.min(1.0, p.life / 5);
          const fadeOut = Math.min(1.0, (1.0 - progressRatio) / 0.35);
          const pAlpha = fadeIn * fadeOut * progress;

          if (pAlpha > 0.01) {
            ctx.globalAlpha = pAlpha;
            let sprite: HTMLCanvasElement;
            if (p.type === "cyan") {
              sprite =
                p.char === "0"
                  ? flyweights.fluidZeroCyan
                  : flyweights.fluidOneCyan;
            } else if (p.type === "bright") {
              sprite =
                p.char === "0"
                  ? flyweights.fluidZeroBright
                  : flyweights.fluidOneBright;
            } else {
              sprite =
                p.char === "0"
                  ? flyweights.fluidZeroEmerald
                  : flyweights.fluidOneEmerald;
            }
            ctx.drawImage(sprite, p.x - halfSize, p.y - halfSize);
          }
        }
      }

      // 4. Active Stage Text Matrix Cells
      const tp = totalProgressRef.current;
      const stages = SITE_CONFIG.algorithms.stages;
      const fadeDuration = SITE_CONFIG.algorithms.fadeDuration;

      for (let i = 0; i < algoCells.length; i++) {
        const cell = algoCells[i];

        let maxIntensity = 0;
        for (let s = 0; s < stages.length; s++) {
          if (cell.isTargetMasks[s]) {
            const st = stages[s];
            let sIntensity = 0;
            if (s === 0) {
              if (tp < st.end - fadeDuration) sIntensity = 1.0;
              else if (tp < st.end)
                sIntensity =
                  1.0 - (tp - (st.end - fadeDuration)) / fadeDuration;
            } else if (s === stages.length - 1) {
              if (tp >= st.start && tp < st.start + fadeDuration)
                sIntensity = (tp - st.start) / fadeDuration;
              else if (tp >= st.start + fadeDuration && tp < 0.90)
                sIntensity = 1.0;
              else if (tp >= 0.90)
                sIntensity = Math.max(0, 1.0 - (tp - 0.90) / 0.10);
            } else {
              if (tp >= st.start && tp < st.start + fadeDuration)
                sIntensity = (tp - st.start) / fadeDuration;
              else if (
                tp >= st.start + fadeDuration &&
                tp < st.end - fadeDuration
              )
                sIntensity = 1.0;
              else if (tp >= st.end - fadeDuration && tp < st.end)
                sIntensity =
                  1.0 - (tp - (st.end - fadeDuration)) / fadeDuration;
            }
            if (sIntensity > maxIntensity) maxIntensity = sIntensity;
          }
        }

        const isActive = maxIntensity > cell.morphThreshold;

        if (isActive) {
          if (progress >= cell.threshold) {
            let pushX = 0;
            let pushY = 0;
            let isMouseClose = false;
            let density = 0;

            if (!isMobile) {
              const cCol = Math.min(
                cols - 1,
                Math.max(0, Math.floor(cell.x / gridW)),
              );
              const cRow = Math.min(
                rows - 1,
                Math.max(0, Math.floor(cell.y / gridH)),
              );
              const gCell = vGrid[cRow * cols + cCol];
              const gVx = gCell ? gCell.vx : 0;
              const gVy = gCell ? gCell.vy : 0;
              density = gCell ? gCell.density : 0;

              pushX = gVx * 2.2;
              pushY = gVy * 2.2;

              if (mouseRef.current.active && mouseRef.current.x > 0) {
                const mx = mouseRef.current.x;
                const my = mouseRef.current.y;
                const mdx = cell.x - mx;
                const mdy = cell.y - my;
                const mDist = Math.hypot(mdx, mdy);
                const repulseRadius = 140;
                if (mDist < repulseRadius && mDist > 0.1) {
                  isMouseClose = true;
                  const factor = Math.pow(1.0 - mDist / repulseRadius, 2);
                  pushX +=
                    (mdx / mDist) * factor * 18 +
                    mouseRef.current.vx * factor * 1.5;
                  pushY +=
                    (mdy / mDist) * factor * 18 +
                    mouseRef.current.vy * factor * 1.5;
                }
              }
            }

            if (!isMobile && (isMouseClose || density > 0.05)) {
              cell.timer += 2;
            } else {
              cell.timer++;
            }

            if (cell.timer >= cell.flipSpeed) {
              cell.currentChar = Math.random() > 0.5 ? "1" : "0";
              cell.timer = 0;
            }

            const entranceAlpha = Math.min(
              1.0,
              (progress - cell.threshold) / 0.05,
            );
            ctx.globalAlpha = entranceAlpha;

            const renderX = cell.x + pushX;
            const renderY = cell.y + pushY;

            let sprite: HTMLCanvasElement;
            if ((!isMobile && isMouseClose) || cell.isAccent) {
              sprite =
                cell.currentChar === "0"
                  ? flyweights.algoZeroAccent
                  : flyweights.algoOneAccent;
            } else {
              sprite =
                cell.currentChar === "0"
                  ? flyweights.algoZero
                  : flyweights.algoOne;
            }
            ctx.drawImage(sprite, renderX - halfSize, renderY - halfSize);
          }
        } else if (cell.isBgNode) {
          drawBgCell(cell);
        }
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        display: "block",
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 7,
        filter:
          "drop-shadow(0 0 8px #10b981) drop-shadow(0 0 22px rgba(16, 185, 129, 0.65))",
      }}
    />
  );
};
