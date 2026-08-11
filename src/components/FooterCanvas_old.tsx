"use client";

import { useRef, useMemo, useEffect, useState, useCallback } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import GPUShapeMorpher from "./particles/gpu/GPUShapeMorpher";
import {
  generateAndAlignShapes,
  generateTextPoints,
  generateFilledSVGPoints,
  generateSVGPoints,
} from "./particles/generators";
import { Point3D } from "./particles/types";

const ABDULLAH_FACE_SVG = `<svg viewBox="0 0 125.09 209.94">
  <path class="cls-2" d="M124.93,179.9l-21.29-10.64h-3.42s-4.18-17.86,0-29.65c0,0,1.06-3,2.9-13.26,0,0,6.78,2.19,8.52-4.2,0,0-.45-13.45,2.41-16.64,0,0,3.7-13.95,2.19-17.48,0,0-4.2-2.69-6.22,1.51,0,0,3.41-31.25,1.63-48.74,0,0-1.78-34.4-45.81-40.5C65.84.3-1.2-5.99,1.56,57.7c0,0-.33,18.54,3.87,34.23l.24,2.28s-5.99-2.63-5.51,1.56c0,0,6.16,7.46,4.94,9.92,0,0-2.76,26.21,2.96,25.43l3.38-1.04s8.31,26.5,12.99,26.5l-8.83,5.98s-.94,40.54,37.08,44.95c0,0,55.86,14.17,72.28-27.61Z"/>
  <path class="cls-1" d="M102.89,84.86s2.6,2.08,1.3,15.07c0,0-6.5,25.46-18.45,29.1,0,0-2.86,6.5-1.82,8.31l-11.17,4.68-8.57,4.68s-7.8.78-3.9-6.76l4.16-.26s.78-2.6-3.12-3.12c0,0-12.73-1.3-12.99,2.08,0,0-4.94,1.04,1.3,2.34l3.04.52-3.04,5.22s-7.28-1.58-10.65-4.18l-12.99-8.83-5.72-7.28s-3.12-4.68-5.98-.52c0,0-6.24-22.87-5.46-26.24l-.8,6.31s2.94,31.58,10.65,39.85c0,0,8.45,18,17.81,22.22,0,0,13.72,8.81,26.05,4.59,0,0,25-8.45,31.98-26.26,0,0,6.24-4.96,6.98-19.83,0,0,3.38-11.02,3.07-15.98,0,0,3.73-22.22,3.55-23.69l-5.21-2.03Z"/>
  <path class="cls-1" d="M8.02,97.59v-13.95l2.41-9.03s3.05-3.17,1.76-13.84c0,0-1.19-8.63,1.38-12.22,0,0,2.26-4.93,6.98-4.11,0,0,2.77-13.86,18.99-6.16,0,0,13.96,2.84,27.41-2.33,0,0,10.06-2.91,22.38,6.44,0,0,9.86,5.75,7.7,10.57,0,0,6.26,6.98,5.85,9.45,0,0,.82,4.21-.41,4.72l-1.54,1.03.82,2.36s3.1,7.6,1.4,12.83l-.44.83,7.62,2.26S124.91,21.17,86.79,6.48c-5.34-2.31-12.77-4.77-21.85-5.6-18.37-1.69-32.76,4.27-39.54,7.66-4.12,2.46-9.59,6.49-14.3,12.87C-.74,37.46,1.47,55.84,2.18,60.56c0,0-.17,23.63,3.24,31.37l2.6,5.66Z"/>
  <path class="cls-1" d="M31.88,132.73s4.55-6.99,6.47-8.04c0,0,5.94-3.85,7.34-6.99,0,0,5.42-1.4,8.04,0,0,0,7.09-2.27,8.79.17,0,0,7.22,3.61,8.44,3.61,0,0,8.26,5.38,7.56,6.78,0,0,.74,9.37-.22,9.55-.76-.62-1.74-1.56-2.61-2.88-.54-.82-.92-1.61-1.19-2.28-.48-.92-1.25-2.08-2.47-3.17-3.01-2.69-6.59-2.95-7.83-2.99,0,0-5.34-.69-6.15-.11s-.69,0-.69,0c0,0-2.52-3.08-5.49.23,0,0-9.83,3.77-9.37,4.57,0,0-5.6,3.66-5.37,4,0,0-3.66,3.2-4.46,1.6,0,0-1.13-1.44-.8-4.03Z"/>
  <path class="cls-1" d="M62.53,79.09s8.08-4.2,19.28-2.33c0,0,10.74.14,12.29.93,0,0,1.71-4.2-5.91-7.77,0,0-10.58-.62-15.71-1.56,0,0-5.45-.62-10.89,1.56l.95,9.18Z"/>
  <path class="cls-1" d="M28.6,73.68s-10.89-1.59-13.85,6.97c0,0-2.33,1.33,0,3.31,0,0,15.25-5.65,19.14-2.69,0,0,9.96-8.33-5.29-7.59Z"/>
  <path class="cls-2" d="M48.48,88.68s3.02,11.76-1.28,18.6c0,0-1.51,1.23-.58,3.97,0,0,1.37,3.69,2.89,3.56,0,0,8.74,0,9.78-1.37,0,0,5.93.96,4.88-3.28,0,0-3.02-6.15-4.42-5.88,0,0,.12-16.25-1.86-16.95,0,0-5.58-2.06-9.42,1.36Z"/>
  <path class="cls-1" d="M19.94,93.37s5.74-6.66,11.88-6.66c0,0,7.32.59,10.45,4.31,0,0-7.19,3.92-10.45,3.72,0,0-6.98.78-11.88-1.37Z"/>
  <path class="cls-1" d="M65.78,88.27s4.51-5.49,10.97-4.12c0,0,6.46.2,10.97,4.12,0,0-4.7,3.86-11.95,2.52,0,0-6.07.22-9.99-2.52Z"/>
  <path class="cls-2" d="M42.27,132.46s11.5,3.95,15.1,1.83c0,0,13.33,0,14.88-2.82,0,0,2.59-1.88-5.89-4.47,0,0-9.6-.71-11.09.26h-4.2l-3.26.97c-.81.36-1.62.72-2.44,1.08-1.18.77-2.36,1.54-3.55,2.31.15.28.3.55.45.83Z"/>
  <polygon class="cls-1" points="42.51 130.58 72.31 130.35 72.31 130.58 42.51 130.83 42.51 130.58"/>
</svg>`;

