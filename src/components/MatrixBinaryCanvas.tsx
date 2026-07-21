"use client";
import React, { useEffect, useRef } from "react";

// ─── FLYWEIGHT PATTERN IMPLEMENTATION ──────────────────────────────────────────
// Intrinsic Shared State: Pre-rendered offscreen sprite pool for glyphs '0' and '1'
interface GlyphFlyweights {
  bgZero: HTMLCanvasElement;
  bgOne: HTMLCanvasElement;
  algoZero: HTMLCanvasElement;
  algoOne: HTMLCanvasElement;
  size: number;
}

const createGlyphFlyweights = (fontSize: number): GlyphFlyweights => {
  const size = Math.ceil(fontSize * 1.8);

  const makeSprite = (char: string, color: string, glow: boolean): HTMLCanvasElement => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.font = `900 ${fontSize}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (glow) {
        ctx.shadowColor = "#10b981";
        ctx.shadowBlur = 6;
      }
      ctx.fillStyle = color;
      ctx.fillText(char, size / 2, size / 2);
    }
    return canvas;
  };

  return {
    bgZero: makeSprite("0", "rgba(16, 185, 129, 0.35)", false),
    bgOne: makeSprite("1", "rgba(16, 185, 129, 0.35)", false),
    algoZero: makeSprite("0", "#e2e8f0", true),
    algoOne: makeSprite("1", "#e2e8f0", true),
    size,
  };
};

// Extrinsic State: Individual Grid Cell Instance with Active Binary Scramble
interface GridCell {
  x: number;
  y: number;
  currentChar: "0" | "1";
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
      const fontSize = isMobile ? 9 : 11;
      const cellW = isMobile ? 10 : 12;
      const cellH = isMobile ? 12 : 14;

      // 1. Create Flyweight Shared Glyphs
      flyweightsRef.current = createGlyphFlyweights(fontSize);

      // 2. Build ALGORITHMS Mask Canvas with explicit letter-by-letter tracking gaps
      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = width;
      maskCanvas.height = height;
      const maskCtx = maskCanvas.getContext("2d");

      if (maskCtx) {
        const algoFontSize = isMobile ? Math.floor(width * 0.08) : Math.floor(width * 0.055);
        maskCtx.font = `900 ${algoFontSize}px 'Impact', 'Arial Black', 'Trebuchet MS', sans-serif`;
        maskCtx.textAlign = "center";
        maskCtx.textBaseline = "middle";
        maskCtx.fillStyle = "#ffffff";

        const letters = ["A", "L", "G", "O", "R", "I", "T", "H", "M", "S"];
        const letterWidths = letters.map((l) => maskCtx.measureText(l).width);
        const totalLettersWidth = letterWidths.reduce((a, b) => a + b, 0);
        const gap = algoFontSize * 0.32; // Crisp separation between individual letter blocks
        const totalWidth = totalLettersWidth + gap * (letters.length - 1);

        let currentX = (width - totalWidth) / 2;
        const centerY = height / 2;

        for (let i = 0; i < letters.length; i++) {
          const char = letters[i];
          const w = letterWidths[i];
          maskCtx.fillText(char, currentX + w / 2, centerY);
          currentX += w + gap;
        }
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
            flipSpeed: Math.floor(Math.random() * 4) + 2,
            timer: Math.floor(Math.random() * 4),
          };

          if (isAlgo) {
            algoCells.push(cell);
          } else {
            bgCells.push(cell);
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

    // Render loop powered by Flyweight GPU sprite blitting & 100% scroll-driven transition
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

      // Active hacking flip update for EVERY SINGLE NUMBER on the screen
      const bgCells = bgCellsRef.current;
      const algoCells = algoCellsRef.current;

      for (let i = 0; i < bgCells.length; i++) {
        const cell = bgCells[i];
        cell.timer++;
        if (cell.timer >= cell.flipSpeed) {
          cell.currentChar = Math.random() > 0.5 ? "1" : "0";
          cell.timer = 0;
        }
      }

      for (let i = 0; i < algoCells.length; i++) {
        const cell = algoCells[i];
        cell.timer++;
        if (cell.timer >= cell.flipSpeed) {
          cell.currentChar = Math.random() > 0.5 ? "1" : "0";
          cell.timer = 0;
        }
      }

      // 100% Scroll-driven transition:
      // As progress moves from 0.0 to 0.15: Canvas overall opacity fades in
      // As progress moves from 0.15 to 0.85 (on scroll scrub):
      // - Background binary grid vanishes (bgOpacity: 1.0 -> 0.0)
      // - ALGORITHMS letter block digits illuminate (algoOpacity: 0.15 -> 1.0)
      let bgOpacity = 1.0;
      let algoOpacity = 0.0;

      if (progress <= 0.15) {
        bgOpacity = 1.0;
        algoOpacity = 0.15;
      } else if (progress <= 0.85) {
        const standoutP = (progress - 0.15) / 0.70;
        const smoothT = standoutP * standoutP * (3 - 2 * standoutP);
        bgOpacity = 1.0 - smoothT;
        algoOpacity = 0.15 + 0.85 * smoothT;
      } else {
        bgOpacity = 0.0;
        algoOpacity = 1.0;
      }

      const fadeP = Math.min(1.0, progress / 0.15);
      const halfSize = flyweights.size / 2;

      // 1. Render Background Actively Alternating Matrix Grid (Fades out smoothly on scroll scrub)
      if (bgOpacity > 0.005) {
        ctx.globalAlpha = bgOpacity * fadeP;
        for (let i = 0; i < bgCells.length; i++) {
          const cell = bgCells[i];
          const sprite = cell.currentChar === "0" ? flyweights.bgZero : flyweights.bgOne;
          ctx.drawImage(sprite, cell.x - halfSize, cell.y - halfSize);
        }
      }

      // 2. Render ALGORITHMS Binary Block Typography (1:1 matching screenshot with letter gaps)
      if (algoOpacity > 0.005) {
        ctx.globalAlpha = algoOpacity * fadeP;
        for (let i = 0; i < algoCells.length; i++) {
          const cell = algoCells[i];
          const sprite = cell.currentChar === "0" ? flyweights.algoZero : flyweights.algoOne;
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
        zIndex: 4,
      }}
    />
  );
};
