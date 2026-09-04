import { Point3D, ParticleShapeConfig } from "./types";
import {
  PRECOMPUTED_IBRAHIM_FACE,
  PRECOMPUTED_ABDULLAH_FACE,
  resamplePrecomputedPoints,
} from "./precomputedShapes";

// Module-level in-memory caches to guarantee 0ms overhead on re-renders and React StrictMode mounts
const textPointsCache = new Map<string, Point3D[]>();
const svgPointsCache = new Map<string, Point3D[]>();
const svgRasterCache = new Map<string, Point3D[]>();
const filledSvgCache = new Map<string, Point3D[]>();
const alignedShapesCache = new Map<string, Record<string, Point3D[]>>();

/**
 * Pure mathematical SVG path evaluator & sampler (thousands of times faster than browser DOM getPointAtLength).
 */
export interface Point2D {
  x: number;
  y: number;
}

export interface CurveSegment {
  length: number;
  getPoint: (t: number) => Point2D;
}

function cubicBezier(p0: Point2D, p1: Point2D, p2: Point2D, p3: Point2D, t: number): Point2D {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: mt3 * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t3 * p3.x,
    y: mt3 * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t3 * p3.y,
  };
}

function cubicBezierLength(p0: Point2D, p1: Point2D, p2: Point2D, p3: Point2D, steps = 16): number {
  let len = 0;
  let prev = p0;
  for (let i = 1; i <= steps; i++) {
    const pt = cubicBezier(p0, p1, p2, p3, i / steps);
    len += Math.hypot(pt.x - prev.x, pt.y - prev.y);
    prev = pt;
  }
  return len;
}

function linePoint(p0: Point2D, p1: Point2D, t: number): Point2D {
  return {
    x: p0.x + (p1.x - p0.x) * t,
    y: p0.y + (p1.y - p0.y) * t,
  };
}

export class PureSVGPath {
  public segments: CurveSegment[] = [];
  public totalLength = 0;

  constructor(d: string) {
    this.parse(d);
  }