// ─── Helpers ──────────────────────────────────────────────────────────────────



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
          mat.opacity = 0.0;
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

function FooterScene({ activated }: { activated: boolean }) {
  const vRef = useRef<THREE.Group>(null);
  const eyeRef = useRef<THREE.Group>(null);
  const { viewport } = useThree();
  const scale = Math.min(1.2, viewport.width / 10.5);
  const [isInFooterZone, setIsInFooterZone] = useState(false);

  useFrame(() => {
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const docHeight = typeof window !== "undefined" ? document.documentElement.scrollHeight : 999999;
    const maxScroll = Math.max(0, docHeight - vh);
    // Smooth handoff: Trigger falling physics as soon as user scrolls into the footer region
    const inFooter = scrollY >= maxScroll - vh * 0.85;
    if (isInFooterZone !== inFooter) setIsInFooterZone(inFooter);
  });

  const baseData = useMemo(() => {
    if (typeof window === "undefined") {
      return { shapes: {}, colors: {} } as { shapes: Record<string, Point3D[]>, colors: Record<string, Float32Array> };
    }
    const arvex = generateTextPoints(
      "ARVEX",
      "800 13px Inter",
      "13px",
      0.038,
      scale
    );

    const gaps: { index: number; gap: number }[] = [];
    for (let i = 0; i < arvex.length - 1; i++) {
      gaps.push({ index: i, gap: arvex[i + 1].x - arvex[i].x });
    }
    gaps.sort((a, b) => b.gap - a.gap);
    const topGaps = gaps
      .slice(0, 4)
      .map((g) => g.index)
      .sort((a, b) => a - b);

    const activePoints: Point3D[] = [];
    const idlePoints: Point3D[] = [];

    let start = 0;
    for (let i = 0; i <= 4; i++) {
      const end = i < 4 ? topGaps[i] + 1 : arvex.length;
      const letterPoints = arvex.slice(start, end);
      start = end;

      if (i === 2) {
        // 'V'
        activePoints.push(...letterPoints);
        let minY = Infinity, maxY = -Infinity;
        for (const p of letterPoints) {
          if (p.y < minY) minY = p.y;
          if (p.y > maxY) maxY = p.y;
        }
        const cy = (minY + maxY) / 2;

        for (const p of letterPoints) {
          idlePoints.push({
            x: p.x,
            y: cy - (p.y - cy),
            z: p.z,
          });
        }
      } else {
        // 'A, R, E, X'
        activePoints.push(...letterPoints);
        for (const p of letterPoints) {
          idlePoints.push({
            x: p.x + (Math.random() - 0.5) * 6.0,
            y: -1.35 + (Math.random() - 0.5) * 0.1,
            z: (Math.random() - 0.5) * 0.1,
          });
        }
      }
    }

    const shapesRaw = generateAndAlignShapes(
      {
        active: { type: "custom", generator: () => activePoints },
        idle: { type: "custom", generator: () => idlePoints },
        team2: {
          type: "svg",
          svgPath: ABDULLAH_FACE_SVG,
          scale: 0.026 / scale,
          offsetX: -62.545,
          offsetY: -104.97,
          rasterize: false,
        }
      },
      "active"
    );

    const finalActiveColors = new Float32Array(shapesRaw.active.length * 3);
    const finalIdleColors = new Float32Array(shapesRaw.active.length * 3);
    const finalTeam2Colors = new Float32Array(shapesRaw.active.length * 3);

    for (let i = 0; i < shapesRaw.active.length; i++) {
      const p = shapesRaw.active[i];
      const isV = p.x > -0.6 && p.x < 0.6;

      finalActiveColors[i * 3] = isV ? 0.9 : 0.13;
      finalActiveColors[i * 3 + 1] = isV ? 0.21 : 0.77;
      finalActiveColors[i * 3 + 2] = isV ? 0.21 : 0.37;

      finalIdleColors[i * 3] = isV ? 0.9 : 0.63;
      finalIdleColors[i * 3 + 1] = isV ? 0.21 : 0.63;
      finalIdleColors[i * 3 + 2] = isV ? 0.21 : 0.66;

      finalTeam2Colors[i * 3] = 0.13;
      finalTeam2Colors[i * 3 + 1] = 0.77;
      finalTeam2Colors[i * 3 + 2] = 0.37;
    }

    return {
      shapes: shapesRaw,
      colors: {
        active: finalActiveColors,
        idle: finalIdleColors,
        team2: finalTeam2Colors,
      }
    };
  }, [scale]);

  const eyeShapes = useMemo(() => {
    const idle = [...makeEyeCluster(-0.35, 1.1, 140), ...makeEyeCluster(0.35, 1.1, 140)];
    const active = [...makeEyeCluster(-0.43, 1.08, 140), ...makeEyeCluster(0.43, 1.08, 140)];
    return generateAndAlignShapes({
      active: { type: "custom", generator: () => active },
      idle: { type: "custom", generator: () => idle },
    }, "active");
  }, []);

  return (
    <group scale={[scale, scale, scale]}>
      {/* Unified Particle System (Face -> Fluid -> AR V EX) */}
      <GPUShapeMorpher
        ref={vRef}
        shapes={baseData.shapes}
        vertexColors={baseData.colors}
        primaryShapeKey="active"
        activeShape={activated ? "active" : (isInFooterZone ? "idle" : "team2")}
        particleSize={0.062}
        particleOpacity={isInFooterZone ? 0.9 : 0.0}
        morphDuration={1.9}
        entryDuration={0.01}
        idleSpeed={0.8}
        idleAmplitude={0.012}
        mouseRadius={0.65}
        mouseForce={0.25}
        springBase={0.018}
        springGrowth={0.07}
        damping={0.86}
        fluidIdle={true}
        fluidGravity={0.008}
        fluidRestitution={0.08}
        fluidFriction={0.06}
        fluidSubsteps={3}
        fluidDamping={0.985}
        fluidCollisionDistance={0.11}
      />

      {/* 3. Eyes: red (high) → green (happy) */}
      <GPUShapeMorpher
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
