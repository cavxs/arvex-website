"use client";

import { useRef, useMemo, useEffect, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import ShapeMorpher from "./particles/ShapeMorpher";
import {
  generateAndAlignShapes,
  generateTextPoints,
  generateFilledSVGPoints,
} from "./particles/generators";
import { Point3D } from "./particles/types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeFloorPoints(count: number): Point3D[] {
  const pts: Point3D[] = [];
  for (let i = 0; i < count; i++) {
    pts.push({
      x: (Math.random() - 0.5) * 6.5,
      y: -1.4 + (Math.random() - 0.5) * 0.1,
      z: 0,
    });
  }
  return pts.sort((a, b) => a.x - b.x);
}

function makeEyeCluster(cx: number, cy: number, count: number): Point3D[] {
  const pts: Point3D[] = [];
  for (let i = 0; i < count; i++) {
    // Generate uniform points inside a circle (radius increased to 0.09)
    const r = 0.09 * Math.sqrt(Math.random());
    const theta = Math.random() * 2 * Math.PI;
    pts.push({
      x: cx + r * Math.cos(theta),
      y: cy + r * Math.sin(theta),
      z: 0,
    });
  }
  return pts.sort((a, b) => a.x - b.x);
}

// Global cache for static icon shapes to prevent re-building on mouse enter/leave
const iconShapesCache = new Map<string, any>();

