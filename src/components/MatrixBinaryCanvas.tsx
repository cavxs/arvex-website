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
  const size = Math.ceil(fontSize * 1.8);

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
      }
      ctx.fillStyle = color;
      ctx.fillText(char, size / 2, size / 2);
    }
    return canvas;
  };

  return {
    bgZero: makeSprite("0", "rgba(16, 185, 129, 0.2)", undefined, 0),
    bgOne: makeSprite("1", "rgba(16, 185, 129, 0.2)", undefined, 0),
    algoZero: makeSprite("0", "#ffffff", "rgba(16, 185, 129, 0.35)", 1.5),
    algoOne: makeSprite("1", "#ffffff", "rgba(16, 185, 129, 0.35)", 1.5),
    algoZeroAccent: makeSprite("0", "#e2e8f0", "rgba(52, 211, 153, 0.4)", 2),
    algoOneAccent: makeSprite("1", "#e2e8f0", "rgba(52, 211, 153, 0.4)", 2),
    size,
  };
};

// Global Flyweight Cache for Intrinsic Shared Glyph Sprites
const flyweightCache = new Map<number, GlyphFlyweights>();

const getGlyphFlyweights = (fontSize: number): GlyphFlyweights => {
  if (flyweightCache.has(fontSize)) {
    return flyweightCache.get(fontSize)!;
  }
  const flyweights = createGlyphFlyweights(fontSize);
  flyweightCache.set(fontSize, flyweights);
  return flyweights;
};

// Extrinsic State: Individual Grid Cell Instance with Active Binary Scramble
interface GridCell {
  x: number;
  y: number;
  currentChar: "0" | "1";
  isAccent: boolean;
  flipSpeed: number;
  timer: number;
}

export const MatrixBinaryCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const matrixProgressRef = useRef(0);
  const animFrameRef = useRef<number | null>(null);
  const flyweightsRef = useRef<GlyphFlyweights | null>(null);
  const bgCellsRef = useRef<GridCell[]>([]);
  const algoCellsRef = useRef<GridCell[]>([]);

  useEffect(() => {
    const handleMatrixProgress = (e: Event) => {
      const p = (e as CustomEvent).detail;
      matrixProgressRef.current = Math.max(0, Math.min(1, p));
    };

    window.addEventListener("matrix-progress", handleMatrixProgress);
    return () => window.removeEventListener("matrix-progress", handleMatrixProgress);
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

      // 1. Retrieve Flyweight Shared Glyphs from Singleton Cache
      flyweightsRef.current = getGlyphFlyweights(fontSize);

      // 2. Build ALGORITHMS Mask Canvas for crisp typography
      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = width;
      maskCanvas.height = height;
      const maskCtx = maskCanvas.getContext("2d");

      if (maskCtx) {
        maskCtx.fillStyle = "#ffffff";
        maskCtx.textBaseline = "middle";
        maskCtx.textAlign = "center";

        let algoFontSize = isMobile ? Math.floor(width * 0.12) : Math.floor(width * 0.095);
        const fontStack = `'Inter', 'Outfit', 'Montserrat', 'Arial Black', system-ui, sans-serif`;
        maskCtx.font = `900 ${algoFontSize}px ${fontStack}`;

        // Scale font to fill ~84% of container width smoothly
        const targetWidth = width * (isMobile ? 0.88 : 0.84);
        const measured = maskCtx.measureText("ALGORITHMS").width;
        if (measured > 0) {
          const scaleFactor = targetWidth / measured;
          algoFontSize = Math.floor(algoFontSize * scaleFactor);
          maskCtx.font = `900 ${algoFontSize}px ${fontStack}`;
        }

        maskCtx.fillText("ALGORITHMS", width / 2, height / 2);
      }

      const maskData = maskCtx ? maskCtx.getImageData(0, 0, width, height).data : null;

      const checkMask = (x: number, y: number): boolean => {
        if (!maskData || x < 0 || x >= width || y < 0 || y >= height) return false;
        const idx = (Math.floor(y) * width + Math.floor(x)) * 4;
        return maskData[idx + 3] > 110;
      };

      const cols = Math.ceil(width / cellW);
      const rows = Math.ceil(height / cellH);

      const bgCells: GridCell[] = [];
      const algoCells: GridCell[] = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = Math.floor(c * cellW + cellW / 2);
          const cy = Math.floor(r * cellH + cellH / 2);

          const isAlgo = checkMask(cx, cy);

          const cell: GridCell = {
            x: cx,
            y: cy,
            currentChar: Math.random() > 0.5 ? "1" : "0",
            isAccent: Math.random() < 0.15,
            flipSpeed: Math.floor(Math.random() * 4) + 2,
            timer: Math.floor(Math.random() * 4),
          };

          if (isAlgo) {
            algoCells.push(cell);
          } else {
            // Keep a subset of background cells for subtle matrix ambiance
            if (Math.random() < 0.35) {
              bgCells.push(cell);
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

    // Render loop powered by Flyweight GPU sprite blitting
    const render = () => {
      const progress = matrixProgressRef.current;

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

      // Active hacking flip update
      const bgCells = bgCellsRef.current;
      const algoCells = algoCellsRef.current;

      for (let i = 0; i < algoCells.length; i++) {
        const cell = algoCells[i];
        cell.timer++;
        if (cell.timer >= cell.flipSpeed) {
          cell.currentChar = Math.random() > 0.5 ? "1" : "0";
          cell.timer = 0;
        }
      }

      for (let i = 0; i < bgCells.length; i++) {
        const cell = bgCells[i];
        cell.timer++;
        if (cell.timer >= cell.flipSpeed * 2) {
          cell.currentChar = Math.random() > 0.5 ? "1" : "0";
          cell.timer = 0;
        }
      }

      const algoOpacity = Math.min(1.0, progress * 2.5);
      const halfSize = flyweights.size / 2;

      if (algoOpacity > 0.005) {
        // 1. Draw subtle background matrix ambiance
        ctx.globalAlpha = algoOpacity * 0.25;
        for (let i = 0; i < bgCells.length; i++) {
          const cell = bgCells[i];
          const sprite = cell.currentChar === "0" ? flyweights.bgZero : flyweights.bgOne;
          ctx.drawImage(sprite, cell.x - halfSize, cell.y - halfSize);
        }

        // 2. Draw prominent glowing ALGORITHMS text matrix
        ctx.globalAlpha = algoOpacity;
        for (let i = 0; i < algoCells.length; i++) {
          const cell = algoCells[i];
          let sprite: HTMLCanvasElement;
          if (cell.isAccent) {
            sprite = cell.currentChar === "0" ? flyweights.algoZeroAccent : flyweights.algoOneAccent;
          } else {
            sprite = cell.currentChar === "0" ? flyweights.algoZero : flyweights.algoOne;
          }
          ctx.drawImage(sprite, cell.x - halfSize, cell.y - halfSize);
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
      }}
    />
  );
};