  private parse(d: string) {
    let currentX = 0;
    let currentY = 0;
    let startX = 0;
    let startY = 0;
    let lastControlX = 0;
    let lastControlY = 0;
    let lastCommand = "";

    const cmdRegex = /([a-df-z])([^a-df-z]*)/gi;
    let match;

    while ((match = cmdRegex.exec(d)) !== null) {
      const type = match[1];
      const isRel = type >= "a" && type <= "z";
      const cmd = type.toUpperCase();
      const rawArgs = match[2]
        .replace(/([0-9])-/g, "$1 -")
        .trim();
      const numMatches = rawArgs.match(/-?[0-9]*\.?[0-9]+(?:e[-+]?[0-9]+)?/gi) || [];
      const args = numMatches.map(Number);

      let argIdx = 0;
      const getArg = () => (argIdx < args.length ? args[argIdx++] : 0);

      while (argIdx < args.length || (cmd === "Z" && argIdx === 0)) {
        if (cmd === "M") {
          let x = getArg();
          let y = getArg();
          if (isRel) {
            x += currentX;
            y += currentY;
          }
          currentX = x;
          currentY = y;
          startX = x;
          startY = y;
          lastControlX = x;
          lastControlY = y;
          while (argIdx < args.length) {
            let lx = getArg();
            let ly = getArg();
            if (isRel) {
              lx += currentX;
              ly += currentY;
            }
            const p0 = { x: currentX, y: currentY };
            const p1 = { x: lx, y: ly };
            const length = Math.hypot(p1.x - p0.x, p1.y - p0.y);
            if (length > 0) {
              this.segments.push({
                length,
                getPoint: (t) => linePoint(p0, p1, t),
              });
              this.totalLength += length;
            }
            currentX = lx;
            currentY = ly;
            lastControlX = lx;
            lastControlY = ly;
          }
        } else if (cmd === "L") {
          let x = getArg();
          let y = getArg();
          if (isRel) {
            x += currentX;
            y += currentY;
          }
          const p0 = { x: currentX, y: currentY };
          const p1 = { x, y };
          const length = Math.hypot(p1.x - p0.x, p1.y - p0.y);
          if (length > 0) {
            this.segments.push({
              length,
              getPoint: (t) => linePoint(p0, p1, t),
            });
            this.totalLength += length;
          }
          currentX = x;
          currentY = y;
          lastControlX = x;
          lastControlY = y;
        } else if (cmd === "H") {
          let x = getArg();
          if (isRel) x += currentX;
          const p0 = { x: currentX, y: currentY };
          const p1 = { x, y: currentY };
          const length = Math.abs(x - currentX);
          if (length > 0) {
            this.segments.push({
              length,
              getPoint: (t) => linePoint(p0, p1, t),
            });
            this.totalLength += length;
          }
          currentX = x;
          lastControlX = x;
          lastControlY = currentY;
        } else if (cmd === "V") {
          let y = getArg();
          if (isRel) y += currentY;
          const p0 = { x: currentX, y: currentY };
          const p1 = { x: currentX, y };
          const length = Math.abs(y - currentY);
          if (length > 0) {
            this.segments.push({
              length,
              getPoint: (t) => linePoint(p0, p1, t),
            });
            this.totalLength += length;
          }
          currentY = y;
          lastControlX = currentX;
          lastControlY = y;
        } else if (cmd === "C") {
          let x1 = getArg();
          let y1 = getArg();
          let x2 = getArg();
          let y2 = getArg();
          let x = getArg();
          let y = getArg();
          if (isRel) {
            x1 += currentX;
            y1 += currentY;
            x2 += currentX;
            y2 += currentY;
            x += currentX;
            y += currentY;
          }
          const p0 = { x: currentX, y: currentY };
          const p1 = { x: x1, y: y1 };
          const p2 = { x: x2, y: y2 };
          const p3 = { x, y };
          const length = cubicBezierLength(p0, p1, p2, p3);
          if (length > 0) {
            this.segments.push({
              length,
              getPoint: (t) => cubicBezier(p0, p1, p2, p3, t),
            });
            this.totalLength += length;
          }
          currentX = x;
          currentY = y;
          lastControlX = x2;
          lastControlY = y2;
        } else if (cmd === "S") {
          let x2 = getArg();
          let y2 = getArg();
          let x = getArg();
          let y = getArg();
          if (isRel) {
            x2 += currentX;
            y2 += currentY;
            x += currentX;
            y += currentY;
          }
          let x1 = currentX;
          let y1 = currentY;
          if (["C", "S"].includes(lastCommand)) {
            x1 = 2 * currentX - lastControlX;
            y1 = 2 * currentY - lastControlY;
          }
          const p0 = { x: currentX, y: currentY };
          const p1 = { x: x1, y: y1 };
          const p2 = { x: x2, y: y2 };
          const p3 = { x, y };
          const length = cubicBezierLength(p0, p1, p2, p3);
          if (length > 0) {
            this.segments.push({
              length,
              getPoint: (t) => cubicBezier(p0, p1, p2, p3, t),
            });
            this.totalLength += length;
          }
          currentX = x;
          currentY = y;
          lastControlX = x2;
          lastControlY = y2;
        } else if (cmd === "Z") {
          const p0 = { x: currentX, y: currentY };
          const p1 = { x: startX, y: startY };
          const length = Math.hypot(p1.x - p0.x, p1.y - p0.y);
          if (length > 0) {
            this.segments.push({
              length,
              getPoint: (t) => linePoint(p0, p1, t),
            });
            this.totalLength += length;
          }
          currentX = startX;
          currentY = startY;
          lastControlX = startX;
          lastControlY = startY;
          break;
        } else {
          break;
        }
      }
      lastCommand = cmd;
    }
  }

  public getPointAtLength(distance: number): Point2D {
    if (this.segments.length === 0) return { x: 0, y: 0 };
    if (distance <= 0) return this.segments[0].getPoint(0);
    if (distance >= this.totalLength) return this.segments[this.segments.length - 1].getPoint(1);

    let accumulated = 0;
    for (const seg of this.segments) {
      if (accumulated + seg.length >= distance) {
        const segDist = distance - accumulated;
        const t = seg.length > 0 ? segDist / seg.length : 0;
        return seg.getPoint(Math.max(0, Math.min(1, t)));
      }
      accumulated += seg.length;
    }

    return this.segments[this.segments.length - 1].getPoint(1);
  }
}