// ─── Interactive Social Link ────────────────────────────────────────────────
function InteractiveSocialLink({
  svgPath,
  viewBoxSize = 24,
  position,
  url,
  activated,
}: {
  svgPath: string;
  viewBoxSize?: number;
  position: readonly [number, number, number];
  url: string;
  activated: boolean;
}) {
  const morphRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const [shapes, bounds] = useMemo(() => {
    const cacheKey = `${svgPath}_${position[0]}_${position[1]}_${position[2]}`;
    if (iconShapesCache.has(cacheKey)) {
      return iconShapesCache.get(cacheKey);
    }

    if (typeof window === "undefined")
      return [
        { active: [], idle: [] },
        { width: 1, height: 0.5, cy: 0 },
      ];

    // High-density vector SVG sampling for ultra-sharp icon rendering
    const iconPoints = generateFilledSVGPoints(
      svgPath,
      viewBoxSize,
      1.8,
      0.004,
      180,
    );
    iconPoints.sort((a, b) => a.x - b.x);

    let minX = Infinity,
      maxX = -Infinity;
    let minY = Infinity,
      maxY = -Infinity;
    for (const p of iconPoints) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const bounds = {
      width: Math.max(maxX - minX + 0.3, 0.4),
      height: Math.max(maxY - minY + 0.3, 0.4),
      cy: (maxY + minY) / 2,
    };

    // Idle points: Scattered across floor dust, matching ARVEX letter floor dust
    const idlePoints = iconPoints
      .map((_, i) => ({
        x: (Math.random() - 0.5) * 6.5 - position[0],
        y: -1.35 + (Math.random() - 0.5) * 0.1 - position[1],
        z: (Math.random() - 0.5) * 0.1,
      }))
      .sort((a, b) => a.x - b.x);

    const aligned = generateAndAlignShapes(
      {
        active: { type: "custom", generator: () => iconPoints },
        idle: { type: "custom", generator: () => idlePoints },
      },
      "active",
    );

    const result = [aligned, bounds];
    iconShapesCache.set(cacheKey, result);
    return result;
  }, [svgPath, viewBoxSize, position[0], position[1], position[2]]);

  const hoverProgress = useRef(0);
  const colorGreen = useMemo(() => new THREE.Color("#22c55e"), []);
  const colorHoverCyan = useMemo(() => new THREE.Color("#34d399"), []);
  const colorFloor = useMemo(() => new THREE.Color("#a0a0a8"), []);

  useEffect(() => {
    if (activated) {
      document.body.style.cursor = hovered ? "pointer" : "auto";
    }
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hovered, activated]);

  useFrame((_, delta) => {
    const targetHover = hovered ? 1 : 0;
    hoverProgress.current = THREE.MathUtils.lerp(
      hoverProgress.current,
      targetHover,
      Math.min(1, delta * 8.0),
    );

    if (morphRef.current) {
      const pts = morphRef.current.children[0] as THREE.Points;
      if (pts?.material) {
        const mat = pts.material as THREE.PointsMaterial;
        if (activated) {
          mat.color.setRGB(
            THREE.MathUtils.lerp(colorGreen.r, colorHoverCyan.r, hoverProgress.current),
            THREE.MathUtils.lerp(colorGreen.g, colorHoverCyan.g, hoverProgress.current),
            THREE.MathUtils.lerp(colorGreen.b, colorHoverCyan.b, hoverProgress.current),
          );
          mat.opacity = 0.95;
        } else {
          mat.color.copy(colorFloor);
          mat.opacity = 0.4;
        }
      }
      if (activated) {
        const scaleVal = THREE.MathUtils.lerp(1.0, 1.15, hoverProgress.current);
        morphRef.current.scale.setScalar(scaleVal);
      } else {
        morphRef.current.scale.setScalar(1.0);
      }
    }
  });

  return (
    <group position={position as any}>
      <ShapeMorpher
        ref={morphRef}
        shapes={shapes as any}
        primaryShapeKey="active"
        activeShape={activated ? "active" : "idle"}
        particleColor="#22c55e"
        particleSize={0.038}
        particleOpacity={0.95}
        morphDuration={1.8}
        entryDuration={0.01}
        idleSpeed={0.5}
        idleAmplitude={0.008}
        mouseRadius={0.3}
        mouseForce={0.1}
        springBase={0.018}
        springGrowth={0.05}
        damping={0.85}
      />
      {activated && (
        <mesh
          position={[0, bounds.cy, 0]}
          onPointerEnter={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerLeave={(e) => {
            e.stopPropagation();
            setHovered(false);
          }}
          onClick={(e) => {
            e.stopPropagation();
            window.open(url, "_blank");
          }}
        >
          <planeGeometry args={[bounds.width, bounds.height]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

const POS_LINKEDIN = [-1.5, 1.8, 0] as const;
const POS_INSTAGRAM = [-0.5, 1.8, 0] as const;
const POS_EMAIL = [0.5, 1.8, 0] as const;
const POS_PHONE = [1.5, 1.8, 0] as const;

// ─── Single unified scene — ALL color logic in ONE useFrame ──────────────────
function FooterScene({ activated }: { activated: boolean }) {
  const { viewport } = useThree();

  // Refs to the ShapeMorpher groups
  const vRef = useRef<THREE.Group>(null);
  const arExRef = useRef<THREE.Group>(null);
  const floorRef = useRef<THREE.Group>(null);
  const eyeRef = useRef<THREE.Group>(null);

  // Smooth color progress (0 = idle, 1 = activated/green)
  const progress = useRef(0);

  // Pre-built THREE.Color objects
  const vFrom = useMemo(() => new THREE.Color("#e53535"), []); // V starts red
  const arExFrom = useMemo(() => new THREE.Color("#e0e0e8"), []); // AR EX start light
  const bodyTo = useMemo(() => new THREE.Color("#22c55e"), []); // Both turn green
  const eyeFrom = useMemo(() => new THREE.Color("#e53535"), []);
  const eyeTo = useMemo(() => new THREE.Color("#22c55e"), []);
  const floorFrom = useMemo(() => new THREE.Color("#a0a0a8"), []);

  // Drive color progress toward target
  const targetRef = useRef(0);
  useEffect(() => {
    targetRef.current = activated ? 1 : 0;
  }, [activated]);

  // All per-frame color updates
  useFrame((_, delta) => {
    progress.current = THREE.MathUtils.lerp(
      progress.current,
      targetRef.current,
      Math.min(1, delta * 1.2),
    );
    const p = progress.current;

    // V color (Red -> Green)
    if (vRef.current) {
      const pts = vRef.current.children[0] as THREE.Points;
      if (pts?.material) {
        const mat = pts.material as THREE.PointsMaterial;
        mat.color.setRGB(
          THREE.MathUtils.lerp(vFrom.r, bodyTo.r, p),
          THREE.MathUtils.lerp(vFrom.g, bodyTo.g, p),
          THREE.MathUtils.lerp(vFrom.b, bodyTo.b, p),
        );
      }
    }

    // AR EX color (Light -> Green)
    if (arExRef.current) {
      const pts = arExRef.current.children[0] as THREE.Points;
      if (pts?.material) {
        const mat = pts.material as THREE.PointsMaterial;
        mat.color.setRGB(
          THREE.MathUtils.lerp(arExFrom.r, bodyTo.r, p),
          THREE.MathUtils.lerp(arExFrom.g, bodyTo.g, p),
          THREE.MathUtils.lerp(arExFrom.b, bodyTo.b, p),
        );
      }
    }

    // Floor opacity + color
    if (floorRef.current) {
      const pts = floorRef.current.children[0] as THREE.Points;
      if (pts?.material) {
        const mat = pts.material as THREE.PointsMaterial;
        mat.color.setRGB(
          THREE.MathUtils.lerp(floorFrom.r, bodyTo.r, p),
          THREE.MathUtils.lerp(floorFrom.g, bodyTo.g, p),
          THREE.MathUtils.lerp(floorFrom.b, bodyTo.b, p),
        );
        mat.opacity = THREE.MathUtils.lerp(0.4, 0.0, p);
      }
    }

    // Eye color
    if (eyeRef.current) {
      const pts = eyeRef.current.children[0] as THREE.Points;
      if (pts?.material) {
        const mat = pts.material as THREE.PointsMaterial;
        mat.color.setRGB(
          THREE.MathUtils.lerp(eyeFrom.r, eyeTo.r, p),
          THREE.MathUtils.lerp(eyeFrom.g, eyeTo.g, p),
          THREE.MathUtils.lerp(eyeFrom.b, eyeTo.b, p),
        );
      }
    }
  });

  // Body: Split into V and AR_EX so they can have different colors
  const [vShapes, arExShapes] = useMemo(() => {
    if (typeof window === "undefined") {
      return [
        { active: [], idle: [] },
        { active: [], idle: [] },
      ];
    }

    const arvex = generateTextPoints(
      "ARVEX",
      "sans-serif",
      "120px",
      1.5,
      0.015,
    );
    arvex.sort((a, b) => a.x - b.x);

    // Find the 4 largest X-gaps to identify the 5 letters
    const gaps: { index: number; gap: number }[] = [];
    for (let i = 0; i < arvex.length - 1; i++) {
      gaps.push({ index: i, gap: arvex[i + 1].x - arvex[i].x });
    }
    gaps.sort((a, b) => b.gap - a.gap);
    const topGaps = gaps
      .slice(0, 4)
      .map((g) => g.index)
      .sort((a, b) => a - b);

    const vActive: Point3D[] = [];
    const vIdle: Point3D[] = [];
    const arExActive: Point3D[] = [];
    const arExIdle: Point3D[] = [];

    let start = 0;

    for (let i = 0; i <= 4; i++) {
      const end = i < 4 ? topGaps[i] + 1 : arvex.length;
      const letterPoints = arvex.slice(start, end);
      start = end;

      if (i === 2) {
        // 'V'
        vActive.push(...letterPoints);
        let minY = Infinity,
          maxY = -Infinity;
        for (const p of letterPoints) {
          if (p.y < minY) minY = p.y;
          if (p.y > maxY) maxY = p.y;
        }
        const cy = (minY + maxY) / 2;

        for (const p of letterPoints) {
          vIdle.push({
            x: p.x,
            y: cy - (p.y - cy),
            z: p.z,
          });
        }
      } else {
        // A, R, E, X
        arExActive.push(...letterPoints);
        for (const p of letterPoints) {
          arExIdle.push({
            x: p.x + (Math.random() - 0.5) * 6.0,
            y: -1.35 + (Math.random() - 0.5) * 0.1,
            z: (Math.random() - 0.5) * 0.1,
          });
        }
      }
    }

    vIdle.sort((a, b) => a.x - b.x);
    arExIdle.sort((a, b) => a.x - b.x);

    const outV = generateAndAlignShapes(
      {
        active: { type: "custom", generator: () => vActive },
        idle: { type: "custom", generator: () => vIdle },
      },
      "active",
    );

    const outArEx = generateAndAlignShapes(
      {
        active: { type: "custom", generator: () => arExActive },
        idle: { type: "custom", generator: () => arExIdle },
      },
      "active",
    );

    return [outV, outArEx];
  }, []);

  // Eyes: idle (sad face, high up) ↔ active (happy face, above normal V)
  const EYE_DOTS = 140; // Increased count for solid color
  const eyeShapes = useMemo(() => {
    // Idle eyes: above the tip of the upside-down V
    const idleLeft = makeEyeCluster(-0.35, 1.1, EYE_DOTS);
    const idleRight = makeEyeCluster(0.35, 1.1, EYE_DOTS);
    const idle = [...idleLeft, ...idleRight].sort((a, b) => a.x - b.x);

    // Active (happy) eyes: float completely above the arms of the normal V, slightly wider
    const activeLeft = makeEyeCluster(-0.43, 1.08, EYE_DOTS);
    const activeRight = makeEyeCluster(0.43, 1.08, EYE_DOTS);
    const active = [...activeLeft, ...activeRight].sort((a, b) => a.x - b.x);

    return generateAndAlignShapes(
      {
        active: { type: "custom", generator: () => active },
        idle: { type: "custom", generator: () => idle },
      },
      "active",
    );
  }, []);

  // Floor shapes
  const floorShapes = useMemo(() => ({ floor: makeFloorPoints(160) }), []);

  const scale = Math.min(1.2, viewport.width / 10.5);

  return (
    <group scale={[scale, scale, scale]}>
      {/* 1A. V Body: ∧ (Red) → V (Green) */}
      <ShapeMorpher
        ref={vRef}
        shapes={vShapes}
        primaryShapeKey="active"
        activeShape={activated ? "active" : "idle"}
        particleColor="#e53535"
        particleSize={0.055}
        particleOpacity={0.9}
        morphDuration={1.9}
        entryDuration={0.01}
        idleSpeed={0.8}
        idleAmplitude={0.012}
        mouseRadius={0.5}
        mouseForce={0.2}
        springBase={0.018}
        springGrowth={0.07}
        damping={0.84}
      />

      {/* 1B. AR EX Body: floor scattered (White) → letters (Green) */}
      <ShapeMorpher
        ref={arExRef}
        shapes={arExShapes}
        primaryShapeKey="active"
        activeShape={activated ? "active" : "idle"}
        particleColor="#e0e0e8"
        particleSize={0.055}
        particleOpacity={0.9}
        morphDuration={1.9}
        entryDuration={0.01}
        idleSpeed={0.8}
        idleAmplitude={0.012}
        mouseRadius={0.5}
        mouseForce={0.2}
        springBase={0.018}
        springGrowth={0.07}
        damping={0.84}
      />

      {/* 2. Floor dots */}
      <ShapeMorpher
        ref={floorRef}
        shapes={floorShapes}
        primaryShapeKey="floor"
        activeShape="floor"
        particleColor="#a0a0a8"
        particleSize={0.036}
        particleOpacity={0.4}
        morphDuration={0.01}
        entryDuration={0.01}
        idleSpeed={0.2}
        idleAmplitude={0.004}
        mouseRadius={0.25}
        mouseForce={0.07}
        springBase={0.01}
        springGrowth={0.03}
        damping={0.9}
      />

      {/* 3. Eyes: red (high) → green (happy) */}
      <ShapeMorpher
        ref={eyeRef}
        shapes={eyeShapes}
        primaryShapeKey="active"
        activeShape={activated ? "active" : "idle"}
        particleColor="#e53535"
        particleSize={0.085}
        particleOpacity={0.95}
        morphDuration={1.1}
        entryDuration={0.01}
        idleSpeed={0.5}
        idleAmplitude={0.01}
        mouseRadius={0.3}
        mouseForce={0.1}
        springBase={0.02}
        springGrowth={0.06}
        damping={0.8}
      />

      {/* 4. Interactive Social Icons */}
      <InteractiveSocialLink
        svgPath="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
        position={POS_LINKEDIN}
        url="https://linkedin.com"
        activated={activated}
      />
      <InteractiveSocialLink
        svgPath="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"
        position={POS_INSTAGRAM}
        url="https://instagram.com"
        activated={activated}
      />
      <InteractiveSocialLink
        svgPath="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"
        position={POS_EMAIL}
        url="mailto:arvex@gmail.com"
        activated={activated}
      />
      <InteractiveSocialLink
        svgPath="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"
        position={POS_PHONE}
        url="tel:+9050000000"
        activated={activated}
      />
    </group>
  );
}

// ─── Export ────────────────────────────────────────────────────────────────────
export default function FooterCanvas({ activated }: { activated: boolean }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 6], fov: 50 }}
      dpr={[1, 2]}
      style={{ width: "100%", height: "100%" }}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={1.0} />
      <FooterScene activated={activated} />
    </Canvas>
  );
}
