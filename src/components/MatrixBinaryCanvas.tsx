"use client";
import React, { useEffect, useRef } from "react";

// ─── FLYWEIGHT PATTERN IMPLEMENTATION ──────────────────────────────────────────
// Intrinsic Shared State: Pre-rendered offscreen sprite pool for glyphs '0' and '1'
interface GlyphFlyweights {
  bgZero: HTMLCanvasElement;
  bgOne: HTMLCanvasElement;
  algoZero: HTMLCanvasElement;
  algoOne: HTMLCanvasElement;
  algoZeroAccent: HTMLCanvasElement;
  algoOneAccent: HTMLCanvasElement;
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
    bgZero: makeSprite("0", "rgba(52, 211, 153, 0.45)", undefined, 0),
    bgOne: makeSprite("1", "rgba(52, 211, 153, 0.45)", undefined, 0),
    algoZero: makeSprite("0", "#ffffff", "#10b981", 12),
    algoOne: makeSprite("1", "#ffffff", "#10b981", 12),
    algoZeroAccent: makeSprite("0", "#f0fdf4", "#34d399", 16),
    algoOneAccent: makeSprite("1", "#e0f2fe", "#38bdf8", 16),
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
  { title: "ALGORITHMS", subtitle: "[ CONSTRAINT SATISFACTION & OPTIMIZATION ]" },
  { title: "EMPLOYEE SCHEDULING", subtitle: "[ ROSTER SHIFT & LABOUR OPTIMIZER ]" },
  { title: "FLIGHT & TRIP PLANNING", subtitle: "[ DYNAMIC ROUTE & LOGISTICS SOLVER ]" },
  { title: "MARKET ANALYZER", subtitle: "[ REAL-TIME PREDICTIVE QUANT ENGINE ]" },
];

// Extrinsic State: Individual Grid Cell Instance with Multi-Target Masking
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

