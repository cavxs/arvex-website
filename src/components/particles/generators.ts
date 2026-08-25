import { Point3D, ParticleShapeConfig } from "./types";

/**
 * Samples a text string and generates points by testing pixels on a 2D canvas.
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
        // Horizontally flip the 'E' in place around its bounding center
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

  // Pad remaining points to match target count exactly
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
 * supporting both filled shapes and outlines.
 */
export function generateSVGRasterPoints(
  svgString: string,
  spacing = 2.5,
  scale = 1.0,
  offsetX = 0,
  offsetY = 0
): Point3D[] {
  if (typeof window === "undefined") return [];

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgString, "image/svg+xml");
    const svgElement = doc.querySelector("svg");
    if (!svgElement) return [];

    // Parse viewBox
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

    // Clear canvas
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Scale drawing operations to fit canvas
    ctx.save();
    ctx.scale(canvasWidth / viewBoxWidth, canvasHeight / viewBoxHeight);

    // Map style classes to fills and strokes
    const getElementStyles = (className: string) => {
      const styles = { fill: true, stroke: true, strokeWidth: 4 };

      // cls-2 is white fill (#fff). It should NOT be filled with dots.
      // cls-4 and cls-5 are fill: none. They should NOT be filled with dots.
      // All other classes (cls-1, cls-3, cls-6, cls-7) represent dark/black filled shapes.
      if (className.includes("cls-2") || className.includes("cls-4") || className.includes("cls-5")) {
        styles.fill = false;
      }
      if (className.includes("cls-7")) {
        styles.stroke = false;
      }
      if (className.includes("cls-1") || className.includes("cls-4")) {
        styles.strokeWidth = 2.5; // thinner lines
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
        // Draw fill
        if (styles.fill) {
          ctx.fillStyle = "black";
          ctx.fill(path2d, "evenodd");
        }
        // Draw stroke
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

    // Sample pixels from canvas
    const imgData = ctx.getImageData(0, 0, canvasWidth, canvasHeight);
    const data = imgData.data;
    const pts: Point3D[] = [];

    for (let y = 0; y < canvasHeight; y += spacing) {
      for (let x = 0; x < canvasWidth; x += spacing) {
        const idx = (Math.floor(y) * canvasWidth + Math.floor(x)) * 4;
        const alpha = data[idx + 3];
        if (alpha > 128) {
          // Map back to SVG coordinate space
          const ptX = x * (viewBoxWidth / canvasWidth);
          const ptY = y * (viewBoxHeight / canvasHeight);
          pts.push({
            x: (ptX + offsetX) * scale,
            y: -(ptY + offsetY) * scale, // SVG coordinates are Y-down; Three.js is Y-up
            z: 0,
          });
        }
      }
    }

    return pts;
  } catch (e) {
    console.error("Error rasterizing SVG:", e);
    return [];
  }
}

/**
 * Samples points along one or more SVG path strings, distributing samples proportionally by length.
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

  try {
    let pathsData: string[];
    
    // Check if the input is a full SVG XML string
    if (typeof pathData === "string" && (pathData.trim().startsWith("<svg") || pathData.trim().startsWith("<?xml") || pathData.trim().includes("<path") || pathData.trim().includes("<g"))) {
      if (rasterize) {
        // Use the rasterizer to capture filled regions and strokes beautifully
        return generateSVGRasterPoints(pathData, 2.5, scale, offsetX, offsetY);
      } else {
        // Extract outlines of all elements from SVG XML
        pathsData = convertSvgToPaths(pathData);
      }
    } else {
      pathsData = Array.isArray(pathData) ? pathData : [pathData];
    }

    const paths = pathsData.map((d) => {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      return path;
    });

    const totalLength = paths.reduce((sum, p) => sum + p.getTotalLength(), 0);
    const pts: Point3D[] = [];

    if (totalLength === 0 || paths.length === 0) {
      return Array.from({ length: count }, () => ({ x: 0, y: 0, z: 0 }));
    }

    paths.forEach((path) => {
      const pathLength = path.getTotalLength();
      if (pathLength === 0) return;

      // Distribute points among paths proportional to their lengths
      const pathCount = Math.round((pathLength / totalLength) * count);
      if (pathCount <= 0) return;

      for (let i = 0; i < pathCount; i++) {
        const distance = (i / (pathCount - 1 || 1)) * pathLength;
        const pt = path.getPointAtLength(distance);
        pts.push({
          x: (pt.x + offsetX) * scale,
          y: -(pt.y + offsetY) * scale, // SVG coordinates are Y-down; Three.js is Y-up
          z: 0,
        });
      }
    });

    // If we have no points sampled, return dummy points
    if (pts.length === 0) {
      return Array.from({ length: count }, () => ({ x: 0, y: 0, z: 0 }));
    }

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
  viewBoxSize: number, // e.g., 24 for "0 0 24 24"
  spacing = 2,
  scale = 0.015,
  canvasSize = 120
): Point3D[] {
  if (typeof window === "undefined") return [];

  const canvas = document.createElement("canvas");
  canvas.width = canvasSize;
  canvas.height = canvasSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];

  ctx.fillStyle = "black";
  
  // Center and scale the path
  const margin = canvasSize * 0.1;
  const drawArea = canvasSize - margin * 2;
  const scaleFactor = drawArea / viewBoxSize;
  
  ctx.translate(margin, margin);
  ctx.scale(scaleFactor, scaleFactor);
  
  try {
    const path = new Path2D(pathString);
    ctx.fill(path, "evenodd"); // Support paths with cutouts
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
