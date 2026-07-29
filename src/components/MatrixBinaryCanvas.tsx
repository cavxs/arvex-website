"use client";
import React, { useEffect, useRef } from "react";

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

  const makeSprite = (char: string, color: string, glowColor?: string, blur = 0): HTMLCanvasElement => {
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
    bgZero: makeSprite("0", "rgba(52, 211, 153, 0.40)", undefined, 0),
    bgOne: makeSprite("1", "rgba(52, 211, 153, 0.40)", undefined, 0),
    algoZero: makeSprite("0", "#ffffff", "#10b981", 12),
    algoOne: makeSprite("1", "#ffffff", "#10b981", 12),
    algoZeroAccent: makeSprite("0", "#f0fdf4", "#34d399", 16),
    algoOneAccent: makeSprite("1", "#e0f2fe", "#38bdf8", 16),
    fluidZeroEmerald: makeSprite("0", "#34d399", "#10b981", 16),
    fluidOneEmerald: makeSprite("1", "#34d399", "#10b981", 16),
    fluidZeroCyan: makeSprite("0", "#38bdf8", "#0284c7", 16),
    fluidOneCyan: makeSprite("1", "#38bdf8", "#0284c7", 16),
    fluidZeroBright: makeSprite("0", "#ffffff", "#34d399", 20),
    fluidOneBright: makeSprite("1", "#ffffff", "#34d399", 20),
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
  { title: "ALGORITHMS", scrollText: "[ SCROLL TO EXPLORE ]" },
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
const isInsideUserIcon = (ax: number, ay: number, cx: number, cy: number): { hit: boolean; isHead: boolean; isCore: boolean } => {
  const iconSize = 85; // total screen size in pixels
  const relX = (cx - ax) / iconSize; // -0.5 to 0.5
  const relY = (cy - ay) / iconSize; // -0.5 to 0.5

  if (Math.abs(relX) > 0.5 || Math.abs(relY) > 0.5) {
    return { hit: false, isHead: false, isCore: false };
  }

  // 1. Distinct Round Head: center at (0, -0.22), radius = 0.18
  const headDist = Math.hypot(relX, relY - (-0.22));
  if (headDist <= 0.18) {
    return { hit: true, isHead: true, isCore: headDist <= 0.08 };
  }

  // 2. Clear Neck Gap: between relY = -0.04 and relY = 0.04 (creates clear visual separation)
  if (relY > -0.04 && relY < 0.04) {
    return { hit: false, isHead: false, isCore: false };
  }

  // 3. Smooth Curved Shoulders / Torso: from relY = 0.04 to relY = 0.44
  if (relY >= 0.04 && relY <= 0.44) {
    const progress = (relY - 0.04) / 0.40; // 0 to 1
    const shoulderW = 0.42 * Math.sin(progress * Math.PI * 0.85); // smooth curved silhouette
    if (Math.abs(relX) <= shoulderW) {
      return { hit: true, isHead: false, isCore: Math.abs(relX) <= shoulderW * 0.40 };
    }
  }

  return { hit: false, isHead: false, isCore: false };
};

// Helper: Top & Bottom Animated HUD Icons per Stage (Employee User Avatars, Nodes, Radar Airplanes, Quant Waves)
const getTopAnimatedHUDMask = (
  stage: number,
  stageProgress: number,
  x: number,
  y: number,
  width: number,
  height: number,
  time: number
): { isHUD: boolean; isAccent: boolean; colorType: "emerald" | "cyan" | "bright" } => {
  const topY = height * 0.18;

  if (stage === 1) {
    // ─── STAGE 1: EMPLOYEE SCHEDULING - Uniformly Spaced Moving Binary User Avatars ───
    const bottomY = height * 0.82;
    const speed = 120; // px/sec

    const targetSpacing = 350; // ideal px spacing between avatars
    const count = Math.max(3, Math.ceil(width / targetSpacing));
    const spacing = width / count; // exact uniform spacing
    const totalLoop = (count + 1) * spacing;

    // 1. TOP CONVOY OF LARGE USER AVATARS (Traveling LEFT)
    for (let i = 0; i <= count; i++) {
      const rawX = (totalLoop - ((time * speed + i * spacing) % totalLoop)) - spacing / 2;
      const res = isInsideUserIcon(rawX, topY, x, y);
      if (res.hit) {
        return {
          isHUD: true,
          isAccent: res.isCore,
          colorType: res.isCore ? "bright" : res.isHead ? "bright" : "cyan",
        };
      }
    }

    // Top baseline conveyor track
    if (Math.abs(y - topY) <= 3 && x >= 0 && x <= width) {
      const pulseX = width - ((time * speed * 1.5) % width);
      const isPulse = Math.abs(x - pulseX) < 55;
      return { isHUD: true, isAccent: isPulse, colorType: isPulse ? "bright" : "emerald" };
    }

    // 2. BOTTOM CONVOY OF LARGE USER AVATARS (Traveling RIGHT)
    for (let i = 0; i <= count; i++) {
      const rawX = ((time * speed + i * spacing) % totalLoop) - spacing / 2;
      const res = isInsideUserIcon(rawX, bottomY, x, y);
      if (res.hit) {
        return {
          isHUD: true,
          isAccent: res.isCore,
          colorType: res.isCore ? "bright" : "emerald",
        };
      }
    }

    // Bottom baseline conveyor track
    if (Math.abs(y - bottomY) <= 3 && x >= 0 && x <= width) {
      const pulseX = (time * speed * 1.5) % width;
      const isPulse = Math.abs(x - pulseX) < 55;
      return { isHUD: true, isAccent: isPulse, colorType: isPulse ? "bright" : "cyan" };
    }
  } else if (stage === 0) {
    // ─── STAGE 0: ALGORITHMS - Animated Bobbing Binary Down Arrow ───
    const arrowY = height * 0.86 + Math.sin(time * 3.5) * 6.0;
    const arrowX = width / 2;

    const dx = Math.abs(x - arrowX);
    const dy = y - arrowY;
    if (dx <= 30 && Math.abs(dy - dx * 0.65) <= 4) {
      return { isHUD: true, isAccent: true, colorType: "bright" };
    }
  } else if (stage === 2) {
    // ─── STAGE 2: FLIGHT & TRIP PLANNING - Top Animated Airplane Radar ───
    const numPlanes = 3;
    for (let i = 0; i < numPlanes; i++) {
      const planeT = (time * 0.2 + i * 0.33) % 1.0;
      const px = width * 0.10 + planeT * width * 0.80;
      const py = topY + Math.sin(planeT * Math.PI * 2 + i) * 12;

      const pDist = Math.hypot(x - px, y - py);
      if (pDist <= 14) {
        return { isHUD: true, isAccent: pDist <= 5, colorType: "bright" };
      }
    }
    if (Math.abs(y - topY) <= 2 && x >= width * 0.10 && x <= width * 0.90) {
      return { isHUD: true, isAccent: false, colorType: "emerald" };
    }
  } else if (stage === 3) {
    // ─── STAGE 3: MARKET ANALYZER - Top Animated Quant Ticker Wave ───
    const waveY = topY + Math.sin(x * 0.02 + time * 3.0) * 10.0;
    if (Math.abs(y - waveY) <= 3 && x >= width * 0.12 && x <= width * 0.88) {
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
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      const vh = window.innerHeight;
      if (scrollY >= docHeight - vh - 800) {
        matrixProgressRef.current = 0;
      }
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
    const injectFluidSplats = (x: number, y: number, vx: number, vy: number) => {
      const speed = Math.hypot(vx, vy);
      const cols = velColsRef.current;
      const rows = velRowsRef.current;
      const gridW = widthRef.current / (cols || 1);
      const gridH = heightRef.current / (rows || 1);
      const grid = velGridRef.current;

      if (grid.length > 0 && cols > 0 && rows > 0) {
        const centerC = Math.floor(x / gridW);
        const centerR = Math.floor(y / gridH);
        const radiusCells = 5;

        for (let r = Math.max(0, centerR - radiusCells); r <= Math.min(rows - 1, centerR + radiusCells); r++) {
          for (let c = Math.max(0, centerC - radiusCells); c <= Math.min(cols - 1, centerC + radiusCells); c++) {
            const cx = (c + 0.5) * gridW;
            const cy = (r + 0.5) * gridH;
            const dist = Math.hypot(cx - x, cy - y);
            const maxR = radiusCells * Math.max(gridW, gridH);
            if (dist < maxR) {
              const falloff = Math.pow(1 - dist / maxR, 2);
              const idx = r * cols + c;
              if (grid[idx]) {
                grid[idx].vx += vx * 0.45 * falloff;
                grid[idx].vy += vy * 0.45 * falloff;
                grid[idx].density = Math.min(1.0, grid[idx].density + (0.45 + Math.min(0.55, speed * 0.04)) * falloff);
              }
            }
          }
        }
      }

      // Spawn dynamic fluid 0/1 particles
      const particles = particlesRef.current;
      const maxParticles = 350;
      const spawnCount = Math.min(7, Math.max(2, Math.floor(speed * 0.35) + 2));

      for (let i = 0; i < spawnCount; i++) {
        if (particles.length >= maxParticles) {
          particles.shift();
        }
        const angle = Math.random() * Math.PI * 2;
        const offsetR = Math.random() * 26;
        const px = x + Math.cos(angle) * offsetR;
        const py = y + Math.sin(angle) * offsetR;

        const splatSpeed = 0.8 + Math.random() * 3.5;
        const pVx = vx * 0.3 + Math.cos(angle) * splatSpeed;
        const pVy = vy * 0.3 + Math.sin(angle) * splatSpeed;

        const randType = Math.random();
        const type = randType < 0.65 ? "emerald" : randType < 0.85 ? "cyan" : "bright";

        particles.push({
          x: px,
          y: py,
          vx: pVx,
          vy: pVy,
          char: Math.random() > 0.5 ? "1" : "0",
          life: 0,
          maxLife: Math.floor(35 + Math.random() * 45),
          size: Math.floor(11 + Math.random() * 8),
          flipTimer: 0,
          flipSpeed: Math.floor(Math.random() * 3) + 2,
          type,
        });
      }
    };

    const handlePointerMove = (e: MouseEvent) => {
      const now = performance.now();
      const dt = Math.max(1, now - (mouseRef.current.lastTime || now));
      mouseRef.current.lastTime = now;

      const currentX = e.clientX;
      const currentY = e.clientY;

      let vx = 0;
      let vy = 0;
      if (mouseRef.current.prevX !== -999) {
        vx = (currentX - mouseRef.current.prevX) / (dt / 16.6);
        vy = (currentY - mouseRef.current.prevY) / (dt / 16.6);
      }

      mouseRef.current.x = currentX;
      mouseRef.current.y = currentY;
      mouseRef.current.vx = vx;
      mouseRef.current.vy = vy;
      mouseRef.current.prevX = currentX;
      mouseRef.current.prevY = currentY;
      mouseRef.current.active = true;

      injectFluidSplats(currentX, currentY, vx, vy);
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
      const fontSize = isMobile ? 8 : 10;
      const cellW = isMobile ? 7 : 9;
      const cellH = isMobile ? 9 : 11;

      flyweightsRef.current = getGlyphFlyweights(fontSize);

      // Build Mask Canvases for stage titles only
      const maskDatas: (Uint8ClampedArray | null)[] = STAGES_DATA.map((item) => {
        const maskCanvas = document.createElement("canvas");
        maskCanvas.width = width;
        maskCanvas.height = height;
        const maskCtx = maskCanvas.getContext("2d");
        if (!maskCtx) return null;

        maskCtx.fillStyle = "#ffffff";
        maskCtx.textBaseline = "middle";
        maskCtx.textAlign = "center";

        const fontStack = `'Inter', 'Outfit', 'Montserrat', 'Arial Black', system-ui, sans-serif`;

        let algoFontSize = isMobile ? Math.floor(width * 0.11) : Math.floor(width * 0.085);
        maskCtx.font = `900 ${algoFontSize}px ${fontStack}`;

        const targetWidth = width * (isMobile ? 0.88 : 0.82);
        const measured = maskCtx.measureText(item.title).width;
        if (measured > 0) {
          const scaleFactor = targetWidth / measured;
          algoFontSize = Math.min(algoFontSize, Math.floor(algoFontSize * scaleFactor));
          maskCtx.font = `900 ${algoFontSize}px ${fontStack}`;
        }

        const titleY = height / 2;
        maskCtx.fillText(item.title, width / 2, titleY);

        if (item.scrollText) {
          const scrollFontSize = isMobile ? 18 : 26;
          maskCtx.font = `900 ${scrollFontSize}px 'Inter', 'Outfit', 'Montserrat', system-ui, sans-serif`;
          const scrollY = height * (isMobile ? 0.76 : 0.78);
          maskCtx.fillText(item.scrollText, width / 2, scrollY);
        }

        return maskCtx.getImageData(0, 0, width, height).data;
      });

      const checkMask = (maskIdx: number, x: number, y: number): boolean => {
        const data = maskDatas[maskIdx];
        if (!data || x < 0 || x >= width || y < 0 || y >= height) return false;
        const idx = (Math.floor(y) * width + Math.floor(x)) * 4;
        return data[idx + 3] > 110;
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
            });
          } else {
            if (Math.random() < 0.55) {
              const bgThreshold = 0.20 + Math.random() * 0.60;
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

      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      const vh = window.innerHeight;
      const isNearFooter = scrollY >= docHeight - vh - 800;

      if (progress <= 0.01 || isNearFooter) {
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

      const isMobile = width < 768;
      const centerX = width / 2;
      const centerY = height / 2;
      const algoFontSize = isMobile ? Math.floor(width * 0.12) : Math.floor(width * 0.095);
      const halfTextW = (width * (isMobile ? 0.88 : 0.84)) / 2;
      const halfTextH = algoFontSize / 2;
      const maxTextDist = Math.max(height * 0.45, 260);

      // 1. Fluid Velocity Grid Step (Damping & Viscous Diffusion)
      if (vGrid.length === cols * rows && cols > 0 && rows > 0) {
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

      // Emit ambient fluid aura if mouse is active but stationary
      if (mouseRef.current.active && Math.random() < 0.25) {
        const mx = mouseRef.current.x;
        const my = mouseRef.current.y;
        if (mx > 0 && my > 0) {
          const particles = particlesRef.current;
          if (particles.length < 350) {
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

      // 2. Draw ambient background matrix cells (Top Animated HUD + mouse fluid energy response)
      for (let i = 0; i < bgCells.length; i++) {
        const cell = bgCells[i];
        if (progress >= cell.threshold) {
          const cCol = Math.min(cols - 1, Math.max(0, Math.floor(cell.x / gridW)));
          const cRow = Math.min(rows - 1, Math.max(0, Math.floor(cell.y / gridH)));
          const gCell = vGrid[cRow * cols + cCol];

          const density = gCell ? gCell.density : 0;
          const gVx = gCell ? gCell.vx : 0;
          const gVy = gCell ? gCell.vy : 0;

          // Evaluate Top Animated HUD Mask (Staff Avatars, Radar Airplanes, Nodes, Ticker Waves)
          const hudState = getTopAnimatedHUDMask(
            currentStage,
            stageProgress,
            cell.x,
            cell.y,
            width,
            height,
            currentTime
          );

          const dx = Math.max(0, Math.abs(cell.x - centerX) - halfTextW * 0.95);
          const dy = Math.max(0, Math.abs(cell.y - centerY) - halfTextH * 1.2);
          const distToText = Math.hypot(dx, dy);
          const falloff = Math.max(0.18, 1.0 - distToText / maxTextDist);

          let baseAlpha = Math.min(0.48, (progress - cell.threshold) * 3.0) * falloff;

          if (hudState.isHUD) {
            baseAlpha = Math.min(0.95, baseAlpha + (hudState.isAccent ? 0.75 : 0.45));
            cell.timer += 2;
          } else if (density > 0.01) {
            baseAlpha = Math.min(0.90, baseAlpha + density * 0.60);
            cell.timer += 2;
          } else {
            cell.timer++;
          }

          if (cell.timer >= cell.flipSpeed * (hudState.isHUD ? 1 : 2)) {
            cell.currentChar = Math.random() > 0.5 ? "1" : "0";
            cell.timer = 0;
          }

          const renderX = cell.x + gVx * 1.8;
          const renderY = cell.y + gVy * 1.8;

          if (baseAlpha > 0.01) {
            ctx.globalAlpha = baseAlpha;
            let sprite: HTMLCanvasElement;
            if (hudState.isHUD) {
              if (hudState.colorType === "bright") {
                sprite = cell.currentChar === "0" ? flyweights.fluidZeroBright : flyweights.fluidOneBright;
              } else if (hudState.colorType === "cyan") {
                sprite = cell.currentChar === "0" ? flyweights.fluidZeroCyan : flyweights.fluidOneCyan;
              } else {
                sprite = cell.currentChar === "0" ? flyweights.fluidZeroEmerald : flyweights.fluidOneEmerald;
              }
            } else if (density > 0.15) {
              sprite = cell.currentChar === "0" ? flyweights.fluidZeroEmerald : flyweights.fluidOneEmerald;
            } else {
              sprite = cell.currentChar === "0" ? flyweights.bgZero : flyweights.bgOne;
            }
            ctx.drawImage(sprite, renderX - halfSize, renderY - halfSize);
          }
        }
      }

      // 3. Render dynamic fluid 0/1 particles (mouse fluid simulation)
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
            sprite = p.char === "0" ? flyweights.fluidZeroCyan : flyweights.fluidOneCyan;
          } else if (p.type === "bright") {
            sprite = p.char === "0" ? flyweights.fluidZeroBright : flyweights.fluidOneBright;
          } else {
            sprite = p.char === "0" ? flyweights.fluidZeroEmerald : flyweights.fluidOneEmerald;
          }
          ctx.drawImage(sprite, p.x - halfSize, p.y - halfSize);
        }
      }

      // 4. Active Stage Text Matrix Cells
      const tp = totalProgressRef.current;
      for (let i = 0; i < algoCells.length; i++) {
        const cell = algoCells[i];
        
        let maxIntensity = 0;
        for (let s = 0; s < 4; s++) {
          if (cell.isTargetMasks[s]) {
            let sIntensity = 0;
            if (s === 0) {
              if (tp < 0.11) sIntensity = 1.0;
              else if (tp < 0.22) sIntensity = 1.0 - (tp - 0.11) / 0.11;
            } else if (s === 1) {
              if (tp >= 0.22 && tp < 0.32) sIntensity = (tp - 0.22) / 0.10;
              else if (tp >= 0.32 && tp < 0.38) sIntensity = 1.0;
              else if (tp >= 0.38 && tp < 0.48) sIntensity = 1.0 - (tp - 0.38) / 0.10;
            } else if (s === 2) {
              if (tp >= 0.48 && tp < 0.58) sIntensity = (tp - 0.48) / 0.10;
              else if (tp >= 0.58 && tp < 0.64) sIntensity = 1.0;
              else if (tp >= 0.64 && tp < 0.74) sIntensity = 1.0 - (tp - 0.64) / 0.10;
            } else if (s === 3) {
              if (tp >= 0.74 && tp < 0.84) sIntensity = (tp - 0.74) / 0.10;
              else if (tp >= 0.84) sIntensity = 1.0;
            }
            if (sIntensity > maxIntensity) maxIntensity = sIntensity;
          }
        }

        const isActive = maxIntensity > cell.morphThreshold;

        if (isActive) {
          if (progress >= cell.threshold) {
            cell.timer++;
            if (cell.timer >= cell.flipSpeed) {
              cell.currentChar = Math.random() > 0.5 ? "1" : "0";
              cell.timer = 0;
            }

            const entranceAlpha = Math.min(1.0, (progress - cell.threshold) / 0.05);
            ctx.globalAlpha = entranceAlpha;

            let sprite: HTMLCanvasElement;
            if (cell.isAccent) {
              sprite = cell.currentChar === "0" ? flyweights.algoZeroAccent : flyweights.algoOneAccent;
            } else {
              sprite = cell.currentChar === "0" ? flyweights.algoZero : flyweights.algoOne;
            }
            ctx.drawImage(sprite, cell.x - halfSize, cell.y - halfSize);
          }
        } else {
          if (progress >= cell.threshold * 0.8) {
            cell.timer++;
            if (cell.timer >= cell.flipSpeed * 2) {
              cell.currentChar = Math.random() > 0.5 ? "1" : "0";
              cell.timer = 0;
            }
            ctx.globalAlpha = 0.12;
            const sprite = cell.currentChar === "0" ? flyweights.bgZero : flyweights.bgOne;
            ctx.drawImage(sprite, cell.x - halfSize, cell.y - halfSize);
          }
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
        filter: "drop-shadow(0 0 8px #10b981) drop-shadow(0 0 22px rgba(16, 185, 129, 0.65))",
      }}
    />
  );
};