export const MatrixBinaryCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const matrixProgressRef = useRef(0);
  const stageRef = useRef(0);
  const stageProgressRef = useRef(0);
  const animFrameRef = useRef<number | null>(null);
  const flyweightsRef = useRef<GlyphFlyweights | null>(null);
  const bgCellsRef = useRef<GridCell[]>([]);
  const algoCellsRef = useRef<GridCell[]>([]);

  useEffect(() => {
    const handleMatrixProgress = (e: Event) => {
      const p = (e as CustomEvent).detail;
      matrixProgressRef.current = Math.max(0, Math.min(1, p));
    };

    const handleStageChange = (e: Event) => {
      const { stage, stageProgress } = (e as CustomEvent).detail;
      stageRef.current = stage;
      stageProgressRef.current = stageProgress ?? 0;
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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const initGrid = () => {
      const isMobile = width < 768;
      const fontSize = isMobile ? 8 : 10;
      const cellW = isMobile ? 7 : 9;
      const cellH = isMobile ? 9 : 11;

      flyweightsRef.current = getGlyphFlyweights(fontSize);

      // Build 4 Dual-Layer Mask Canvases (Main Title + Subtitle Descriptor)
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

        // 1. Main Title
        let algoFontSize = isMobile ? Math.floor(width * 0.11) : Math.floor(width * 0.085);
        maskCtx.font = `900 ${algoFontSize}px ${fontStack}`;

        const targetWidth = width * (isMobile ? 0.88 : 0.82);
        const measured = maskCtx.measureText(item.title).width;
        if (measured > 0) {
          const scaleFactor = targetWidth / measured;
          algoFontSize = Math.min(algoFontSize, Math.floor(algoFontSize * scaleFactor));
          maskCtx.font = `900 ${algoFontSize}px ${fontStack}`;
        }

        const titleY = height / 2 - (isMobile ? 14 : 22);
        maskCtx.fillText(item.title, width / 2, titleY);

        // 2. Subtitle Descriptor in binary monospace
        const subFontSize = Math.max(isMobile ? 11 : 14, Math.floor(algoFontSize * 0.22));
        maskCtx.font = `800 ${subFontSize}px monospace, 'Courier New', monospace`;
        const subY = titleY + algoFontSize * 0.68 + (isMobile ? 14 : 22);
        maskCtx.fillText(item.subtitle, width / 2, subY);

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

      const bgCells: GridCell[] = [];
      const algoCells: GridCell[] = [];

      const centerX = width / 2;
      const centerY = height / 2;
      const maxDist = Math.max(width * 0.45, 360);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = Math.floor(c * cellW + cellW / 2);
          const cy = Math.floor(r * cellH + cellH / 2);

          const isTargetMasks = STAGES_DATA.map((_, i) => checkMask(i, cx, cy));
          const isAnyAlgo = isTargetMasks.some(Boolean);

          if (isAnyAlgo) {
            const threshold = 0.05 + Math.random() * 0.8;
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
              const dist = Math.hypot(cx - centerX, cy - centerY);
              const distFactor = Math.min(1.0, dist / maxDist);
              const bgThreshold = 0.35 + distFactor * 0.45;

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
      initGrid();
    };

    window.addEventListener("resize", handleResize);
    initGrid();

    let wasActive = false;

    // Render loop powered by Flyweight GPU sprite blitting & text stage morphing
    const render = () => {
      const progress = matrixProgressRef.current;
      const currentStage = Math.max(0, Math.min(3, stageRef.current));
      const stageProgress = stageProgressRef.current;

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

      const isMobile = width < 768;
      const centerX = width / 2;
      const centerY = height / 2;
      const algoFontSize = isMobile ? Math.floor(width * 0.12) : Math.floor(width * 0.095);
      const halfTextW = (width * (isMobile ? 0.88 : 0.84)) / 2;
      const halfTextH = algoFontSize / 2;
      const maxTextDist = Math.max(height * 0.45, 260);

      // 1. Draw background matrix cells
      for (let i = 0; i < bgCells.length; i++) {
        const cell = bgCells[i];
        if (progress >= cell.threshold) {
          cell.timer++;
          if (cell.timer >= cell.flipSpeed * 2) {
            cell.currentChar = Math.random() > 0.5 ? "1" : "0";
            cell.timer = 0;
          }

          const dx = Math.max(0, Math.abs(cell.x - centerX) - halfTextW * 0.95);
          const dy = Math.max(0, Math.abs(cell.y - centerY) - halfTextH * 1.2);
          const distToText = Math.hypot(dx, dy);

          const falloff = Math.max(0.15, 1.0 - distToText / maxTextDist);

          const bgAlpha = Math.min(0.55, (progress - cell.threshold) * 3.0) * falloff;
          if (bgAlpha > 0.01) {
            ctx.globalAlpha = bgAlpha;
            const sprite = cell.currentChar === "0" ? flyweights.bgZero : flyweights.bgOne;
            ctx.drawImage(sprite, cell.x - halfSize, cell.y - halfSize);
          }
        }
      }

      // 2. Active Stage Text Matrix Cells with Smooth Digital Scramble Morphing
      for (let i = 0; i < algoCells.length; i++) {
        const cell = algoCells[i];
        const isActive = cell.isTargetMasks[currentStage];

        if (isActive) {
          if (progress >= cell.threshold) {
            cell.timer++;
            if (cell.timer >= cell.flipSpeed) {
              cell.currentChar = Math.random() > 0.5 ? "1" : "0";
              cell.timer = 0;
            }

            const entranceAlpha = Math.min(1.0, (progress - cell.threshold) / 0.05);
            const morphAlpha = Math.min(1.0, (stageProgress + 0.1) / (0.15 + cell.morphThreshold * 0.25));
            ctx.globalAlpha = entranceAlpha * morphAlpha;

            let sprite: HTMLCanvasElement;
            if (cell.isAccent) {
              sprite = cell.currentChar === "0" ? flyweights.algoZeroAccent : flyweights.algoOneAccent;
            } else {
              sprite = cell.currentChar === "0" ? flyweights.algoZero : flyweights.algoOne;
            }
            ctx.drawImage(sprite, cell.x - halfSize, cell.y - halfSize);
          }
        } else {
          const wasActiveInOther = cell.isTargetMasks.some((m, idx) => idx !== currentStage && m);
          if (wasActiveInOther && progress >= cell.threshold * 0.8) {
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
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 7,
        filter: "drop-shadow(0 0 8px #10b981) drop-shadow(0 0 22px rgba(16, 185, 129, 0.65))",
      }}
    />
  );
};
