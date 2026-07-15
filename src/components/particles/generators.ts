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

  if ("letterSpacing" in ctx) {
    (ctx as any).letterSpacing = "6px";
  }

  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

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
 * Samples points along an SVG path string.
 */
export function generateSVGPoints(
  pathData: string,
  count: number,
  scale = 1,
  offsetX = 0,
  offsetY = 0
): Point3D[] {
  if (typeof window === "undefined") {
    return Array.from({ length: count }, () => ({ x: 0, y: 0, z: 0 }));
  }

  try {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathData);
    const totalLength = path.getTotalLength();
    const pts: Point3D[] = [];

    for (let i = 0; i < count; i++) {
      const distance = (i / (count - 1 || 1)) * totalLength;
      const pt = path.getPointAtLength(distance);
      pts.push({
        x: (pt.x + offsetX) * scale,
        y: -(pt.y + offsetY) * scale, // SVG coordinates are Y-down; Three.js is Y-up
        z: 0,
      });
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
    primaryPoints = generateSVGPoints(primaryConfig.svgPath, 800, primaryConfig.scale, primaryConfig.offsetX, primaryConfig.offsetY);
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
        const maxSamples = Math.min(500, baseCount);
        rawPoints = generateSVGPoints(config.svgPath, maxSamples, config.scale, config.offsetX, config.offsetY);
        break;
      case "custom":
        rawPoints = config.generator(baseCount);
        break;
    }

    // Sort horizontally to guarantee clean morph path mappings
    rawPoints.sort((a, b) => a.x - b.x);

    // Coordinate length normalization (with high-performance distributed padding)
    if (rawPoints.length < baseCount) {
      const padded: Point3D[] = [];
      const ratio = baseCount / rawPoints.length;
      for (let i = 0; i < baseCount; i++) {
        const sourceIdx = Math.floor(i / ratio);
        padded.push({ ...(rawPoints[sourceIdx] || { x: 0, y: 0, z: 0 }) });
      }
      rawPoints = padded;
    } else if (rawPoints.length > baseCount) {
      rawPoints = rawPoints.slice(0, baseCount);
    }

    aligned[key] = rawPoints;
  });

  return aligned;
}