/**
 * Samples a text string and generates points by testing pixels on a 2D canvas with fast caching.
 */
export function generateTextPoints(
  text: string,
  font = "'Inter Custom', sans-serif",
  fontSize = "120px",
  spacing = 1.5,
  scale = 0.015,
  canvasWidth = 600,
  canvasHeight = 200
): Point3D[] {
  if (typeof window === "undefined") return [];

  const cacheKey = `${text}_${font}_${fontSize}_${spacing}_${scale}_${canvasWidth}_${canvasHeight}`;
  const cached = textPointsCache.get(cacheKey);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];

  ctx.fillStyle = "#000000";
  ctx.font = `900 ${fontSize} ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const isBrand =
    text.toUpperCase() === "ARVEX" || text.toUpperCase() === "ARV3X";

  if (isBrand) {
    // Custom render for ARV[flipped E]X to produce iconic mirrored E particle dots
    if ("letterSpacing" in ctx) {
      (ctx as any).letterSpacing = "0px";
    }
    const letterSpacing = 6;
    const chars = ["A", "R", "V", "E", "X"];
    const widths = chars.map((c) => ctx.measureText(c).width);
    const totalWidth =
      widths.reduce((acc, w) => acc + w, 0) + (chars.length - 1) * letterSpacing;
    let currX = (canvas.width - totalWidth) / 2;
    const centerY = canvas.height / 2;

    chars.forEach((c, idx) => {
      const w = widths[idx];
      const centerX = currX + w / 2;

      if (c === "E") {
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.scale(-1, 1);
        ctx.fillText("E", 0, 0);
        ctx.restore();
      } else {
        ctx.fillText(c, centerX, centerY);
      }

      currX += w + letterSpacing;
    });
  } else {
    if ("letterSpacing" in ctx) {
      (ctx as any).letterSpacing = "6px";
    }
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  }

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;
  const pts: Point3D[] = [];

  const step = Math.max(0.5, spacing);
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      const px = Math.round(x);
      const py = Math.round(y);
      if (px >= canvas.width || py >= canvas.height) continue;
      const idx = (py * canvas.width + px) * 4;
      const alpha = data[idx + 3];
      if (alpha > 80) {
        pts.push({
          x: (x - canvas.width / 2) * scale,
          y: -(y - canvas.height / 2) * scale,
          z: 0,
        });
      }
    }
  }

  textPointsCache.set(cacheKey, pts);
  return pts;
}

/**
 * Distributes points along the outline perimeters of multiple horizontal cards.
 */
export function generateFramePoints(
  count: number,
  cardWidth: number,
  cardHeight: number,
  spacingX: number,
  numCards: number,
  centerY: number
): Point3D[] {
  const startX = 0;
  const pts: Point3D[] = [];
  const pointsPerCard = Math.floor(count / numCards);

  for (let c = 0; c < numCards; c++) {
    const centerX = startX + c * spacingX;
    const perimeter = 2 * (cardWidth + cardHeight);

    for (let i = 0; i < pointsPerCard; i++) {
      const dist = (i / pointsPerCard) * perimeter;
      let x = 0;
      let y = 0;

      if (dist < cardWidth) {
        x = -cardWidth / 2 + dist;
        y = cardHeight / 2;
      } else if (dist < cardWidth + cardHeight) {
        x = cardWidth / 2;
        y = cardHeight / 2 - (dist - cardWidth);
      } else if (dist < 2 * cardWidth + cardHeight) {
        x = cardWidth / 2 - (dist - cardWidth - cardHeight);
        y = -cardHeight / 2;
      } else {
        x = -cardWidth / 2;
        y = -cardHeight / 2 + (dist - 2 * cardWidth - cardHeight);
      }
      pts.push({ x: centerX + x, y: centerY + y, z: 0 });
    }
  }

  while (pts.length < count) {
    const basePoint = pts[pts.length - 1] || { x: 0, y: centerY, z: 0 };
    pts.push({ ...basePoint });
  }

  return pts;
}

/**
 * Generates randomly distributed points in a 3D box.
 */
export function generateBoxPoints(
  count: number,
  sizeX: number,
  sizeY: number,
  sizeZ: number,
  centerX = 0,
  centerY = 0,
  centerZ = 0
): Point3D[] {
  const pts: Point3D[] = [];
  for (let i = 0; i < count; i++) {
    pts.push({
      x: centerX + (Math.random() - 0.5) * sizeX,
      y: centerY + (Math.random() - 0.5) * sizeY,
      z: centerZ + (Math.random() - 0.5) * sizeZ,
    });
  }
  return pts;
}

/**
 * Generates points evenly distributed on a sphere using a golden spiral distribution.
 */
export function generateSpherePoints(
  count: number,
  radius: number,
  centerX = 0,
  centerY = 0,
  centerZ = 0
): Point3D[] {
  const pts: Point3D[] = [];
  for (let i = 0; i < count; i++) {
    const theta = Math.acos(1 - 2 * (i / count));
    const phi = Math.PI * (1 + Math.sqrt(5)) * i;
    pts.push({
      x: centerX + radius * Math.sin(theta) * Math.cos(phi),
      y: centerY + radius * Math.sin(theta) * Math.sin(phi),
      z: centerZ + radius * Math.cos(theta),
    });
  }
  return pts;
}

/**
 * Helper to extract and convert basic SVG geometry elements into standard SVG path 'd' strings.
 */
export function convertSvgToPaths(svgString: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgString, "image/svg+xml");
    const paths: string[] = [];

    // 1. Path elements
    const pathElements = doc.querySelectorAll("path");
    pathElements.forEach((path) => {
      const d = path.getAttribute("d");
      if (d) paths.push(d);
    });

    // 2. Polygon and Polyline elements
    const polygonElements = doc.querySelectorAll("polygon, polyline");
    polygonElements.forEach((poly) => {
      const pointsAttr = poly.getAttribute("points");
      if (pointsAttr) {
        const coords = pointsAttr.trim().split(/[\s,]+/);
        if (coords.length >= 2) {
          let d = `M ${coords[0]} ${coords[1]}`;
          for (let i = 2; i < coords.length; i += 2) {
            if (coords[i] && coords[i + 1]) {
              d += ` L ${coords[i]} ${coords[i + 1]}`;
            }
          }
          if (poly.tagName.toLowerCase() === "polygon") {
            d += " Z";
          }
          paths.push(d);
        }
      }
    });

    // 3. Ellipse elements
    const ellipseElements = doc.querySelectorAll("ellipse");
    ellipseElements.forEach((el) => {
      const cx = parseFloat(el.getAttribute("cx") || "0");
      const cy = parseFloat(el.getAttribute("cy") || "0");
      const rx = parseFloat(el.getAttribute("rx") || "0");
      const ry = parseFloat(el.getAttribute("ry") || "0");
      if (rx > 0 && ry > 0) {
        const d = `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`;
        paths.push(d);
      }
    });

    // 4. Circle elements
    const circleElements = doc.querySelectorAll("circle");
    circleElements.forEach((circ) => {
      const cx = parseFloat(circ.getAttribute("cx") || "0");
      const cy = parseFloat(circ.getAttribute("cy") || "0");
      const r = parseFloat(circ.getAttribute("r") || "0");
      if (r > 0) {
        const d = `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy} Z`;
        paths.push(d);
      }
    });

    // 5. Rect elements
    const rectElements = doc.querySelectorAll("rect");
    rectElements.forEach((rect) => {
      const x = parseFloat(rect.getAttribute("x") || "0");
      const y = parseFloat(rect.getAttribute("y") || "0");
      const w = parseFloat(rect.getAttribute("width") || "0");
      const h = parseFloat(rect.getAttribute("height") || "0");
      const rx = parseFloat(rect.getAttribute("rx") || "0");
      const ry = parseFloat(rect.getAttribute("ry") || "0");
      if (w > 0 && h > 0) {
        if (rx > 0 || ry > 0) {
          const rX = rx || ry;
          const rY = ry || rx;
          const d = `M ${x + rX} ${y} ` +
                    `H ${x + w - rX} ` +
                    `A ${rX} ${rY} 0 0 1 ${x + w} ${y + rY} ` +
                    `V ${y + h - rY} ` +
                    `A ${rX} ${rY} 0 0 1 ${x + w - rX} ${y + h} ` +
                    `H ${x + rX} ` +
                    `A ${rX} ${rY} 0 0 1 ${x} ${y + h - rY} ` +
                    `V ${y + rY} ` +
                    `A ${rX} ${rY} 0 0 1 ${x + rX} ${y} Z`;
          paths.push(d);
        } else {
          const d = `M ${x} ${y} H ${x + w} V ${y + h} H ${x} Z`;
          paths.push(d);
        }
      }
    });

    return paths;
  } catch (e) {
    console.error("Error converting SVG string to paths:", e);
    return [];
  }
}

/**
 * Synchronously draws a multi-element SVG onto a canvas using Path2D and samples points,
 * supporting both filled shapes and outlines with memory caching.
 */
export function generateSVGRasterPoints(
  svgString: string,
  spacing = 2.5,
  scale = 1.0,
  offsetX = 0,
  offsetY = 0
): Point3D[] {
  if (typeof window === "undefined") return [];

  const cacheKey = `${svgString.length}_${svgString.slice(0, 30)}_${spacing}_${scale}_${offsetX}_${offsetY}`;
  const cached = svgRasterCache.get(cacheKey);
  if (cached) return cached;

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgString, "image/svg+xml");
    const svgElement = doc.querySelector("svg");
    if (!svgElement) return [];

    const viewBoxAttr = svgElement.getAttribute("viewBox");
    let viewBoxWidth = 455.12;
    let viewBoxHeight = 545.89;
    if (viewBoxAttr) {
      const parts = viewBoxAttr.trim().split(/[\s,]+/);
      if (parts.length === 4) {
        viewBoxWidth = parseFloat(parts[2]);
        viewBoxHeight = parseFloat(parts[3]);
      }
    }

    const aspect = viewBoxWidth / viewBoxHeight;
    const canvasWidth = 600;
    const canvasHeight = Math.round(canvasWidth / aspect);

    const canvas = document.createElement("canvas");
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return [];

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    ctx.save();
    ctx.scale(canvasWidth / viewBoxWidth, canvasHeight / viewBoxHeight);

    const getElementStyles = (className: string) => {
      const styles = { fill: true, stroke: true, strokeWidth: 4 };
      if (className.includes("cls-2") || className.includes("cls-4") || className.includes("cls-5")) {
        styles.fill = false;
      }
      if (className.includes("cls-7")) {
        styles.stroke = false;
      }
      if (className.includes("cls-1") || className.includes("cls-4")) {
        styles.strokeWidth = 2.5;
      }
      return styles;
    };

    const elements = doc.querySelectorAll("path, polygon, polyline, ellipse, circle, rect");
    elements.forEach((el) => {
      const tagName = el.tagName.toLowerCase();
      let path2d: Path2D | null = null;
      const className = el.getAttribute("class") || "";
      const styles = getElementStyles(className);

      if (tagName === "path") {
        const d = el.getAttribute("d");
        if (d) path2d = new Path2D(d);
      } else if (tagName === "polygon" || tagName === "polyline") {
        const pointsAttr = el.getAttribute("points");
        if (pointsAttr) {
          const coords = pointsAttr.trim().split(/[\s,]+/);
          if (coords.length >= 2) {
            let d = `M ${coords[0]} ${coords[1]}`;
            for (let i = 2; i < coords.length; i += 2) {
              if (coords[i] && coords[i + 1]) {
                d += ` L ${coords[i]} ${coords[i + 1]}`;
              }
            }
            if (tagName === "polygon") d += " Z";
            path2d = new Path2D(d);
          }
        }
      } else if (tagName === "ellipse") {
        const cx = parseFloat(el.getAttribute("cx") || "0");
        const cy = parseFloat(el.getAttribute("cy") || "0");
        const rx = parseFloat(el.getAttribute("rx") || "0");
        const ry = parseFloat(el.getAttribute("ry") || "0");
        if (rx > 0 && ry > 0) {
          const d = `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`;
          path2d = new Path2D(d);
        }
      } else if (tagName === "circle") {
        const cx = parseFloat(el.getAttribute("cx") || "0");
        const cy = parseFloat(el.getAttribute("cy") || "0");
        const r = parseFloat(el.getAttribute("r") || "0");
        if (r > 0) {
          const d = `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy} Z`;
          path2d = new Path2D(d);
        }
      } else if (tagName === "rect") {
        const x = parseFloat(el.getAttribute("x") || "0");
        const y = parseFloat(el.getAttribute("y") || "0");
        const w = parseFloat(el.getAttribute("width") || "0");
        const h = parseFloat(el.getAttribute("height") || "0");
        if (w > 0 && h > 0) {
          const d = `M ${x} ${y} H ${x + w} V ${y + h} H ${x} Z`;
          path2d = new Path2D(d);
        }
      }

      if (path2d) {
        if (styles.fill) {
          ctx.fillStyle = "black";
          ctx.fill(path2d, "evenodd");
        }
        if (styles.stroke) {
          ctx.strokeStyle = "black";
          ctx.lineWidth = styles.strokeWidth;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.stroke(path2d);
        }
      }
    });

    ctx.restore();

    const imgData = ctx.getImageData(0, 0, canvasWidth, canvasHeight);
    const data = imgData.data;
    const pts: Point3D[] = [];

    for (let y = 0; y < canvasHeight; y += spacing) {
      for (let x = 0; x < canvasWidth; x += spacing) {
        const idx = (Math.floor(y) * canvasWidth + Math.floor(x)) * 4;
        const alpha = data[idx + 3];
        if (alpha > 128) {
          const ptX = x * (viewBoxWidth / canvasWidth);
          const ptY = y * (viewBoxHeight / canvasHeight);
          pts.push({
            x: (ptX + offsetX) * scale,
            y: -(ptY + offsetY) * scale,
            z: 0,
          });
        }
      }
    }

    svgRasterCache.set(cacheKey, pts);
    return pts;
  } catch (e) {
    console.error("Error rasterizing SVG:", e);
    return [];
  }
}

/**
 * Samples points along SVG paths using static precomputed arrays or pure mathematical curve sampling.
 * Completely eliminates DOM getPointAtLength lockups.
 */
export function generateSVGPoints(
  pathData: string | string[],
  count: number,
  scale = 1,
  offsetX = 0,
  offsetY = 0,
  rasterize = false
): Point3D[] {
  if (typeof window === "undefined") {
    return Array.from({ length: count }, () => ({ x: 0, y: 0, z: 0 }));
  }

  // 1. Instant check for static precomputed team faces
  if (typeof pathData === "string") {
    if (pathData.includes('viewBox="0 0 455.12 545.89"') || pathData.includes("M130.07,204.01l-4.41.31s-6.99-11.77-12.87-9.87")) {
      return resamplePrecomputedPoints(PRECOMPUTED_IBRAHIM_FACE, count);
    }
    if (pathData.includes('viewBox="0 0 125.09 209.94"') || pathData.includes("M124.93,179.9l-21.29-10.64")) {
      return resamplePrecomputedPoints(PRECOMPUTED_ABDULLAH_FACE, count);
    }
  }

  // 2. Check in-memory cache
  const pathDataKey = Array.isArray(pathData) ? pathData.join(";") : pathData;
  const cacheKey = `${pathDataKey.length}_${pathDataKey.slice(0, 30)}_${pathDataKey.slice(-30)}_${count}_${scale}_${offsetX}_${offsetY}_${rasterize}`;
  const cached = svgPointsCache.get(cacheKey);
  if (cached) return cached;

  try {
    let pathsData: string[];

    if (typeof pathData === "string" && (pathData.trim().startsWith("<svg") || pathData.trim().startsWith("<?xml") || pathData.trim().includes("<path") || pathData.trim().includes("<g"))) {
      if (rasterize) {
        return generateSVGRasterPoints(pathData, 2.5, scale, offsetX, offsetY);
      } else {
        pathsData = convertSvgToPaths(pathData);
      }
    } else {
      pathsData = Array.isArray(pathData) ? pathData : [pathData];
    }

    // Use fast mathematical PureSVGPath parser (0.01ms per path vs 100ms in DOM)
    const purePaths = pathsData.map((d) => new PureSVGPath(d));
    const totalLength = purePaths.reduce((sum, p) => sum + p.totalLength, 0);
    const pts: Point3D[] = [];

    if (totalLength === 0 || purePaths.length === 0) {
      const dummy = Array.from({ length: count }, () => ({ x: 0, y: 0, z: 0 }));
      svgPointsCache.set(cacheKey, dummy);
      return dummy;
    }

    purePaths.forEach((path) => {
      const pathLength = path.totalLength;
      if (pathLength === 0) return;

      const pathCount = Math.round((pathLength / totalLength) * count);
      if (pathCount <= 0) return;

      for (let i = 0; i < pathCount; i++) {
        const distance = (i / (pathCount - 1 || 1)) * pathLength;
        const pt = path.getPointAtLength(distance);
        pts.push({
          x: (pt.x + offsetX) * scale,
          y: -(pt.y + offsetY) * scale,
          z: 0,
        });
      }
    });

    if (pts.length === 0) {
      const dummy = Array.from({ length: count }, () => ({ x: 0, y: 0, z: 0 }));
      svgPointsCache.set(cacheKey, dummy);
      return dummy;
    }

    svgPointsCache.set(cacheKey, pts);
    return pts;
  } catch (e) {
    console.error("Error sampling SVG path:", e);
    return Array.from({ length: count }, () => ({ x: 0, y: 0, z: 0 }));
  }
}

/**
 * Generates solid points inside an SVG path by drawing it to a canvas and sampling.
 */
export function generateFilledSVGPoints(
  pathString: string,
  viewBoxSize: number,
  spacing = 2,
  scale = 0.015,
  canvasSize = 120
): Point3D[] {
  if (typeof window === "undefined") return [];

  const cacheKey = `${pathString}_${viewBoxSize}_${spacing}_${scale}_${canvasSize}`;
  const cached = filledSvgCache.get(cacheKey);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = canvasSize;
  canvas.height = canvasSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];

  ctx.fillStyle = "black";
  
  const margin = canvasSize * 0.1;
  const drawArea = canvasSize - margin * 2;
  const scaleFactor = drawArea / viewBoxSize;
  
  ctx.translate(margin, margin);
  ctx.scale(scaleFactor, scaleFactor);
  
  try {
    const path = new Path2D(pathString);
    ctx.fill(path, "evenodd");
  } catch(e) {
    console.error("Invalid Path2D", e);
    return [];
  }

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;
  const pts: Point3D[] = [];

  for (let y = 0; y < canvas.height; y += spacing) {
    for (let x = 0; x < canvas.width; x += spacing) {
      const idx = (Math.floor(y) * canvas.width + Math.floor(x)) * 4;
      const alpha = data[idx + 3];
      if (alpha > 128) {
        pts.push({
          x: (x - canvas.width / 2) * scale,
          y: -(y - canvas.height / 2) * scale,
          z: 0,
        });
      }
    }
  }

  filledSvgCache.set(cacheKey, pts);
  return pts;
}

/**
 * Generates all configured shapes, sorting them and padding them to match the primary shape's point count.
 */
export function generateAndAlignShapes(
  configs: Record<string, ParticleShapeConfig>,
  primaryShapeKey: string
): Record<string, Point3D[]> {
  const primaryConfig = configs[primaryShapeKey];
  if (!primaryConfig) {
    throw new Error(`Primary shape key "${primaryShapeKey}" not found in configs`);
  }

  // 1. Generate primary shape points to establish the base count
  let primaryPoints: Point3D[] = [];
  if (primaryConfig.type === "text") {
    primaryPoints = generateTextPoints(
      primaryConfig.text,
      primaryConfig.font,
      primaryConfig.fontSize,
      primaryConfig.spacing,
      primaryConfig.scale,
      primaryConfig.canvasWidth,
      primaryConfig.canvasHeight
    );
  } else if (primaryConfig.type === "svg") {
    primaryPoints = generateSVGPoints(
      primaryConfig.svgPath,
      800,
      primaryConfig.scale,
      primaryConfig.offsetX,
      primaryConfig.offsetY,
      primaryConfig.rasterize
    );
  } else if (primaryConfig.type === "frames") {
    primaryPoints = generateFramePoints(1000, primaryConfig.cardWidth, primaryConfig.cardHeight, primaryConfig.spacingX, primaryConfig.numCards, primaryConfig.centerY);
  } else if (primaryConfig.type === "random-box") {
    primaryPoints = generateBoxPoints(1000, primaryConfig.sizeX, primaryConfig.sizeY, primaryConfig.sizeZ, primaryConfig.centerX, primaryConfig.centerY, primaryConfig.centerZ);
  } else if (primaryConfig.type === "random-line") {
    for (let i = 0; i < 1000; i++) {
      const rx = primaryConfig.rangeX[0] + Math.random() * (primaryConfig.rangeX[1] - primaryConfig.rangeX[0]);
      const ry = primaryConfig.rangeY[0] + Math.random() * (primaryConfig.rangeY[1] - primaryConfig.rangeY[0]);
      const rz = primaryConfig.rangeZ[0] + Math.random() * (primaryConfig.rangeZ[1] - primaryConfig.rangeZ[0]);
      primaryPoints.push({ x: rx, y: ry, z: rz });
    }
  } else if (primaryConfig.type === "sphere") {
    primaryPoints = generateSpherePoints(1000, primaryConfig.radius, primaryConfig.centerX, primaryConfig.centerY, primaryConfig.centerZ);
  } else if (primaryConfig.type === "custom") {
    primaryPoints = primaryConfig.generator(1000);
  }

  const baseCount = primaryPoints.length;
  
  // Sort primary shape horizontally
  const sortedPrimary = [...primaryPoints].sort((a, b) => a.x - b.x);

  const aligned: Record<string, Point3D[]> = {
    [primaryShapeKey]: sortedPrimary,
  };

  // 2. Generate and align all other configurations
  Object.entries(configs).forEach(([key, config]) => {
    if (key === primaryShapeKey) return;

    let rawPoints: Point3D[] = [];

    switch (config.type) {
      case "text":
        rawPoints = generateTextPoints(
          config.text,
          config.font,
          config.fontSize,
          config.spacing,
          config.scale,
          config.canvasWidth,
          config.canvasHeight
        );
        break;
      case "frames":
        rawPoints = generateFramePoints(
          baseCount,
          config.cardWidth,
          config.cardHeight,
          config.spacingX,
          config.numCards,
          config.centerY
        );
        break;
      case "random-line":
        for (let i = 0; i < baseCount; i++) {
          const rx = config.rangeX[0] + Math.random() * (config.rangeX[1] - config.rangeX[0]);
          const ry = config.rangeY[0] + Math.random() * (config.rangeY[1] - config.rangeY[0]);
          const rz = config.rangeZ[0] + Math.random() * (config.rangeZ[1] - config.rangeZ[0]);
          rawPoints.push({ x: rx, y: ry, z: rz });
        }
        break;
      case "random-box":
        rawPoints = generateBoxPoints(
          baseCount,
          config.sizeX,
          config.sizeY,
          config.sizeZ,
          config.centerX ?? 0,
          config.centerY ?? 0,
          config.centerZ ?? 0
        );
        break;
      case "sphere":
        rawPoints = generateSpherePoints(
          baseCount,
          config.radius,
          config.centerX ?? 0,
          config.centerY ?? 0,
          config.centerZ ?? 0
        );
        break;
      case "svg":
        rawPoints = generateSVGPoints(
          config.svgPath,
          baseCount,
          config.scale,
          config.offsetX,
          config.offsetY,
          config.rasterize
        );
        break;
      case "custom":
        rawPoints = config.generator(baseCount);
        break;
    }

    // Sort horizontally to guarantee clean morph path mappings
    rawPoints.sort((a, b) => a.x - b.x);

    // Coordinate length normalization (with high-performance distributed padding/thinning)
    if (rawPoints.length < baseCount) {
      const padded: Point3D[] = [];
      const ratio = baseCount / rawPoints.length;
      for (let i = 0; i < baseCount; i++) {
        const sourceIdx = Math.floor(i / ratio);
        padded.push({ ...(rawPoints[sourceIdx] || { x: 0, y: 0, z: 0 }) });
      }
      rawPoints = padded;
    } else if (rawPoints.length > baseCount) {
      const thinned: Point3D[] = [];
      const step = rawPoints.length / baseCount;
      for (let i = 0; i < baseCount; i++) {
        const sourceIdx = Math.floor(i * step);
        thinned.push({ ...(rawPoints[sourceIdx] || { x: 0, y: 0, z: 0 }) });
      }
      rawPoints = thinned;
    }

    aligned[key] = rawPoints;
  });

  return aligned;
}
