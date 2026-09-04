"use client";
import { useRef, useMemo, useEffect, useState, useCallback } from "react";
import { Canvas, useFrame, useThree, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import FluidSimulation from "./FluidSimulation";
import { SITE_CONFIG } from "@/config/site";
import ShapeMorpher from "./particles/ShapeMorpher";
import GPUShapeMorpher from "./particles/gpu/GPUShapeMorpher";
import {
  generateAndAlignShapes,
  generateFilledSVGPoints,
} from "./particles/generators";
import { Point3D } from "./particles/types";
import {
  AetherApp,
  WayvoraApp,
  NeuralApp,
  ExaminateApp,
  VortexApp,
  RebookdApp,
  WeatherApp,
  CameraApp,
  WallpaperApp,
  BrowserApp,
  MusicApp,
  PhoneDialerApp,
  MessagesApp,
  NotesApp,
} from "./PhoneApps";
import ScreenShaderOverlay from "./ScreenShaderOverlay";
import FluidDevMenu from "./FluidDevMenu";
import { getParallaxState } from "@/utils/parallaxInput";
import { isMobilePhone } from "@/hooks/useIsMobilePhone";

const iconShapesCache = new Map<string, any>();

function InteractiveSocialLink({
  svgPath,
  viewBoxSize = 24,
  position,
  url,
  activated,
  footerProgressRef,
}: {
  svgPath: string;
  viewBoxSize?: number;
  position: readonly [number, number, number];
  url: string;
  activated: boolean;
  footerProgressRef?: React.MutableRefObject<number>;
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
    const centerOfMass = iconPoints.reduce(
      (acc, p) => ({
        x: acc.x + p.x / iconPoints.length,
        y: acc.y + p.y / iconPoints.length,
      }),
      { x: 0, y: 0 },
    );
    // Sort radially from center outward for explosive, symmetrical assembly
    iconPoints.sort((a, b) => {
      const distA = Math.hypot(a.x - centerOfMass.x, a.y - centerOfMass.y);
      const distB = Math.hypot(b.x - centerOfMass.x, b.y - centerOfMass.y);
      return distA - distB;
    });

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

    // Idle points: Scattered across floor dust in 3D, matching ARVEX letter floor dust
    const idlePoints = iconPoints.map((p, i) => ({
      x: p.x * 2.2 + Math.sin(i * 1.7) * 1.5 - position[0],
      y: -1.35 + Math.cos(i * 2.3) * 0.15 - position[1],
      z: Math.sin(i * 3.1) * 0.2 - position[2],
    }));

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
  }, [svgPath, viewBoxSize, position]);

  const hoverProgress = useRef(0);

  useFrame((_, delta) => {
    const targetHover = hovered ? 1 : 0;
    hoverProgress.current = THREE.MathUtils.lerp(
      hoverProgress.current,
      targetHover,
      Math.min(1, delta * 8.0),
    );

    const fProgress = footerProgressRef ? footerProgressRef.current : 1.0;

    if (morphRef.current) {
      const pts = morphRef.current.children[0] as THREE.Points;
      if (pts?.material) {
        const mat = pts.material as THREE.PointsMaterial;
        if (activated && fProgress > 0.05) {
          mat.color.setRGB(0.04, 0.04, 0.05); // Match the dark/black particles in footer
          // Fast, responsive fade out as soon as you scroll up from bottom:
          const fadeOpacity = Math.min(
            1.0,
            Math.max(0.0, (fProgress - 0.82) / 0.18),
          );
          mat.opacity = 0.95 * fadeOpacity;
        } else {
          mat.opacity = 0.0;
        }
      }
      if (activated) {
        const scaleVal = THREE.MathUtils.lerp(2.2, 2.5, hoverProgress.current);
        morphRef.current.scale.setScalar(scaleVal);
      } else {
        morphRef.current.scale.setScalar(1.0);
      }
    }
  });

  const { viewport } = useThree();
  const socialScaleFactor = Math.max(
    0.45,
    Math.min(1.0, viewport.width / 12 / 1.15),
  );
  const responsiveSocialSize = 0.038 * socialScaleFactor;

  return (
    <group position={position as any}>
      <ShapeMorpher
        ref={morphRef}
        shapes={shapes as any}
        primaryShapeKey="active"
        activeShape={activated ? "active" : "idle"}
        particleColor="#0a0a0c"
        particleSize={responsiveSocialSize}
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
    </group>
  );
}

interface ParticleTextProps {
  loading: boolean;
  position?: [number, number, number];
  scaleMultiplier?: number;
  densitySpacing?: number;
  particleSize?: number;
  particleColor?: string;
  idleSpeed?: number;
  idleAmplitude?: number;
  mouseRadius?: number;
  mouseForce?: number;
  springBase?: number;
  springGrowth?: number;
  damping?: number;
}

const IBRAHIM_FACE_SVG = `<svg viewBox="0 0 455.12 545.89">
  <path class="cls-2" d="M130.07,204.01l-4.41.31s-6.99-11.77-12.87-9.87c0,0-7.84.43-6.37,8.46l-.18,14.16s2.76,3.31,4.41,11.28c0,0-2.29,21.15,5.15,33.77l.23,11.6s2.14,11.72,16.22,12.51c0,0,6.93,42.31,13.77,47.26v29.26s3.78,20.76,7.55,26.19c0,0,29.25,33.6,39.04,36.05l31.81,21.7,17.62,1.63,7.16-1.77s57.66-39.82,63.09-52.23c0,0,7.76-6.72,9.57-34.13l1.55-17.07s17.58-18.88,16.81-56.63c0,0,10.31,5.1,14.82-.08,0,0,6.62-2.55,8.19-12.87v-8.08s5.85-10.91,4.93-19.08.1-18.47.1-18.47c0,0-.34-4.95-.99-8.4s2.73.81.99-11.85c0,0,.2-12.12-11.33-11.69l-8.19,7.86-3.77.32s8.95-40.7,7.36-67.44.89-32.93-18.94-53.65c0,0-10.09-27.97-23.55-28.68,0,0-27.27-22.31-49.75-15.58l-8.14-4.07-38.77-1.06s.18,1.77-27.27,9.03c0,0-51.88,23.02-53.65,52.94,0,0-17,18.24-10.27,48.69,0,0,5.05,57.58,8.1,59.69Z"/>
  <path class="cls-6" d="M.5,455.14v90.25h165.53l-30.15-126.9s-5.95-28.29,4.47-49.87c0,0-8.94,7.49-11.61,18.06,0,0-19.6,17.6-23.86,17.26L.5,455.14h0"/>
  <polygon class="cls-5" points="89.51 411.47 62.87 467.33 93.97 484.35 55.01 508.74 69.74 545.39 166.03 545.39 140.36 437.32 89.51 411.47"/>
  <path class="cls-6" d="M254.2,204.27l-1.17-10.62s71.57-8.53,78.98,13.17c0,0-1.17,4.19-6.05,3.29,0,0-15.02-9.58-29.64-6.73l-33.93,3.59s-5.85-.45-8.19-2.69Z"/>
  <path class="cls-5" d="M195.6,329.32s26.89-18.01,36.53-10.65c0,0,4.05,2.34,7.79-.1,0,0,8.49-9.04,36.89,10.76,0,0-24.21,22.3-39.32,18.41,0,0-5.8,1.78-17.05.46,0,0-19.79-8.49-24.83-18.86Z"/>
  <polygon class="cls-1" points="197.13 329.79 274.39 330.52 274.39 329.57 197.13 328.96 197.13 329.79"/>
  <path class="cls-4" d="M229.82,286.45s-4.25-7.31-7.04-2.66c0,0-4.78.4-5.98-5.71,0,0,3.59-17.4,7.97-22.05,0,0,2.52-18.92,1.99-21.09,0,0,8.77-12.26,19.13-1.63,0,0,.66,21.7,4.12,24.4,0,0-.66,5.62,0,8.14,0,0,9.24,8.1,1.83,15.81l-1.32,1.4s-4.05-3.14-6.65-1.97c0,0-1.38,3.89-3.67,3.67,0,0-3.67,4.82-10.38,1.68Z"/>
  <path class="cls-1" d="M325.37,361.78s11.88,23.76,4.87,59.69l-14.01,122.13,138.76,1.79v-123.31s-70.84-21.93-79.37-27.41c0,0-9.4-4.68-22.94-5.74,0,0-12.92-8.07-27.31-27.16Z"/>
  <path class="cls-1" d="M342.49,240.98s.68,27.08-8.09,37.54l-30.29,39.37s-43.52-27.37-57.36-27.06c0,0-6.61,2.61-7.23,6.92,0,0-2.31,4.31,0,13.53,0,0,47.98,10.46,56.44,20.3,0,0-13.53,28.91-33.52,29.22,0,0-8.46.77-12.76-1.08,0,0,.15-2.46,3.08-2.31,0,0,4-4.61-3.23-6.46,0,0-22.14-4.31-29.99,3.08,0,0,1.54,3.84,5.69,4.92,0,0-10,4.46-15.07,8.77,0,0-23.53-15.38-32.14-29.53s0-2.31,0-2.31c0,0,38.6-26.14,50.59-22.76,0,0,9.36-11.42-.85-19.47,0,0-4.53-3.75-9.91,2.56,0,0-5.46,5.84-9.73,7.23,0,0-8.73-2.77-13.8,1.69,0,0-14.36,6.29-20.13,11.38l-4.93,1.76s-27.17-20.51-38.81-52.67l-2.15,1.69s11.59,82.69,47.23,113.84c0,0,26.45,23.09,29.58,22.19,0,0,16.95,14.58,29.87,14.37.86-.01,1.7-.09,2.52-.25,13.11-2.47,22.75.67,40.45-20.4,0,0,39.67-32.95,43.03-52.22,0,0,20.42-37.43,21.53-74.41l1.64-29.74-1.65.31Z"/>
  <path class="cls-6" d="M362.35,390.36s41.07,31.29,45.07,49.72l-25.73,18.25,38.94,26.43-21.39,59.91h-82.23l16.17-151.53-5.56-25.64s24.09,23.86,32.91,22.49"/>
  <path class="cls-1" d="M130.07,204.01c.03-.29,15.75-18.54,16.44-27.44,0,0,4.44-1.82,5.09-8.77-8.42-21.86-4.09-32.92-1.18-37.8,5.72-9.6,16.63-13.16,94.15-15.62,45.66-1.45,56.88-.68,65.81,8.48,12.91,13.25,11.6,34.4,10.14,44.94,6.57,14.7,13.14,29.4,19.72,44.1,0,0,20.13-76.56,7.72-109.13l-15.94-16.98s-8.68-27.58-17.57-26.36c0,0-24.46-21.35-54.37-20.64,0,0-38.14-11.17-51.96-.02,0,0-24.99-1.18-63.69,32.42,0,0-11.89,12.87-10.72,26.14,0,0-16.33,10.1-10.93,43.12l7.29,63.55Z"/>
  <path class="cls-7" d="M257.19,224.63s24.28-28.36,53.19-1.67c0,0-10.93,7.97-24.46,4.82,0,0-12.36-4.41-18.27-3.3l-6.16.62-4.31-.47Z"/>
  <path class="cls-3" d="M211.64,223.88s-13.87-14.16-26.2-12.36c0,0-18.27.25-24.88,12.36,0,0,13.02,8.5,21.87,4.64,0,0,20.29-6.38,29.2-4.64Z"/>
  <path class="cls-3" d="M210.21,209.32c.93-1.65,1.87-3.31,2.8-4.96.56-3.65-.24-5.24-1.09-6.01-1.13-1.02-2.35-.63-4.56-1.51-2.3-.92-3.14-2.21-4.62-3.44-3.75-3.13-8.63-3.43-14.94-3.83-3.3-.21-3.92.11-7.57-.29-3.63-.4-5.24-.95-7.23-1.26-2.93-.44-7.22-.42-12.92,1.85-2.39.49-5.89,1.51-9.63,3.74-4.22,2.51-6.98,5.5-8.56,7.52-.26.79-1.48,4.69.63,8.26.69,1.17,1.55,1.98,2.26,2.53,3.36-1.68,7.69-3.45,12.91-4.66,8.95-2.08,16.67-1.62,21.76-.87,4.82-.23,10.42-.17,16.61.49,5.27.56,10.02,1.45,14.16,2.46Z"/>
</svg>`;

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

// 1. Particle Text System aligning with the site design
const ParticleText = ({
  loading,
  position = SITE_CONFIG.three.position,
  scaleMultiplier = SITE_CONFIG.three.scaleMultiplier,
  densitySpacing = SITE_CONFIG.three.densitySpacing,
  particleSize = SITE_CONFIG.three.particleSize,
  particleColor = SITE_CONFIG.three.particleColor,
  idleSpeed = SITE_CONFIG.three.idleSpeed,
  idleAmplitude = SITE_CONFIG.three.idleAmplitude,
  mouseRadius = SITE_CONFIG.three.mouseRadius,
  mouseForce = SITE_CONFIG.three.mouseForce,
  springBase = SITE_CONFIG.three.springBase,
  springGrowth = SITE_CONFIG.three.springGrowth,
  damping = SITE_CONFIG.three.damping,
}: ParticleTextProps) => {
  const parentGroupRef = useRef<THREE.Group>(null);
  const groupRef = useRef<THREE.Group>(null);
  const { viewport } = useThree();

  const scrollProgress = useRef(0);
  const darkProgressRef = useRef(0);
  const particlesHiddenRef = useRef(false);

  const [isTeamMode, setIsTeamMode] = useState(false);
  const isTeamModeRef = useRef(false);
  const [teamActiveShape, setTeamActiveShape] = useState<string>("abdullah");
  const teamActiveShapeRef = useRef("abdullah");
  const [teamOpacity, setTeamOpacity] = useState(0.0);
  const inFooterRef = useRef(false);
  const footerContactActiveRef = useRef(false);

  const teamYOffsetRef = useRef(0.0);
  const teamYRef = useRef(0.0);
  const teamXRef = useRef(-0.9);
  const teamOpacityTargetRef = useRef(0.0);
  const teamOpacityRef = useRef(0.0);
  const teamScatterRef = useRef(0.0);
  const teamScatterTargetRef = useRef(0.0);
  const teamFooterColorRef = useRef(0.0);
  const footerProgressRef = useRef(0.0);
  const springDampingRef = useRef(8.5);
  const teamMouseXRef = useRef(0.0);
  const teamMouseYRef = useRef(0.0);

  useEffect(() => {
    const handleFooterContactClick = (e: Event) => {
      const active = Boolean((e as CustomEvent).detail);
      footerContactActiveRef.current = active;
      setFooterContactActive(active);
    };
    const handleDarkProgress = (e: Event) => {
      darkProgressRef.current = (e as CustomEvent).detail;
    };
    const handleParticlesHidden = (e: Event) => {
      particlesHiddenRef.current = (e as CustomEvent).detail;
    };
    const handleFooterProgress = (e: Event) => {
      footerProgressRef.current = (e as CustomEvent).detail;
    };
    const handleTeamParticles = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) {
        if (detail.active) {
          const isMobile =
            typeof window !== "undefined" ? window.innerWidth < 900 : false;
          const initialY = isMobile
            ? detail.yOffset !== undefined && detail.yOffset !== 0
              ? detail.yOffset
              : 0.45
            : detail.yOffset || 0;
          if (!isTeamModeRef.current && !inFooterRef.current) {
            teamXRef.current = isMobile ? 0.0 : -1.45;
            teamYRef.current = initialY;
          }
          if (
            detail.scatterProgress !== undefined &&
            detail.scatterProgress >= 0
          ) {
            teamScatterRef.current = detail.scatterProgress;
            teamScatterTargetRef.current = detail.scatterProgress;
          }
          if (detail.opacity !== undefined) {
            teamOpacityRef.current = detail.opacity;
            teamOpacityTargetRef.current = detail.opacity;
          }
        }
        setIsTeamMode(detail.active);
        isTeamModeRef.current = detail.active;
        if (detail.shape) {
          teamActiveShapeRef.current = detail.shape;
          setTeamActiveShape(detail.shape);
        }
        if (detail.opacity !== undefined) {
          setTeamOpacity(detail.opacity);
          teamOpacityTargetRef.current = detail.opacity;
        }
        if (detail.yOffset !== undefined) {
          teamYOffsetRef.current = detail.yOffset;
        }
        if (
          detail.scatterProgress !== undefined &&
          detail.scatterProgress >= 0
        ) {
          teamScatterTargetRef.current = detail.scatterProgress;
        }
      }
    };
    const handleInFooter = (e: Event) => {
      const detail = Boolean((e as CustomEvent).detail);
      inFooterRef.current = detail;
      if (detail) {
        isTeamModeRef.current = false;
        setIsTeamMode(false);
      }
    };
    window.addEventListener("dark-progress", handleDarkProgress);
    window.addEventListener("particles-hidden", handleParticlesHidden);
    window.addEventListener("team-particles", handleTeamParticles);
    window.addEventListener("footer-contact-click", handleFooterContactClick);
    window.addEventListener("in-footer", handleInFooter);
    window.addEventListener("footer-progress", handleFooterProgress);
    return () => {
      window.removeEventListener("dark-progress", handleDarkProgress);
      window.removeEventListener("particles-hidden", handleParticlesHidden);
      window.removeEventListener("team-particles", handleTeamParticles);
      window.removeEventListener(
        "footer-contact-click",
        handleFooterContactClick,
      );
      window.removeEventListener("in-footer", handleInFooter);
      window.removeEventListener("footer-progress", handleFooterProgress);
    };
  }, []);

  const [rasterize, setRasterize] = useState(false);
  const [footerContactActive, setFooterContactActive] = useState(false);
  const isFirstRender = useRef(true);

  // 1. Initialize shapes state with base shapes (arvex, dispersed, line) generated synchronously
  const [shapes, setShapes] = useState<Record<string, Point3D[]>>(() => {
    return generateAndAlignShapes(
      {
        arvex: {
          type: "text",
          text: SITE_CONFIG.brandName,
          fontSize: "120px",
          font: "'Inter Custom', sans-serif",
          spacing: densitySpacing,
          scale: 0.015,
        },
        dispersed: {
          type: "random-box",
          sizeX: 4.0,
          sizeY: 0.4,
          sizeZ: 0.3,
          centerX: 8.0,
          centerY: SITE_CONFIG.three.cardCenterY3D,
        },
        line: {
          type: "random-line",
          rangeX: [-4.0, 4.0],
          rangeY: [
            SITE_CONFIG.three.cardCenterY3D - 0.2,
            SITE_CONFIG.three.cardCenterY3D + 0.2,
          ],
          rangeZ: [-0.15, 0.15],
        },
      },
      "arvex",
    );
  });

  useEffect(() => {
    const handleToggleRasterizer = (e: Event) => {
      const mode = (e as CustomEvent).detail;
      setRasterize(mode);
    };
    window.addEventListener("toggle-rasterizer", handleToggleRasterizer);
    return () => {
      window.removeEventListener("toggle-rasterizer", handleToggleRasterizer);
    };
  }, []);

  useEffect(() => {
    const generateAll = async () => {
      window.dispatchEvent(new CustomEvent("loading-progress", { detail: 20 }));

      if (typeof document !== "undefined" && document.fonts?.ready) {
        try {
          await document.fonts.ready;
        } catch (_) {}
      }

      setTimeout(() => {
        const allShapes = generateAndAlignShapes(
          {
            arvex: {
              type: "text",
              text: SITE_CONFIG.brandName,
              fontSize: "120px",
              font: "'Inter Custom', sans-serif",
              spacing: densitySpacing,
              scale: 0.015,
            },
            dispersed: {
              type: "random-box",
              sizeX: 4.0,
              sizeY: 0.4,
              sizeZ: 0.3,
              centerX: 8.0,
              centerY: SITE_CONFIG.three.cardCenterY3D,
            },
            line: {
              type: "random-line",
              rangeX: [-4.0, 4.0],
              rangeY: [
                SITE_CONFIG.three.cardCenterY3D - 0.2,
                SITE_CONFIG.three.cardCenterY3D + 0.2,
              ],
              rangeZ: [-0.15, 0.15],
            },
            team1: {
              type: "svg",
              svgPath: IBRAHIM_FACE_SVG,
              scale: 0.01,
              offsetX: -227.56,
              offsetY: -272.95,
              rasterize: false,
            },
            team2: {
              type: "svg",
              svgPath: ABDULLAH_FACE_SVG,
              scale: 0.026,
              offsetX: -62.545,
              offsetY: -104.97,
              rasterize: false,
            },
            idle: {
              type: "custom",
              generator: () => {
                const pts: Point3D[] = [];
                const isMobile =
                  typeof window !== "undefined"
                    ? window.innerWidth < 900
                    : false;
                const widthRange = isMobile ? 6.5 : 7.5;
                const heightRange = isMobile ? 1.3 : 0.6;
                const baseCenterY = isMobile ? -1.65 : -1.35;
                for (let i = 0; i < 3426; i++) {
                  pts.push({
                    x: (Math.random() - 0.5) * widthRange,
                    y: baseCenterY + (Math.random() - 0.5) * heightRange,
                    z: (Math.random() - 0.5) * 0.3,
                  });
                }
                return pts;
              },
            },
          },
          "arvex",
        );
        window.dispatchEvent(
          new CustomEvent("loading-progress", { detail: 85 }),
        );
        setShapes(allShapes);

        requestAnimationFrame(() => {
          window.dispatchEvent(
            new CustomEvent("loading-progress", { detail: 100 }),
          );
          window.dispatchEvent(new CustomEvent("canvas-ready"));
        });
      }, 50);
    };

    window.dispatchEvent(new CustomEvent("loading-progress", { detail: 10 }));
    generateAll();
  }, [densitySpacing, rasterize]);

  // Responsive scale factor for the logo
  const logoScale = Math.min(1.2, viewport.width / 12) * scaleMultiplier;

  // Responsive particle size: dynamically scales with viewport width so mobile particles match desktop delicacy
  const viewportScaleFactor = Math.max(
    0.42,
    Math.min(1.0, viewport.width / 12 / 1.15),
  );
  const responsiveParticleSize = particleSize * viewportScaleFactor;

  const [inFooterState, setInFooterState] = useState(false);

  // High-performance scroll/timeline segment resolver called inside useFrame of the child
  const getSegment = useCallback(() => {
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const pinRange = vh * (SITE_CONFIG.hero.pinDurationPercent / 100);

    // Progressive top-to-bottom breakdown when scrolling up from footer contact mode to team face:
    if (inFooterRef.current && isTeamModeRef.current) {
      const fp = footerProgressRef.current;
      const u = Math.min(1.0, Math.max(0.0, (fp - 0.25) / 0.75));
      return {
        from: "arvex",
        to: "team2",
        progress: 1.0 - u,
        breakdownAxis: 1.0, // Top-to-bottom!
      };
    }

    if (isTeamModeRef.current || inFooterRef.current) return null as any;
    const targetProgress = Math.min(1.0, Math.max(0.0, scrollY / pinRange));
    scrollProgress.current = THREE.MathUtils.lerp(
      scrollProgress.current,
      targetProgress,
      0.08,
    );
    const sProgress = scrollProgress.current;

    if (sProgress < 0.99) {
      return {
        from: "arvex",
        to: "dispersed",
        progress: sProgress,
        applyCurves: true,
      };
    } else {
      const worksProgress = Math.min(
        1.0,
        Math.max(0.0, (scrollY - pinRange) / vh),
      );
      return {
        from: "dispersed",
        to: "line",
        progress: Math.min(1.0, worksProgress / 0.4),
      };
    }
  }, [isTeamMode]);

  useFrame((state) => {
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;

    const docHeight =
      typeof window !== "undefined"
        ? document.documentElement.scrollHeight
        : 999999;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const maxScroll = docHeight - vh;

    const inFooter = inFooterRef.current;

    const pinRange = vh * (SITE_CONFIG.hero.pinDurationPercent / 100);
    const targetProgress = Math.min(1.0, Math.max(0.0, scrollY / pinRange));

    // Ensure particlesHidden is un-set when scrolling back up near top landing section
    if (scrollY < pinRange + 200) {
      if (particlesHiddenRef.current) {
        particlesHiddenRef.current = false;
      }
    }

    // Smooth lerping of scroll progress for group transforms
    const sProgress = THREE.MathUtils.lerp(
      scrollProgress.current,
      targetProgress,
      0.08,
    );

    const isMobile =
      typeof window !== "undefined" ? window.innerWidth < 900 : false;

    const [logoX, logoY, logoZ] = position;
    const currentY = isMobile
      ? logoY
      : THREE.MathUtils.lerp(logoY, logoY, sProgress);
    const currentScale = logoScale * THREE.MathUtils.lerp(1.0, 0.85, sProgress);

    const darkProgress = darkProgressRef.current;

    // Smooth lerping of team mode transforms

    const finalBaseX = isMobile ? 0.0 : -1.45;
    const fp = footerProgressRef.current;

    const baseTeamY = isMobile ? 0.45 : 0;
    const contactY = isMobile ? 0.15 : 0;
    const u =
      inFooter && isTeamMode
        ? Math.min(1.0, Math.max(0.0, (fp - 0.25) / 0.75))
        : 1.0;

    let targetY = 0;
    if (isTeamMode || inFooter) {
      if (teamYOffsetRef.current !== 0) {
        targetY = teamYOffsetRef.current;
      } else if (inFooter && isTeamMode && footerContactActive) {
        targetY = THREE.MathUtils.lerp(baseTeamY, contactY, u);
      } else if (inFooter && isTeamMode && !footerContactActive) {
        const scatterStart = isMobile ? 0.0 : 0.25;
        const scatterEnd = isMobile ? 0.45 : 0.75;
        const scatterRange = scatterEnd - scatterStart;
        const slideProgress = Math.min(
          1.0,
          Math.max(0.0, (fp - scatterStart) / scatterRange),
        );
        targetY = THREE.MathUtils.lerp(
          baseTeamY,
          isMobile ? -0.7 : -0.4,
          slideProgress,
        );
      } else if (isMobile) {
        targetY = isTeamMode ? 0.45 : footerContactActive ? 0.15 : -0.7;
      } else {
        targetY = inFooter && !footerContactActive ? -0.4 : 0;
      }
    }

    const targetX = inFooter
      ? footerContactActive
        ? isTeamMode
          ? THREE.MathUtils.lerp(finalBaseX, 0, u)
          : 0
        : finalBaseX
      : isTeamMode
        ? finalBaseX
        : -darkProgress * 6.0;

    const targetOpacity = isTeamMode || inFooter ? 0.95 : 0;

    // Particle scattering logic
    let targetScatter = 0.0;
    if (isTeamMode) {
      targetScatter = teamScatterTargetRef.current;
      if (inFooter && !footerContactActive) {
        const scatterStart = isMobile ? 0.0 : 0.25;
        const scatterEnd = isMobile ? 0.45 : 0.75;
        const scatterRange = scatterEnd - scatterStart;
        const slideProgress = Math.min(
          1.0,
          Math.max(0.0, (fp - scatterStart) / scatterRange),
        );
        targetScatter = Math.max(targetScatter, slideProgress);
      }
    }
    const targetFooterColor = inFooter ? 1.0 : 0.0;

    // Only in contact mode upward transition: use moderate damping (12.0) to prevent spring bounce
    // Everywhere else: use standard responsive damping (8.5) to keep all original effects punchy
    springDampingRef.current = inFooter && isTeamMode ? 12.0 : 8.5;

    const parallax = getParallaxState();
    const isMobileDevice = isMobilePhone();
    const rawMx = isMobileDevice
      ? parallax.isGyroActive
        ? parallax.x
        : 0
      : parallax.x;
    const rawMy = isMobileDevice
      ? parallax.isGyroActive
        ? parallax.y
        : 0
      : parallax.y;
    // Disable parallax rotation and offsets when in the footer
    const targetMouseX = (isTeamMode || inFooter) && !inFooter ? rawMx : 0;
    const targetMouseY = (isTeamMode || inFooter) && !inFooter ? rawMy : 0;
    teamMouseXRef.current = THREE.MathUtils.lerp(
      teamMouseXRef.current,
      targetMouseX,
      0.05,
    );
    teamMouseYRef.current = THREE.MathUtils.lerp(
      teamMouseYRef.current,
      targetMouseY,
      0.05,
    );

    const tmx = teamMouseXRef.current;
    const tmy = teamMouseYRef.current;

    const lerpSpeed = isMobile ? 0.35 : 0.2;
    teamYRef.current = THREE.MathUtils.lerp(
      teamYRef.current,
      targetY,
      lerpSpeed,
    );
    teamXRef.current = THREE.MathUtils.lerp(
      teamXRef.current,
      targetX,
      lerpSpeed,
    );
    teamOpacityRef.current = THREE.MathUtils.lerp(
      teamOpacityRef.current,
      targetOpacity,
      lerpSpeed,
    );
    teamScatterRef.current = THREE.MathUtils.lerp(
      teamScatterRef.current,
      targetScatter,
      lerpSpeed,
    );
    teamFooterColorRef.current = THREE.MathUtils.lerp(
      teamFooterColorRef.current,
      targetFooterColor,
      0.35,
    );

    if (parentGroupRef.current && groupRef.current) {
      if (isTeamMode || inFooter || teamOpacityRef.current > 0.005) {
        parentGroupRef.current.position.y = teamYRef.current + tmy * 0.35;
        parentGroupRef.current.position.x = teamXRef.current + tmx * 0.45;
        parentGroupRef.current.rotation.y = tmx * 0.28;
        parentGroupRef.current.rotation.x = -tmy * 0.18;
        const mobileScaleFactor =
          typeof window !== "undefined"
            ? Math.min(1.0, Math.max(0.18, (window.innerWidth / 900) * 0.4))
            : 1.0;
        const targetScale = inFooter
          ? footerContactActive
            ? isMobile
              ? 0.32
              : 0.7
            : isMobile
              ? 0.62
              : 0.7
          : isTeamMode
            ? isMobile
              ? 0.58
              : 0.7
            : 0.7;
        parentGroupRef.current.scale.setScalar(targetScale);

        const pointsMesh = groupRef.current.children[0] as THREE.Points;
        if (pointsMesh) {
          const material = pointsMesh.material as any;
          const fc = teamFooterColorRef.current;

          if (material.uniforms) {
            if (material.uniforms.u_color) {
              material.uniforms.u_color.value.r = THREE.MathUtils.lerp(
                1.0,
                0.04,
                fc,
              );
              material.uniforms.u_color.value.g = THREE.MathUtils.lerp(
                1.0,
                0.04,
                fc,
              );
              material.uniforms.u_color.value.b = THREE.MathUtils.lerp(
                1.0,
                0.05,
                fc,
              );
            }
            if (material.uniforms.u_opacity) {
              material.uniforms.u_opacity.value = teamOpacityRef.current;
            }
          } else {
            material.color.r = THREE.MathUtils.lerp(1.0, 0.04, fc);
            material.color.g = THREE.MathUtils.lerp(1.0, 0.04, fc);
            material.color.b = THREE.MathUtils.lerp(1.0, 0.05, fc);
            material.opacity = teamOpacityRef.current;
          }
        }
      } else {
        // Hero ARVEX 3D Parallax: Distinct calibration for Desktop vs Mobile/Gyroscope
        const isGyro = parallax.isGyroActive;
        const maxTiltY = isGyro ? 0.09 : 0.22;
        const maxTiltX = isGyro ? 0.2 : 0.16;
        const maxTransX = isGyro ? 0.05 : 0.35; // Constrained horizontally on mobile so letters never clip screen edges
        const maxTransY = isGyro ? 0.32 : 0.22; // Ample vertical travel on mobile since screens are tall

        const heroTiltY = rawMx * maxTiltY;
        const heroTiltX = -rawMy * maxTiltX;
        const heroTransX = rawMx * maxTransX;
        const heroTransY = rawMy * maxTransY;
        const heroInfluence = Math.max(0.0, 1.0 - sProgress);

        parentGroupRef.current.rotation.x = THREE.MathUtils.lerp(
          parentGroupRef.current.rotation.x,
          heroTiltX * heroInfluence,
          0.1,
        );
        parentGroupRef.current.rotation.y = THREE.MathUtils.lerp(
          parentGroupRef.current.rotation.y,
          heroTiltY * heroInfluence,
          0.1,
        );
        parentGroupRef.current.position.y =
          currentY + heroTransY * heroInfluence;
        parentGroupRef.current.position.x =
          -darkProgress * 6.0 + heroTransX * heroInfluence;
        parentGroupRef.current.scale.setScalar(currentScale);

        const pointsMesh = groupRef.current.children[0] as THREE.Points;
        if (pointsMesh) {
          const material = pointsMesh.material as any;
          if (particlesHiddenRef.current) {
            if (material.uniforms) {
              if (material.uniforms.u_opacity)
                material.uniforms.u_opacity.value = 0;
            } else {
              material.opacity = 0;
            }
          } else {
            const lerpedColor = new THREE.Color().setRGB(
              THREE.MathUtils.lerp(0.039, 1.0, darkProgress),
              THREE.MathUtils.lerp(0.039, 1.0, darkProgress),
              THREE.MathUtils.lerp(0.047, 1.0, darkProgress),
            );
            const lerpedOpacity =
              0.95 * (1.0 - sProgress) * (1.0 - darkProgress);

            if (material.uniforms) {
              if (material.uniforms.u_color)
                material.uniforms.u_color.value.copy(lerpedColor);
              if (material.uniforms.u_opacity)
                material.uniforms.u_opacity.value = lerpedOpacity;
            } else {
              material.color.copy(lerpedColor);
              material.opacity = lerpedOpacity;
            }
          }
        }
      }
    }

    if (
      (footerContactActive || (inFooter && isTeamMode)) &&
      parentGroupRef.current
    ) {
      parentGroupRef.current.updateMatrixWorld();
      const tempV = new THREE.Vector3();
      const localPositions = [
        [-3.0, 1.8, 0],
        [-1.0, 1.8, 0],
        [1.0, 1.8, 0],
        [3.0, 1.8, 0],
      ];
      const projected = localPositions.map((pos) => {
        tempV.set(pos[0], pos[1], pos[2]);
        tempV.applyMatrix4(parentGroupRef.current!.matrixWorld);
        tempV.project(state.camera);
        return {
          x: (tempV.x * 0.5 + 0.5) * 100,
          y: (1.0 - (tempV.y * 0.5 + 0.5)) * 100,
        };
      });
      window.dispatchEvent(
        new CustomEvent("social-links-positions", { detail: projected }),
      );
    }
  });

  const getActiveShape = useCallback(() => {
    if (
      inFooterRef.current &&
      isTeamModeRef.current &&
      footerContactActiveRef.current
    ) {
      return undefined;
    }

    if (
      inFooterRef.current &&
      isTeamModeRef.current &&
      !footerContactActiveRef.current
    ) {
      const fp = footerProgressRef.current;
      const isMobileDevice =
        isMobilePhone() ||
        (typeof window !== "undefined" && window.innerWidth < 900);
      const endThresh = isMobileDevice ? 0.45 : 0.75;
      if (fp >= endThresh) return "idle";
      return teamActiveShapeRef.current || "team2";
    }

    if (footerContactActiveRef.current) return "arvex";
    if (inFooterRef.current) return "idle";
    if (isTeamModeRef.current) return teamActiveShapeRef.current || "team2";
    return undefined;
  }, []);

  return (
    <group ref={parentGroupRef} position={[position[0], 0, position[2]]}>
      <GPUShapeMorpher
        ref={groupRef}
        shapes={shapes}
        primaryShapeKey="arvex"
        getSegment={getSegment}
        getActiveShape={getActiveShape}
        scatterProgress={teamScatterRef}
        springDamping={springDampingRef}
        loading={loading}
        particleSize={responsiveParticleSize}
        particleColor={particleColor}
        idleSpeed={idleSpeed}
        idleAmplitude={idleAmplitude}
        mouseRadius={mouseRadius}
        mouseForce={mouseForce}
        springBase={springBase}
        springGrowth={springGrowth}
        damping={damping}
        fluidIdle={false}
        fluidFloorY={-5.0}
        fluidGravity={0.008}
        fluidRestitution={0.08}
        fluidFriction={0.06}
        fluidSubsteps={3}
        fluidDamping={0.985}
        fluidCollisionDistance={0.11}
        useGlobalMouse={true}
      />
      <InteractiveSocialLink
        svgPath="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0h.003z"
        position={[-3.0, 1.8, 0]}
        url="https://linkedin.com"
        activated={footerContactActive}
        footerProgressRef={footerProgressRef}
      />
      <InteractiveSocialLink
        svgPath="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"
        position={[-1.0, 1.8, 0]}
        url="https://instagram.com"
        activated={footerContactActive}
        footerProgressRef={footerProgressRef}
      />
      <InteractiveSocialLink
        svgPath="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"
        position={[1.0, 1.8, 0]}
        url="mailto:arv3x@gmail.com"
        activated={footerContactActive}
        footerProgressRef={footerProgressRef}
      />
      <InteractiveSocialLink
        svgPath="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"
        position={[3.0, 1.8, 0]}
        url="tel:+9050000000"
        activated={footerContactActive}
        footerProgressRef={footerProgressRef}
      />
    </group>
  );
};

// ─── FLYWEIGHT PATTERN CACHE FOR STAR PARTICLES ───────────────────────────
const starParticleFlyweightCache = new Map<
  string,
  { x: number; y: number; z: number }[]
>();

const getStarParticleFlyweightData = (
  density: number,
  scale: number,
  count: number,
) => {
  const cacheKey = `${density}_${scale}_${count}`;
  if (starParticleFlyweightCache.has(cacheKey)) {
    return starParticleFlyweightCache.get(cacheKey)!;
  }

  const pathData =
    "M62.43,122.88h-1.98c0-16.15-6.04-30.27-18.11-42.34C30.27,68.47,16.16,62.43,0,62.43v-1.98 c16.16,0,30.27-6.04,42.34-18.14C54.41,30.21,60.45,16.1,60.45,0h1.98c0,16.15,6.04,30.27,18.11,42.34 c12.07,12.07,26.18,18.11,42.34,18.11v1.98c-16.15,0-30.27,6.04-42.34,18.11C68.47,92.61,62.43,106.72,62.43,122.88L62.43,122.88z";

  if (typeof document === "undefined") return [];

  const canvas = document.createElement("canvas");
  canvas.width = 200;
  canvas.height = 200;
  const ctx = canvas.getContext("2d");

  const svgPts: { x: number; y: number; z: number }[] = [];

  if (ctx) {
    ctx.fillStyle = "#000000";
    ctx.translate(38.56, 38.56);
    const path = new Path2D(pathData);
    ctx.fill(path);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;
    const width = imgData.width;
    const height = imgData.height;

    for (let y = 0; y < height; y += density) {
      for (let x = 0; x < width; x += density) {
        const idx = (Math.floor(y) * width + Math.floor(x)) * 4;
        const alpha = data[idx + 3];
        if (alpha > 128) {
          svgPts.push({
            x: (x - 100) * scale,
            y: -(y - 100) * scale,
            z: (Math.random() - 0.5) * 0.08,
          });
        }
      }
    }
  }

  if (svgPts.length === 0) {
    for (let i = 0; i < count; i++) {
      svgPts.push({ x: 0, y: 0, z: 0 });
    }
  }

  starParticleFlyweightCache.set(cacheKey, svgPts);
  return svgPts;
};

// 2. Star Particles
const StarParticles = ({
  offsetX = 0,
  offsetY = -0.9,
  scale = 0.0075,
  count = 1000,
  density = 1.5,
  particleSize = SITE_CONFIG.three.particleSize,
  particleColor = SITE_CONFIG.three.particleColor,
}: {
  offsetX?: number;
  offsetY?: number;
  scale?: number;
  count?: number;
  density?: number;
  particleSize?: number;
  particleColor?: string;
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const pointsRef = useRef<THREE.Points>(null);
  const { viewport } = useThree();
  const mouse = useRef({ x: -999, y: -999 });

  const scrollProgress = useRef(0);
  const darkProgressRef = useRef(0);
  const particlesHiddenRef = useRef(false);

  useEffect(() => {
    const handleDarkProgress = (e: Event) => {
      darkProgressRef.current = (e as CustomEvent).detail;
    };
    const handleParticlesHidden = (e: Event) => {
      particlesHiddenRef.current = (e as CustomEvent).detail;
    };
    window.addEventListener("dark-progress", handleDarkProgress);
    window.addEventListener("particles-hidden", handleParticlesHidden);
    return () => {
      window.removeEventListener("dark-progress", handleDarkProgress);
      window.removeEventListener("particles-hidden", handleParticlesHidden);
    };
  }, []);

  const pointsData = useMemo(() => {
    const svgPts = getStarParticleFlyweightData(density, scale, count);
    const positions = new Float32Array(count * 3);
    const targetPositions = new Float32Array(count * 3);
    const velocitiesX = new Float32Array(count);
    const velocitiesY = new Float32Array(count);
    const velocitiesZ = new Float32Array(count);

    const ptsLen = svgPts.length || 1;
    for (let i = 0; i < count; i++) {
      const pt = svgPts[Math.floor((i / count) * ptsLen)];
      const jitterX = (Math.random() - 0.5) * 0.015;
      const jitterY = (Math.random() - 0.5) * 0.015;
      const jitterZ = (Math.random() - 0.5) * 0.05;

      positions[i * 3] = pt.x + jitterX;
      positions[i * 3 + 1] = pt.y + jitterY;
      positions[i * 3 + 2] = pt.z + jitterZ;

      targetPositions[i * 3] = pt.x + jitterX;
      targetPositions[i * 3 + 1] = pt.y + jitterY;
      targetPositions[i * 3 + 2] = pt.z + jitterZ;
    }

    return {
      count,
      positions,
      targetPositions,
      velocitiesX,
      velocitiesY,
      velocitiesZ,
    };
  }, [scale, count, density]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const opacityRef = useRef(0);
  const scaleRef = useRef(0);
  const scrollRotationRef = useRef(0);
  const prevScrollYRef = useRef<number | null>(null);
  const scrollingFactorRef = useRef(0);

  useFrame((state) => {
    if (!groupRef.current || !pointsRef.current || !pointsData) return;

    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const pinRange = vh * (SITE_CONFIG.hero.pinDurationPercent / 100);
    const targetProgress = Math.min(1.0, Math.max(0.0, scrollY / pinRange));
    scrollProgress.current = THREE.MathUtils.lerp(
      scrollProgress.current,
      targetProgress,
      0.08,
    );

    const sProgress = scrollProgress.current;
    const darkProgress = darkProgressRef.current;
    const particlesHidden = particlesHiddenRef.current;

    // Show up initially a bit later (15% of viewport height scrolled past the hero pinRange)
    const active =
      scrollY >= pinRange + 0.15 * vh &&
      darkProgress < 0.02 &&
      !particlesHidden;

    // Expand out of their centers by lerping scale
    const targetScale = active ? 1.0 : 0.0;
    scaleRef.current = THREE.MathUtils.lerp(
      scaleRef.current,
      targetScale,
      0.06, // smooth, beautiful scaling speed
    );

    // Keep opacity transition but speed it up so scale is the primary visual cue
    const targetOpacity = active ? 0.85 : 0.0;
    opacityRef.current = THREE.MathUtils.lerp(
      opacityRef.current,
      targetOpacity,
      0.12,
    );

    const material = pointsRef.current.material as THREE.PointsMaterial;
    material.opacity = opacityRef.current;
    // Visible as long as scale is above 0.001
    pointsRef.current.visible = scaleRef.current > 0.001;

    // Lock position to camera horizontally, and apply offsets
    groupRef.current.position.x = state.camera.position.x + offsetX;
    groupRef.current.position.y = offsetY;

    const posAttr = pointsRef.current.geometry.attributes.position
      .array as Float32Array;
    const {
      count,
      positions,
      targetPositions,
      velocitiesX,
      velocitiesY,
      velocitiesZ,
    } = pointsData;

    // Scroll-based rotation dynamics
    if (prevScrollYRef.current === null) {
      prevScrollYRef.current = scrollY;
    }
    const scrollDelta = scrollY - prevScrollYRef.current;
    prevScrollYRef.current = scrollY;

    // Detect if actively scrolling and smoothly transition scrollingFactor
    const isScrollingTarget = Math.abs(scrollDelta) > 0.5 ? 1 : 0;
    scrollingFactorRef.current = THREE.MathUtils.lerp(
      scrollingFactorRef.current,
      isScrollingTarget,
      0.08,
    );

    const sign = offsetX < 0 ? -1 : 1;

    if (active) {
      // Rotate both star systems in the same direction based on scroll speed and direction
      scrollRotationRef.current += scrollDelta * 0.018;
      scrollRotationRef.current = scrollRotationRef.current % (Math.PI * 2);
    }

    // Combine scroll-based rotation with the idle back-and-forth oscillation
    const time = state.clock.getElapsedTime();
    const idleAngle = 0.45 * Math.sin(time * 0.85) * sign;
    const angle =
      scrollRotationRef.current + (1 - scrollingFactorRef.current) * idleAngle;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    // Apply rotation and scale directly to the mesh to prevent spring-lag-induced shrinking
    pointsRef.current.rotation.z = angle;
    pointsRef.current.scale.setScalar(scaleRef.current);

    // Transform mouse coordinates into the local (rotated) space of the points mesh
    const rawMouseX = (mouse.current.x * state.viewport.width) / 2 - offsetX;
    const rawMouseY = (mouse.current.y * state.viewport.height) / 2 - offsetY;
    const mouseX = rawMouseX * cosA + rawMouseY * sinA;
    const mouseY = -rawMouseX * sinA + rawMouseY * cosA;

    const repulsionRadiusSq = 0.6 * 0.6;
    const mouseForce = 0.3;
    const springConst = 0.03;
    const damping = 0.85;

    for (let i = 0; i < count; i++) {
      const tx = targetPositions[i * 3];
      const ty = targetPositions[i * 3 + 1];
      const tz = targetPositions[i * 3 + 2];

      let x = positions[i * 3];
      let y = positions[i * 3 + 1];
      let z = positions[i * 3 + 2];

      const dxMouse = x - mouseX;
      const dyMouse = y - mouseY;
      const distMouseSq = dxMouse * dxMouse + dyMouse * dyMouse;

      let ax = (tx - x) * springConst;
      let ay = (ty - y) * springConst;
      let az = (tz - z) * springConst;

      if (distMouseSq < repulsionRadiusSq) {
        const dist = Math.sqrt(distMouseSq);
        const force = (0.6 - dist) / 0.6;
        ax += (dxMouse / dist) * force * mouseForce;
        ay += (dyMouse / dist) * force * mouseForce;
        az += (Math.random() - 0.5) * force * (mouseForce * 0.45);
      }

      velocitiesX[i] = velocitiesX[i] * damping + ax;
      velocitiesY[i] = velocitiesY[i] * damping + ay;
      velocitiesZ[i] = velocitiesZ[i] * damping + az;

      x += velocitiesX[i];
      y += velocitiesY[i];
      z += velocitiesZ[i];

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      posAttr[i * 3] = x;
      posAttr[i * 3 + 1] = y;
      posAttr[i * 3 + 2] = z;
    }

    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  const particleTexture = useMemo(() => {
    if (typeof window === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
      gradient.addColorStop(0.3, "rgba(255, 255, 255, 0.8)");
      gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 32, 32);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);

  if (!pointsData) return null;

  return (
    <group ref={groupRef}>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[pointsData.positions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={particleSize}
          sizeAttenuation
          color={particleColor}
          transparent
          opacity={0}
          depthWrite={false}
          map={particleTexture || undefined}
          alphaTest={0.001}
        />
      </points>
    </group>
  );
};

// 3. Dynamic Scene Controller
const SceneController = () => {
  const { pointer } = useThree();
  const [isTeamMode, setIsTeamMode] = useState(false);

  useEffect(() => {
    const handleTeamParticles = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) {
        setIsTeamMode(detail.active);
      }
    };
    window.addEventListener("team-particles", handleTeamParticles);
    return () => {
      window.removeEventListener("team-particles", handleTeamParticles);
    };
  }, []);

  useFrame((state) => {
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;

    // Pin range matches Hero pinning duration (derived from config)
    const pinRange = vh * (SITE_CONFIG.hero.pinDurationPercent / 100);

    // Panning starts past pinRange (exactly when Hero unpins and Works pins)
    const panStart = pinRange;
    const scrollPastPan = Math.max(0, scrollY - panStart);

    // Panning should complete over the horizontal scroll phase (occupies the first 1.0 of the 1.5 units timeline, i.e. 2/3 of total duration)
    const worksDurationVh = SITE_CONFIG.works.scrollDurationPercent / 100;
    const panDurationVh = (1.0 / 1.5) * worksDurationVh;
    const clampedScrollPastPan = Math.min(panDurationVh * vh, scrollPastPan);

    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      0,
      0.1,
    );

    // Camera Y is now fixed at 0 since frames are horizontal!
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      0,
      0.1,
    );

    const parallax = getParallaxState();
    const isGyro = parallax.isGyroActive;
    const isMobileDevice = isMobilePhone();
    const targetRotX = isMobileDevice
      ? isGyro
        ? parallax.y * 0.035
        : 0
      : isGyro
        ? parallax.y * 0.035
        : pointer.y * 0.03;
    const targetRotY = isMobileDevice
      ? isGyro
        ? parallax.x * 0.015
        : 0
      : isGyro
        ? parallax.x * 0.015
        : pointer.x * 0.03;
    state.camera.rotation.x = THREE.MathUtils.lerp(
      state.camera.rotation.x,
      targetRotX,
      0.05,
    );
    state.camera.rotation.y = THREE.MathUtils.lerp(
      state.camera.rotation.y,
      targetRotY,
      0.05,
    );
  });
  return null;
};

const PhoneHTML = () => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const subpixelRef = useRef<HTMLDivElement>(null);
  const binaryOverlayRef = useRef<HTMLDivElement>(null);
  const bezelRef = useRef<HTMLDivElement>(null);
  const bezelHighlightRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const leftControlsRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);

  const appsProgressRef = useRef(0);
  const darkProgressRef = useRef(0);
  const [activeApp, setActiveApp] = useState<
    "home" | "aether" | "neural" | "vortex" | string
  >("home");
  const [currentWallpaper, setCurrentWallpaper] =
    useState<string>("/phone-bg.png");
  const [guideStep, setGuideStep] = useState<string | null>(null);

  useEffect(() => {
    const handleGuideStep = (e: Event) => {
      const mode = (e as CustomEvent).detail;
      setGuideStep(mode || null);
    };
    window.addEventListener("arvex-guide-step-change", handleGuideStep);
    return () => {
      window.removeEventListener("arvex-guide-step-change", handleGuideStep);
    };
  }, []);

  useEffect(() => {
    // Clear any existing tutorial pulse targets
    const prevTargets = document.querySelectorAll(".tutorial-pulse-target");
    prevTargets.forEach((el) => el.classList.remove("tutorial-pulse-target"));

    if (!guideStep) return;

    let targetId = "dock-music-btn";
    if (guideStep === "press-play") targetId = "music-play-btn";
    else if (guideStep === "go-back") targetId = "music-back-btn";
    else if (guideStep === "open-camera") targetId = "home-camera-btn";
    else if (guideStep === "set-wallpaper")
      targetId = "camera-set-wallpaper-btn";
    else if (guideStep === "send-message") targetId = "dock-messages-btn";

    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      targetEl.classList.add("tutorial-pulse-target");
    }
  }, [guideStep]);

  useEffect(() => {
    const handleSetWallpaper = (e: Event) => {
      const bg = (e as CustomEvent).detail;
      if (bg) {
        setCurrentWallpaper(bg);
      }
    };
    const handleOpenAppDirect = (e: Event) => {
      const app = (e as CustomEvent).detail;
      if (app) {
        handleIconClick(app);
      }
    };
    window.addEventListener("set-wallpaper", handleSetWallpaper);
    window.addEventListener("open-app-direct", handleOpenAppDirect);
    return () => {
      window.removeEventListener("set-wallpaper", handleSetWallpaper);
      window.removeEventListener("open-app-direct", handleOpenAppDirect);
    };
  }, []);
  const [statusBarTime, setStatusBarTime] = useState("9:41");
  const [widgetTime, setWidgetTime] = useState("9:41");
  const [widgetDate, setWidgetDate] = useState("Sunday, Jul 19");

  const currentRotXRef = useRef(-23);
  const currentRotYRef = useRef(216);
  const currentRotZRef = useRef(-17);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const isOverPhoneRef = useRef(false);
  const hoverProximityRef = useRef(0);
  const localMouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isMobilePhone()) return;

      mouseRef.current.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.targetY = -(e.clientY / window.innerHeight) * 2 + 1;

      if (screenRef.current) {
        const rect = screenRef.current.getBoundingClientRect();
        const isOver =
          e.clientX >= rect.left - 15 &&
          e.clientX <= rect.right + 15 &&
          e.clientY >= rect.top - 15 &&
          e.clientY <= rect.bottom + 15;

        isOverPhoneRef.current = isOver;

        if (isOver && rect.width > 0 && rect.height > 0) {
          const phoneCenterX = rect.left + rect.width / 2;
          const phoneCenterY = rect.top + rect.height / 2;
          localMouseRef.current.targetX =
            (e.clientX - phoneCenterX) / (rect.width / 2);
          localMouseRef.current.targetY =
            -(e.clientY - phoneCenterY) / (rect.height / 2);
        }

        if (lensRef.current && rect.width > 0 && rect.height > 0) {
          const scaleX = 360 / rect.width;
          const scaleY = 720 / rect.height;
          const px = (e.clientX - rect.left) * scaleX;
          const py = (e.clientY - rect.top) * scaleY;
          lensRef.current.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0px) translate(-50%, -50%)`;
        }
      }
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, "0");
      const displayHours = hours % 12 || 12;
      setStatusBarTime(`${displayHours}:${minutes}`);
      setWidgetTime(`${displayHours}:${minutes}`);

      const options: Intl.DateTimeFormatOptions = {
        weekday: "long",
        month: "short",
        day: "numeric",
      };
      setWidgetDate(now.toLocaleDateString("en-US", options));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Controlled direct transition manager:
  const currentAppRef = useRef<string>("home");
  const scrollAppRef = useRef<string>("home");

  const openApp = useCallback((targetApp: string) => {
    if (currentAppRef.current === targetApp) return;

    setActiveApp(targetApp);
    currentAppRef.current = targetApp;
    window.dispatchEvent(
      new CustomEvent("active-app-change", { detail: targetApp }),
    );
  }, []);

  const handleIconClick = (appName: string) => {
    openApp(appName);
  };

  useEffect(() => {
    const handleAppsProgress = (e: Event) => {
      const p = (e as CustomEvent).detail;
      appsProgressRef.current = p;

      const isMobile =
        typeof window !== "undefined" &&
        (window.innerWidth < 900 || isMobilePhone());
      const ranges = isMobile
        ? SITE_CONFIG.apps.mobileAppRanges
        : SITE_CONFIG.apps.appRanges;

      let nextApp = isMobile ? ranges[0].id : "home";
      for (const app of ranges) {
        if (p >= app.start && p < app.end) {
          nextApp = app.id;
          break;
        }
      }

      // If the scroll section fundamentally changed, update the app
      if (scrollAppRef.current !== nextApp) {
        scrollAppRef.current = nextApp;
        openApp(nextApp);
      }
    };
    const handleDarkProgress = (e: Event) => {
      const dp = (e as CustomEvent).detail;
      darkProgressRef.current = dp;

      const isMobile =
        typeof window !== "undefined" &&
        (window.innerWidth < 900 || isMobilePhone());
      if (
        isMobile &&
        dp > 0.35 &&
        currentAppRef.current === "home" &&
        appsProgressRef.current < 0.05
      ) {
        scrollAppRef.current = "aether";
        openApp("aether");
      }
    };

    window.addEventListener("apps-progress", handleAppsProgress);
    window.addEventListener("dark-progress", handleDarkProgress);
    return () => {
      window.removeEventListener("apps-progress", handleAppsProgress);
      window.removeEventListener("dark-progress", handleDarkProgress);
    };
  }, [openApp]);

  useEffect(() => {
    let animId: number;
    const lerp = (start: number, end: number, amt: number) =>
      start + (end - start) * amt;

    const update = () => {
      const progress = appsProgressRef.current;
      const darkProgress = darkProgressRef.current;

      const isTop = typeof window !== "undefined" && window.scrollY <= 10;
      const currentProgress = isTop ? 0.0 : progress;

      // 1. Entry Phase
      // Smooth phone entrance starting right as websites slide past (~0.12)
      const phoneDarkEntry = Math.min(
        1.0,
        Math.max(0.0, (darkProgress - 0.12) / 0.88),
      );
      const entryProgress = Math.min(
        1.0,
        Math.max(phoneDarkEntry, currentProgress / 0.12),
      );
      const smoothedEntry = 1.0 - Math.pow(1.0 - entryProgress, 3);

      // 2. Zoom Phase (Configured via SITE_CONFIG.apps on desktop, mobileZoomStart on mobile)
      const isMobile =
        typeof window !== "undefined" &&
        (window.innerWidth < 900 || isMobilePhone());
      const zoomStart = isMobile
        ? SITE_CONFIG.apps.mobileZoomStart
        : SITE_CONFIG.apps.zoomStart;
      const zoomDuration = isMobile
        ? SITE_CONFIG.apps.mobileZoomDuration
        : SITE_CONFIG.apps.zoomDuration;
      const zoomProgress =
        currentProgress > zoomStart
          ? (currentProgress - zoomStart) / zoomDuration
          : 0.0;
      const smoothedZoom = Math.pow(zoomProgress, 1.6);

      const isVisible =
        (progress > 0.001 || darkProgress > 0.001) && zoomProgress < 1.0;

      if (!isVisible) {
        if (wrapperRef.current) wrapperRef.current.style.display = "none";
      }

      // Subpixel grid & matrix shader progress sequence offloaded to WebGL GPU
      const shaderZoomP = progress > zoomStart ? zoomProgress : 0.0;
      const shaderMatrixP =
        progress > zoomStart && zoomProgress > 0.9
          ? (zoomProgress - 0.9) / 0.1
          : 0.0;

      window.dispatchEvent(
        new CustomEvent("shader-progress", {
          detail: { zoom: shaderZoomP, matrix: shaderMatrixP },
        }),
      );

      if (isVisible) {
        const time = performance.now() / 1000;
        const idleY = Math.sin(time * 1.5) * 0.8; // +/- 0.8vh

        // Read unified parallax coordinates (gyroscope on mobile, mouse on desktop)
        const parallax = getParallaxState();
        if (isMobile) {
          mouseRef.current.targetX = parallax.isGyroActive
            ? parallax.targetX
            : 0;
          mouseRef.current.targetY = parallax.isGyroActive
            ? parallax.targetY
            : 0;
        } else if (parallax.isGyroActive) {
          mouseRef.current.targetX = parallax.targetX;
          mouseRef.current.targetY = parallax.targetY;
        }

        // Smooth lerp mouse coordinates
        mouseRef.current.x = lerp(
          mouseRef.current.x,
          mouseRef.current.targetX,
          0.06,
        );
        mouseRef.current.y = lerp(
          mouseRef.current.y,
          mouseRef.current.targetY,
          0.06,
        );

        const mx = mouseRef.current.x;
        const my = mouseRef.current.y;

        // Mouse fluid tilt influence smoothly ramps down as zoom starts (and smoothly ramps up in reverse)
        const zoomShutoff = Math.max(
          0.0,
          Math.min(1.0, 1.0 - zoomProgress * 3.5),
        );
        const mouseInfluence = Math.min(1.0, smoothedEntry) * zoomShutoff;

        // Spacetime distortion parameters on direct phone hover (Desktop only)
        const targetHover =
          !isMobile && isOverPhoneRef.current && mouseInfluence > 0.01
            ? 1.0
            : 0.0;
        hoverProximityRef.current = lerp(
          hoverProximityRef.current,
          targetHover,
          0.1,
        );
        const hoverProximity = hoverProximityRef.current;

        localMouseRef.current.x = lerp(
          localMouseRef.current.x,
          localMouseRef.current.targetX,
          0.1,
        );
        localMouseRef.current.y = lerp(
          localMouseRef.current.y,
          localMouseRef.current.targetY,
          0.1,
        );
        const lx = localMouseRef.current.x;
        const ly = localMouseRef.current.y;
        const localDist = Math.sqrt(lx * lx + ly * ly);

        // 1. Soft depth indentation ("spacetime press into Z")
        const targetZ = -12.0 * hoverProximity;

        // 2. Liquid wave ripple
        const waveRipple =
          Math.sin(time * 4.0 - localDist * 6.0) * 0.3 * hoverProximity;

        // 3. Dynamic magnetic push & hover tilt
        const pushX = lx * 1.5 * hoverProximity;
        const pushY = ly * 1.5 * hoverProximity;

        const hoverTiltY = lx * 16.0 * hoverProximity;
        const hoverTiltX = -ly * 12.0 * hoverProximity;
        const hoverTiltZ = -lx * 4.0 * hoverProximity;

        // 3D dynamic mouse tilt & position parallax
        const mouseTiltY = mx * 10.0 * mouseInfluence + hoverTiltY;
        const mouseTiltX = -my * 8.0 * mouseInfluence + hoverTiltX;
        const mouseTiltZ = -mx * 3.0 * mouseInfluence + hoverTiltZ;
        const mouseParallaxX = mx * 2.0 * mouseInfluence;
        const mouseParallaxY = -my * 2.0 * mouseInfluence;

        const isMobilePhoneView =
          typeof window !== "undefined" &&
          (window.innerWidth < 900 || isMobilePhone());

        // Translation: Phone rises vertically from below screen during entrance, matching vertical dark curtain
        // Vertical entrance from the bottom to match vertical scroll flow
        const targetX = isMobilePhoneView
          ? lerp(0, 0, smoothedZoom) + mouseParallaxX + pushX
          : lerp(-20, 0, smoothedZoom) + mouseParallaxX + pushX;

        const targetY = isMobilePhoneView
          ? lerp(lerp(120, -7, smoothedEntry), 0, smoothedZoom) +
            mouseParallaxY +
            pushY
          : lerp(lerp(120, idleY, smoothedEntry), 0, smoothedZoom) +
            mouseParallaxY +
            pushY;

        // Scale (Zoom in smoothly to 14.0 to fill 100% of screen without GPU texture memory stalls)
        const mobilePhoneScaleMultiplier = isMobilePhoneView ? 0.68 : 1.0;
        const baseScale =
          (0.65 + 0.35 * smoothedEntry) *
          (1.0 + 0.03 * hoverProximity) *
          mobilePhoneScaleMultiplier;
        const targetScale = lerp(baseScale, 14.0, smoothedZoom);

        // Rotation - On mobile, settle 100% face-on (0 deg rotation). On PC, settle at 3D isometric angle (27 deg)
        const isHome = activeApp === "home";
        const isAppDisplayPhase = currentProgress < zoomStart;
        const targetYDest = isMobilePhoneView
          ? 0
          : isHome && isAppDisplayPhase
            ? 27
            : 0;
        const targetXDest = isMobilePhoneView
          ? 0
          : isHome && isAppDisplayPhase
            ? 3
            : 0;
        const targetZDest = 0;

        let baseTargetRotY = lerp(216, targetYDest, smoothedEntry) + mouseTiltY;
        let baseTargetRotX = lerp(-23, targetXDest, smoothedEntry) + mouseTiltX;
        let baseTargetRotZ = lerp(-17, targetZDest, smoothedEntry) + mouseTiltZ;

        if (!isMobilePhoneView && isHome && isAppDisplayPhase) {
          baseTargetRotY += Math.sin(time * 0.5) * 4;
          baseTargetRotX += Math.cos(time * 0.5) * 2;
        }

        const rotY = lerp(baseTargetRotY, 0, smoothedZoom);
        const rotX = lerp(baseTargetRotX, 0, smoothedZoom);
        const rotZ = lerp(baseTargetRotZ, 0, smoothedZoom);

        const lerpRate = THREE.MathUtils.lerp(0.25, 0.85, zoomProgress);
        currentRotXRef.current = lerp(currentRotXRef.current, rotX, lerpRate);
        currentRotYRef.current = lerp(currentRotYRef.current, rotY, lerpRate);
        currentRotZRef.current = lerp(currentRotZRef.current, rotZ, lerpRate);

        if (wrapperRef.current) {
          const housingFade = Math.max(
            0.0,
            Math.min(1.0, (0.65 - zoomProgress) / 0.15),
          );
          wrapperRef.current.style.willChange =
            zoomProgress > 0 ? "transform, opacity" : "auto";
          wrapperRef.current.style.opacity = housingFade.toFixed(3);
          wrapperRef.current.style.transform = `
            translate3d(calc(-50% + ${targetX}vw), calc(-50% + ${targetY}vh), ${targetZ.toFixed(2)}px)
            scale(${targetScale.toFixed(3)})
            rotateX(${(currentRotXRef.current + waveRipple * 0.5).toFixed(2)}deg)
            rotateY(${(currentRotYRef.current + waveRipple * 0.5).toFixed(2)}deg)
            rotateZ(${currentRotZRef.current.toFixed(2)}deg)
          `;

          if (zoomProgress > 0.65) {
            wrapperRef.current.style.display = "none";
          } else {
            wrapperRef.current.style.display = "flex";
          }
        }

        // Calculate face-on factor (1.0 when facing direct, 0.0 when rotated/entry)
        const absY = Math.abs(currentRotYRef.current);
        const faceFactor = Math.max(0, Math.min(1, 1 - absY / 30));

        // Phone housing remains 100% solid & fully opaque during zoom (NO FADING!)
        const housingOpacity = 1.0;

        if (bezelRef.current) {
          // The Shadow Drop: Free 8 layers of heavy blur math when phone is zooming or off-screen!
          if (zoomProgress > 0.05) {
            bezelRef.current.style.boxShadow = "none";
          } else {
            const x1 = (-1 * (1 - faceFactor)).toFixed(2);
            const x2 = (-2 * (1 - faceFactor)).toFixed(2);
            const x3 = (-3 * (1 - faceFactor)).toFixed(2);
            const x4 = (-4 * (1 - faceFactor)).toFixed(2);
            const x5 = (-5 * (1 - faceFactor)).toFixed(2);
            const x6 = (-6 * (1 - faceFactor)).toFixed(2);

            const shadowX = (-12 * (1 - faceFactor) + pushX * 2).toFixed(2);
            const shadowY = (
              25 -
              10 * faceFactor +
              ly * 15 * hoverProximity
            ).toFixed(2);
            const shadowBlur = (
              50 -
              20 * faceFactor +
              hoverProximity * 20
            ).toFixed(2);

            bezelRef.current.style.boxShadow = `
              ${x1}px 0px 0px #3f3f46,
              ${x2}px 0px 0px #27272a,
              ${x3}px 0px 0px #18181b,
              ${x4}px 0px 0px #09090b,
              ${x5}px 0px 0px #000000,
              ${x6}px 0px 1px rgba(0,0,0,0.9),
              ${shadowX}px ${shadowY}px ${shadowBlur}px rgba(0,0,0,0.95),
              inset 0 0 4px rgba(255,255,255,0.15)
            `;
          }
        }

        if (bezelHighlightRef.current) {
          bezelHighlightRef.current.style.opacity = (
            faceFactor * housingOpacity
          ).toFixed(2);
        }

        if (glareRef.current) {
          const glareOpacity =
            (0.12 - 0.04 * faceFactor + hoverProximity * 0.16) * housingOpacity;
          const glareShift = (
            -40 * faceFactor +
            lx * 70 * hoverProximity
          ).toFixed(1);
          glareRef.current.style.opacity = glareOpacity.toFixed(2);
          glareRef.current.style.transform = `skewX(${20 - 30 * faceFactor}deg) translateX(${glareShift}px)`;
        }

        if (lensRef.current) {
          const isOverScreen = isOverPhoneRef.current && mouseInfluence > 0.01;
          lensRef.current.style.opacity = isOverScreen
            ? hoverProximity.toFixed(2)
            : "0";
        }

        if (leftControlsRef.current) {
          leftControlsRef.current.style.opacity = housingOpacity.toFixed(2);
          leftControlsRef.current.style.transform = `translateX(${(-6 * (1 - faceFactor)).toFixed(2)}px)`;
        }
      }

      animId = requestAnimationFrame(update);
    };

    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, [activeApp]);

  return (
    <div
      id="phone-wrapper"
      ref={wrapperRef}
      style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        width: "384px",
        height: "744px",
        transformStyle: "preserve-3d",
        perspective: "1200px",
        pointerEvents: "none",
        zIndex: 10,
        display: "none",
        willChange: "transform",
      }}
    >
      {/* Ultra-Shiny Onboarding Callout Badge Floating Directly Above Mobile Phone */}
      {guideStep && (
        <div
          style={{
            position: "absolute",
            top: "-64px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 99999,
            background:
              "linear-gradient(135deg, rgba(15, 23, 42, 0.96) 0%, rgba(9, 9, 14, 0.98) 100%)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            border: "2px solid rgba(59, 130, 246, 0.9)",
            borderRadius: "30px",
            padding: "10px 22px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            boxShadow:
              "0 12px 40px rgba(0, 0, 0, 0.9), 0 0 30px rgba(59, 130, 246, 0.75), inset 0 1px 2px rgba(255, 255, 255, 0.4)",
            animation:
              "phone-top-callout-shine 2s infinite alternate, phone-top-callout-bounce 1.2s ease-in-out infinite alternate",
            pointerEvents: "none",
            whiteSpace: "nowrap",
          }}
        >
          {/* Live Pulse Beacon Dot */}
          <div
            style={{
              width: "9px",
              height: "9px",
              borderRadius: "50%",
              backgroundColor: "#22c55e",
              boxShadow: "0 0 12px #22c55e",
              animation: "pulse-glow 1s infinite alternate",
            }}
          />

          {/* SVG Bell Icon */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              animation: "bell-shake 1.5s ease-in-out infinite",
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </div>

          {/* Shiny Text */}
          <span
            style={{
              fontSize: "0.82rem",
              fontWeight: 900,
              letterSpacing: "0.14em",
              color: "#ffffff",
              textTransform: "uppercase",
              fontFamily: "'Inter Custom', system-ui, sans-serif",
              textShadow: "0 0 12px rgba(255, 255, 255, 0.8)",
            }}
          >
            CHECK PHONE NOTIFICATION BELOW
          </span>

          {/* SVG Pointing Down Arrow */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              animation:
                "arrow-down-bounce 0.8s ease-in-out infinite alternate",
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <polyline points="19 12 12 19 5 12" />
            </svg>
          </div>
        </div>
      )}

      <div
        style={{
          position: "absolute",
          inset: 0,
          transformStyle: "preserve-3d",
          width: "100%",
          height: "100%",
        }}
      >
        {/* BACK FACE */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backfaceVisibility: "hidden",
            transform: "rotateY(180deg) translateZ(1px)",
            borderRadius: "44px",
            background:
              "linear-gradient(135deg, #27272a 0%, #18181b 40%, #09090b 80%, #000000 100%)", // Obsidian Titanium back cover
            border: "1px solid rgba(0,0,0,0.15)",
            boxShadow:
              "inset 0 0 20px rgba(0,0,0,0.3), 0 30px 60px rgba(0,0,0,0.85)",
            boxSizing: "border-box",
          }}
        >
          {/* Camera bump */}
          <div
            style={{
              position: "absolute",
              top: "30px",
              left: "20px",
              width: "110px",
              height: "110px",
              borderRadius: "24px",
              background:
                "linear-gradient(135deg, #18181b 0%, #09090b 50%, #000000 100%)", // Obsidian Titanium camera bump
              border: "1px solid rgba(255,255,255,0.05)",
              boxShadow:
                "0 5px 15px rgba(0,0,0,0.8), inset 0 0 2px rgba(255,255,255,0.1)",
              boxSizing: "border-box",
            }}
          >
            {/* Lenses with premium optical glass reflections */}
            {/* Lens 1 */}
            <div
              style={{
                position: "absolute",
                top: "15px",
                left: "15px",
                width: "36px",
                height: "36px",
                background: "#0a0a0f",
                border: "2px solid #27272a",
                borderRadius: "50%",
                boxShadow:
                  "0 4px 8px rgba(0,0,0,0.5), inset 0 0 8px rgba(0,0,0,0.85)",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: "6px",
                  borderRadius: "50%",
                  background:
                    "radial-gradient(circle at 35% 35%, rgba(59, 130, 246, 0.45) 0%, rgba(147, 51, 234, 0.3) 70%, transparent 100%)",
                }}
              />
            </div>
            {/* Lens 2 */}
            <div
              style={{
                position: "absolute",
                top: "15px",
                right: "15px",
                width: "36px",
                height: "36px",
                background: "#0a0a0f",
                border: "2px solid #27272a",
                borderRadius: "50%",
                boxShadow:
                  "0 4px 8px rgba(0,0,0,0.5), inset 0 0 8px rgba(0,0,0,0.85)",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: "6px",
                  borderRadius: "50%",
                  background:
                    "radial-gradient(circle at 35% 35%, rgba(59, 130, 246, 0.45) 0%, rgba(147, 51, 234, 0.3) 70%, transparent 100%)",
                }}
              />
            </div>
            {/* Lens 3 */}
            <div
              style={{
                position: "absolute",
                bottom: "15px",
                left: "37px",
                width: "36px",
                height: "36px",
                background: "#0a0a0f",
                border: "2px solid #27272a",
                borderRadius: "50%",
                boxShadow:
                  "0 4px 8px rgba(0,0,0,0.5), inset 0 0 8px rgba(0,0,0,0.85)",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: "6px",
                  borderRadius: "50%",
                  background:
                    "radial-gradient(circle at 35% 35%, rgba(59, 130, 246, 0.45) 0%, rgba(147, 51, 234, 0.3) 70%, transparent 100%)",
                }}
              />
            </div>
          </div>
        </div>

        {/* FRONT FACE */}
        <div
          ref={bezelRef}
          style={{
            position: "absolute",
            inset: 0,
            backfaceVisibility: "hidden",
            transform: "translateZ(1px)",
            borderRadius: "44px",
            background:
              "linear-gradient(135deg, #18181b 0%, #09090b 40%, #000000 80%, #000000 100%)", // Obsidian Titanium Bezel
            padding: "12px", // Perfectly calibrated bezel thickness
            boxSizing: "border-box",
          }}
        >
          {/* Bezel Highlight Overlay (Reflects light when facing direct) */}
          <div
            ref={bezelHighlightRef}
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "44px",
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 40%)",
              pointerEvents: "none",
              opacity: 0,
            }}
          />

          {/* PHYSICAL BUTTON SLOTS & BUTTONS (Integrated inside bezel container, slides with leftControlsRef wrapper) */}
          <div
            ref={leftControlsRef}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              height: "100%",
              width: "100%",
              pointerEvents: "none",
            }}
          >
            {/* Action Button (left side) */}
            {/* Slot */}
            <div
              style={{
                position: "absolute",
                left: "0px",
                top: "120px",
                width: "6px",
                height: "30px",
                background: "#1e293b",
                borderRadius: "2px 0 0 2px",
                boxShadow: "inset 1px 1px 3px rgba(0,0,0,0.85)",
              }}
            />
            {/* Button */}
            <div
              style={{
                position: "absolute",
                left: "-3px",
                top: "122px",
                width: "4px",
                height: "26px",
                background: "linear-gradient(to bottom, #18181b, #09090b)",
                borderRadius: "2px 0 0 2px",
                borderLeft: "1px solid rgba(255,255,255,0.05)",
                boxShadow: "0 2px 4px rgba(0,0,0,0.4)",
              }}
            />

            {/* Volume Up (left side) */}
            {/* Slot */}
            <div
              style={{
                position: "absolute",
                left: "0px",
                top: "160px",
                width: "6px",
                height: "64px",
                background: "#1e293b",
                borderRadius: "2px 0 0 2px",
                boxShadow: "inset 1px 1px 3px rgba(0,0,0,0.85)",
              }}
            />
            {/* Button */}
            <div
              style={{
                position: "absolute",
                left: "-3px",
                top: "162px",
                width: "4px",
                height: "60px",
                background: "linear-gradient(to bottom, #18181b, #09090b)",
                borderRadius: "2px 0 0 2px",
                borderLeft: "1px solid rgba(255,255,255,0.05)",
                boxShadow: "0 2px 4px rgba(0,0,0,0.4)",
              }}
            />

            {/* Volume Down (left side) */}
            {/* Slot */}
            <div
              style={{
                position: "absolute",
                left: "0px",
                top: "235px",
                width: "6px",
                height: "64px",
                background: "#1e293b",
                borderRadius: "2px 0 0 2px",
                boxShadow: "inset 1px 1px 3px rgba(0,0,0,0.85)",
              }}
            />
            {/* Button */}
            <div
              style={{
                position: "absolute",
                left: "-3px",
                top: "237px",
                width: "4px",
                height: "60px",
                background: "linear-gradient(to bottom, #18181b, #09090b)",
                borderRadius: "2px 0 0 2px",
                borderLeft: "1px solid rgba(255,255,255,0.05)",
                boxShadow: "0 2px 4px rgba(0,0,0,0.4)",
              }}
            />
          </div>

          {/* Power Button (right side - static slot since Y-rotation moves it away) */}
          {/* Slot */}
          <div
            style={{
              position: "absolute",
              right: "-1px",
              top: "180px",
              width: "4px",
              height: "74px",
              background: "#1e293b",
              borderRadius: "0 2px 2px 0",
              boxShadow: "inset -1px 1px 3px rgba(0,0,0,0.85)",
            }}
          />
          {/* Button */}
          <div
            style={{
              position: "absolute",
              right: "-3px",
              top: "182px",
              width: "3px",
              height: "70px",
              background: "linear-gradient(to bottom, #18181b, #09090b)",
              borderRadius: "0 2px 2px 0",
              borderRight: "1px solid rgba(255,255,255,0.05)",
              boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
            }}
          />

          {/* Top Speaker Grill */}
          <div
            style={{
              position: "absolute",
              top: "4.5px",
              left: "50%",
              transform: "translateX(-50%)",
              width: "60px",
              height: "3px",
              backgroundColor: "#111115",
              borderRadius: "1.5px",
              border: "0.5px solid rgba(255,255,255,0.15)",
              zIndex: 10,
            }}
          />

          {/* Screen area inside bezels */}
          <div
            ref={screenRef}
            style={{
              width: "360px",
              height: "720px",
              borderRadius: "32px",
              overflow: "hidden",
              position: "relative",
              fontFamily: "'Inter Custom', sans-serif",
              color: "#ffffff",
              boxSizing: "border-box",
              userSelect: "none",
              backgroundColor: "#050508",
              border: "1px solid rgba(0,0,0,0.85)", // Inner glass seal outline
              boxShadow: "inset 0 0 15px rgba(0,0,0,0.95)",
            }}
          >
            {/* SVG Spacetime Distortion Filter for Localized App Screen Lens */}
            <svg
              style={{
                position: "absolute",
                width: 0,
                height: 0,
                pointerEvents: "none",
              }}
            >
              <filter
                id="phone-app-spacetime"
                x="-50%"
                y="-50%"
                width="200%"
                height="200%"
              >
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.045 0.045"
                  numOctaves="2"
                  result="noise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale="14"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            </svg>

            {/* Localized Seamless Spacetime Distortion Lens centered on cursor */}
            <div
              ref={lensRef}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "140px",
                height: "140px",
                borderRadius: "50%",
                pointerEvents: "none",
                zIndex: 100,
                opacity: 0,
                backdropFilter: "url(#phone-app-spacetime)",
                WebkitBackdropFilter: "url(#phone-app-spacetime)",
                maskImage:
                  "radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.6) 45%, rgba(0,0,0,0) 70%)",
                WebkitMaskImage:
                  "radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.6) 45%, rgba(0,0,0,0) 70%)",
                border: "none",
                boxShadow: "none",
                willChange: "transform, opacity",
              }}
            />
            {/* Glossy screen glass glare reflection overlay */}
            <div
              ref={glareRef}
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(135deg, rgba(255,255,255,1) 0%, rgba(255,255,255,0) 50%)",
                pointerEvents: "none",
                zIndex: 101, // Render on top of Notch and overlays
                mixBlendMode: "overlay",
              }}
            />
            {/* Inject Dynamic CSS Animations */}
            <style>{`
              @keyframes pulse-ring {
                0% { transform: scale(0.95); opacity: 0.8; }
                100% { transform: scale(1.2); opacity: 0; }
              }
              @keyframes scanline {
                0% { transform: translateY(-80px); }
                100% { transform: translateY(80px); }
              }
              @keyframes bounce-eq {
                0% { transform: scaleY(0.1); }
                100% { transform: scaleY(1.0); }
              }
            `}</style>

            {/* Dynamic Island / Notch */}
            <div
              style={{
                position: "absolute",
                top: "12px",
                left: "50%",
                transform: "translateX(-50%)",
                width: "110px",
                height: "28px",
                backgroundColor: "#000000",
                borderRadius: "14px",
                zIndex: 100,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 14px",
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  backgroundColor: "#111115",
                  border: "1px solid #222",
                }}
              />
              <div
                style={{
                  width: "4px",
                  height: "4px",
                  borderRadius: "50%",
                  backgroundColor: "#22c55e",
                  opacity: 0.8,
                }}
              />
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  backgroundColor: "#0b0b0f",
                }}
              />
            </div>

            {/* Status Bar */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "16px 24px 6px 24px",
                fontSize: "12px",
                fontWeight: "bold",
                opacity: 0.8,
                color: "#ffffff",
              }}
            >
              <span>{statusBarTime}</span>
              <div style={{ display: "flex", gap: "6px" }}>
                <span>5G</span>
                <span>100%</span>
              </div>
            </div>

            {/* Dynamic Tutorial Notification Banner */}
            {(() => {
              if (!guideStep) return null;
              let info = {
                stepLabel: "TUTORIAL",
                title: "EXPLORE APP",
                subtitle: "Tap highlighted icon below",
                icon: "sparkles",
                gradient: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
              };

              if (guideStep === "open-music") {
                info = {
                  stepLabel: "STEP 1 OF 3",
                  title: "OPEN THE MUSIC APP",
                  subtitle: "Tap highlighted music icon below",
                  icon: "music",
                  gradient: "linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)",
                };
              } else if (guideStep === "press-play") {
                info = {
                  stepLabel: "STEP 1 OF 3",
                  title: "PRESS PLAY",
                  subtitle: "Tap play button to start audio",
                  icon: "▶",
                  gradient: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
                };
              } else if (guideStep === "go-back") {
                info = {
                  stepLabel: "STEP 1 OF 3",
                  title: "GO BACK TO HOME",
                  subtitle: "Tap back arrow button above",
                  icon: "←",
                  gradient: "linear-gradient(135deg, #64748b 0%, #334155 100%)",
                };
              } else if (guideStep === "open-camera") {
                info = {
                  stepLabel: "STEP 2 OF 3",
                  title: "OPEN THE CAMERA APP",
                  subtitle: "Tap highlighted camera app icon",
                  icon: "camera",
                  gradient: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
                };
              } else if (guideStep === "set-wallpaper") {
                info = {
                  stepLabel: "STEP 2 OF 3",
                  title: "SET AS WALLPAPER",
                  subtitle: "Tap button to set photo as background",
                  icon: "image",
                  gradient: "linear-gradient(135deg, #ec4899 0%, #be185d 100%)",
                };
              } else if (guideStep === "send-message") {
                info = {
                  stepLabel: "STEP 3 OF 3",
                  title: "SEND US A MESSAGE",
                  subtitle: "Tap messages icon to get in touch",
                  icon: "message",
                  gradient: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
                };
              }

              const isAtBottom = guideStep === "go-back";

              return (
                <div
                  style={{
                    position: "absolute",
                    ...(isAtBottom ? { bottom: "20px" } : { top: "44px" }),
                    left: "10px",
                    right: "10px",
                    zIndex: 999,
                    background: "rgba(10, 10, 18, 0.96)",
                    backdropFilter: "blur(24px)",
                    WebkitBackdropFilter: "blur(24px)",
                    border: "2px solid rgba(59, 130, 246, 0.8)",
                    borderRadius: "20px",
                    padding: "12px 14px",
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    boxShadow:
                      "0 14px 40px rgba(0, 0, 0, 0.85), 0 0 24px rgba(59, 130, 246, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.4)",
                    animation: isAtBottom
                      ? "phone-notification-slide-up 0.4s ease, shiny-border-glow 2.5s infinite alternate"
                      : "phone-notification-slide-in 0.4s ease, shiny-border-glow 2.5s infinite alternate",
                    pointerEvents: "none",
                  }}
                >
                  <div
                    style={{
                      width: "42px",
                      height: "42px",
                      borderRadius: "12px",
                      background: info.gradient,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "20px",
                      flexShrink: 0,
                      boxShadow:
                        "0 4px 16px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.3)",
                    }}
                  >
                    {(() => {
                      switch (info.icon) {
                        case "music":
                          return (
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#fff"
                              strokeWidth="2"
                            >
                              <path d="M9 18V5l12-2v13" />
                              <circle cx="6" cy="18" r="3" />
                              <circle cx="18" cy="16" r="3" />
                            </svg>
                          );
                        case "camera":
                          return (
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#fff"
                              strokeWidth="2"
                            >
                              <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                              <circle cx="12" cy="13" r="3" />
                            </svg>
                          );
                        case "image":
                          return (
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#fff"
                              strokeWidth="2"
                            >
                              <rect
                                width="18"
                                height="18"
                                x="3"
                                y="3"
                                rx="2"
                                ry="2"
                              />
                              <circle cx="9" cy="9" r="2" />
                              <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                            </svg>
                          );
                        case "message":
                          return (
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#fff"
                              strokeWidth="2"
                            >
                              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                            </svg>
                          );
                        default:
                          return (
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#fff"
                              strokeWidth="2"
                            >
                              <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
                            </svg>
                          );
                      }
                    })()}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      flex: 1,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <span
                        style={{
                          width: "7px",
                          height: "7px",
                          borderRadius: "50%",
                          backgroundColor: "#22c55e",
                          boxShadow: "0 0 10px #22c55e",
                        }}
                      />
                      <span
                        style={{
                          fontSize: "9px",
                          fontWeight: 900,
                          letterSpacing: "0.15em",
                          color: "#22c55e",
                          textTransform: "uppercase",
                        }}
                      >
                        {info.stepLabel}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: "13px",
                        fontWeight: 900,
                        color: "#ffffff",
                        letterSpacing: "0.02em",
                        lineHeight: 1.2,
                        marginTop: "2px",
                      }}
                    >
                      {info.title}
                    </span>
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 500,
                        color: "rgba(255, 255, 255, 0.7)",
                        marginTop: "2px",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {info.subtitle}
                    </span>
                  </div>

                  <div
                    style={{
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      background: "rgba(59, 130, 246, 0.25)",
                      border: "1px solid rgba(59, 130, 246, 0.5)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "14px",
                      color: "#ffffff",
                      flexShrink: 0,
                      animation:
                        "notification-arrow-bounce 0.8s ease-in-out infinite alternate",
                      boxShadow: "0 0 12px rgba(59, 130, 246, 0.5)",
                    }}
                  >
                    {isAtBottom ? "↑" : "↓"}
                  </div>
                </div>
              );
            })()}

            {/* App Views Wrapper with Slide/Fade Transitions */}
            <div
              style={{
                position: "relative",
                height: "calc(100% - 70px)",
                overflow: "hidden",
              }}
            >
              {/* ─── HOME SCREEN ─── */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  padding: "20px 16px 24px 16px",
                  boxSizing: "border-box",
                  transition:
                    "opacity 0.35s cubic-bezier(0.16, 1, 0.3, 1), transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
                  opacity:
                    activeApp === "home" || activeApp === "explore" ? 1 : 0,
                  transform:
                    activeApp === "home" || activeApp === "explore"
                      ? "scale(1)"
                      : "scale(0.92)",
                  visibility:
                    activeApp === "home" || activeApp === "explore"
                      ? "visible"
                      : "hidden",
                  pointerEvents:
                    activeApp === "home" || activeApp === "explore"
                      ? "auto"
                      : "none",
                  zIndex:
                    activeApp === "home" || activeApp === "explore" ? 10 : 1,
                  backgroundImage: currentWallpaper.includes("gradient")
                    ? currentWallpaper
                    : `url(${currentWallpaper})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              >
                {/* Wallpaper Typography Overlay */}
                <div
                  style={{
                    position: "absolute",
                    top: "54%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    textAlign: "center",
                    pointerEvents: "none",
                    zIndex: 1,
                    width: "100%",
                  }}
                >
                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: "500",
                      letterSpacing: "3px",
                      color: "rgba(255, 255, 255, 0.45)",
                      textTransform: "uppercase",
                      marginBottom: "4px",
                    }}
                  >
                    Click through me
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      fontSize: "26px",
                      fontWeight: "900",
                      color: "rgba(255, 255, 255, 0.85)",
                      textTransform: "uppercase",
                    }}
                  >
                    <span>A</span>
                    <span>R</span>
                    <span>V</span>
                    <span
                      style={{
                        display: "inline-block",
                        transform: "scaleX(-1)",
                      }}
                    >
                      E
                    </span>
                    <span>X</span>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "20px",
                    width: "100%",
                    zIndex: 5,
                  }}
                >
                  {/* Time & System Status Widget (Glassmorphic) */}
                  <div
                    style={{
                      background: "rgba(255, 255, 255, 0.05)",
                      backdropFilter: "blur(12px)",
                      WebkitBackdropFilter: "blur(12px)",
                      border: "1px solid rgba(255, 255, 255, 0.1)",
                      borderRadius: "20px",
                      padding: "16px 20px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      boxShadow:
                        "0 10px 40px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.2)",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: "36px",
                          fontWeight: "200",
                          letterSpacing: "-1px",
                          lineHeight: "1.0",
                          color: "#ffffff",
                        }}
                      >
                        {widgetTime}
                      </div>
                      <div
                        style={{
                          fontSize: "11px",
                          fontWeight: "500",
                          textTransform: "uppercase",
                          letterSpacing: "1.5px",
                          color: "rgba(255,255,255,0.7)",
                          marginTop: "8px",
                        }}
                      >
                        {widgetDate}
                      </div>
                    </div>

                    {/* Mini Widget on Right: Weather */}
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-end",
                        gap: "2px",
                        cursor: "pointer",
                      }}
                      onClick={() => handleIconClick("weather")}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "5px",
                        }}
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#fbbf24"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <circle cx="12" cy="12" r="4" />
                          <path d="M12 2v2" />
                          <path d="M12 20v2" />
                          <path d="m4.93 4.93 1.41 1.41" />
                          <path d="m17.66 17.66 1.41 1.41" />
                          <path d="M2 12h2" />
                          <path d="M20 12h2" />
                          <path d="m6.34 17.66-1.41 1.41" />
                          <path d="m19.07 4.93-1.41 1.41" />
                        </svg>
                        <span
                          style={{
                            fontSize: "16px",
                            fontWeight: "600",
                            color: "#ffffff",
                            letterSpacing: "-0.5px",
                          }}
                        >
                          72°F
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: "10px",
                          color: "rgba(255,255,255,0.7)",
                          fontWeight: "500",
                        }}
                      >
                        San Francisco
                      </div>
                    </div>
                  </div>

                  {/* App Icon Grid */}
                  <div>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(4, 1fr)",
                        gap: "16px 12px",
                      }}
                    >
                      {/* Wayvora Icon */}
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "6px",
                          cursor: "pointer",
                        }}
                        onClick={() => handleIconClick("aether")}
                      >
                        <div
                          style={{
                            width: "56px",
                            height: "56px",
                            borderRadius: "14px",
                            background:
                              "linear-gradient(135deg, #0284c7 0%, #1d4ed8 100%)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            boxShadow:
                              "0 8px 16px rgba(2, 132, 199, 0.35), inset 0 1px 0 rgba(255,255,255,0.25)",
                            transition:
                              "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                          }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.transform = "scale(1.08)")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.transform = "scale(1)")
                          }
                        >
                          <svg
                            width="26"
                            height="26"
                            viewBox="0 0 24 24"
                            fill="#ffffff"
                            transform="rotate(-35)"
                          >
                            <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
                          </svg>
                        </div>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: "600",
                            color: "rgba(255,255,255,0.85)",
                          }}
                        >
                          Wayvora
                        </span>
                      </div>

                      {/* Examínate Icon */}
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "6px",
                          cursor: "pointer",
                        }}
                        onClick={() => handleIconClick("neural")}
                      >
                        <div
                          style={{
                            width: "56px",
                            height: "56px",
                            borderRadius: "14px",
                            background:
                              "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            boxShadow:
                              "0 8px 16px rgba(16, 185, 129, 0.35), inset 0 1px 0 rgba(255,255,255,0.25)",
                            transition:
                              "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                          }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.transform = "scale(1.08)")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.transform = "scale(1)")
                          }
                        >
                          <svg
                            width="26"
                            height="26"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            {/* Atom / Chemistry Molecule */}
                            <circle cx="12" cy="12" r="3" fill="#ffffff" />
                            <ellipse
                              cx="12"
                              cy="12"
                              rx="9"
                              ry="4"
                              transform="rotate(30 12 12)"
                              stroke="#ffffff"
                              strokeWidth="1.6"
                              strokeDasharray="3 1.5"
                            />
                            <ellipse
                              cx="12"
                              cy="12"
                              rx="9"
                              ry="4"
                              transform="rotate(-30 12 12)"
                              stroke="#ffffff"
                              strokeWidth="1.6"
                              strokeDasharray="3 1.5"
                            />
                            <circle cx="4.5" cy="8.5" r="1.5" fill="#ffffff" />
                            <circle
                              cx="19.5"
                              cy="15.5"
                              r="1.5"
                              fill="#ffffff"
                            />
                          </svg>
                        </div>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: "600",
                            color: "rgba(255,255,255,0.85)",
                          }}
                        >
                          Examínate
                        </span>
                      </div>

                      {/* Rebookd Icon */}
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "6px",
                          cursor: "pointer",
                        }}
                        onClick={() => handleIconClick("vortex")}
                      >
                        <div
                          style={{
                            width: "56px",
                            height: "56px",
                            borderRadius: "14px",
                            background:
                              "linear-gradient(135deg, #064e3b 0%, #022c22 100%)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            boxShadow:
                              "0 8px 16px rgba(6, 78, 59, 0.45), inset 0 1px 0 rgba(52, 211, 153, 0.3)",
                            transition:
                              "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                          }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.transform = "scale(1.08)")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.transform = "scale(1)")
                          }
                        >
                          <svg
                            width="28"
                            height="28"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <path
                              d="M6 4h7a5 5 0 0 1 0 10H6V4zm0 10l7 6"
                              stroke="#34d399"
                              strokeWidth="3.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </div>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: "600",
                            color: "rgba(255,255,255,0.85)",
                          }}
                        >
                          Rebookd
                        </span>
                      </div>

                      {/* Weather Icon (Active) */}
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "6px",
                          cursor: "pointer",
                        }}
                        onClick={() => handleIconClick("weather")}
                      >
                        <div
                          style={{
                            width: "56px",
                            height: "56px",
                            borderRadius: "14px",
                            background:
                              "linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            boxShadow:
                              "0 8px 16px rgba(2, 132, 199, 0.3), inset 0 1px 0 rgba(255,255,255,0.2)",
                            transition:
                              "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                          }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.transform = "scale(1.08)")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.transform = "scale(1)")
                          }
                        >
                          <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth="2"
                          >
                            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                            <circle cx="12" cy="12" r="4" fill="#ffffff" />
                          </svg>
                        </div>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: "600",
                            color: "rgba(255,255,255,0.85)",
                          }}
                        >
                          Weather
                        </span>
                      </div>

                      {/* Browser Icon (Active) */}
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "6px",
                          cursor: "pointer",
                        }}
                        onClick={() => handleIconClick("browser")}
                      >
                        <div
                          style={{
                            width: "56px",
                            height: "56px",
                            borderRadius: "14px",
                            background:
                              "linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            boxShadow:
                              "0 8px 16px rgba(8, 145, 178, 0.3), inset 0 1px 0 rgba(255,255,255,0.2)",
                            transition:
                              "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                          }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.transform = "scale(1.08)")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.transform = "scale(1)")
                          }
                        >
                          <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth="2"
                          >
                            <circle cx="12" cy="12" r="10" />
                            <polygon
                              points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"
                              fill="#ffffff"
                              stroke="none"
                            />
                            <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                          </svg>
                        </div>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: "600",
                            color: "rgba(255,255,255,0.85)",
                          }}
                        >
                          Browser
                        </span>
                      </div>

                      {/* Camera Icon (Active) */}
                      <div
                        id="home-camera-btn"
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "6px",
                          cursor: "pointer",
                        }}
                        onClick={() => handleIconClick("camera")}
                      >
                        <div
                          style={{
                            width: "56px",
                            height: "56px",
                            borderRadius: "14px",
                            background:
                              "linear-gradient(135deg, #475569 0%, #0f172a 100%)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            boxShadow:
                              "0 8px 16px rgba(15, 23, 42, 0.4), inset 0 1px 0 rgba(255,255,255,0.2)",
                            transition:
                              "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                          }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.transform = "scale(1.08)")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.transform = "scale(1)")
                          }
                        >
                          <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth="2"
                          >
                            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                            <circle cx="12" cy="13" r="4" />
                          </svg>
                        </div>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: "600",
                            color: "rgba(255,255,255,0.85)",
                          }}
                        >
                          Camera
                        </span>
                      </div>

                      {/* Wallpaper Icon (Active) */}
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "6px",
                          cursor: "pointer",
                        }}
                        onClick={() => handleIconClick("wallpaper")}
                      >
                        <div
                          style={{
                            width: "56px",
                            height: "56px",
                            borderRadius: "14px",
                            background:
                              "linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            boxShadow:
                              "0 8px 16px rgba(236, 72, 153, 0.3), inset 0 1px 0 rgba(255,255,255,0.2)",
                            transition:
                              "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                          }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.transform = "scale(1.08)")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.transform = "scale(1)")
                          }
                        >
                          <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth="2"
                          >
                            <rect
                              x="3"
                              y="3"
                              width="18"
                              height="18"
                              rx="2"
                              ry="2"
                            />
                            <circle cx="8.5" cy="8.5" r="1.5" fill="#ffffff" />
                            <polyline points="21 15 16 10 5 21" />
                          </svg>
                        </div>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: "600",
                            color: "rgba(255,255,255,0.85)",
                          }}
                        >
                          Wallpaper
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dock (Bottom) */}
                <div
                  style={{
                    background: "rgba(255, 255, 255, 0.12)",
                    border: "1px solid rgba(255, 255, 255, 0.15)",
                    borderRadius: "24px",
                    padding: "10px 14px",
                    display: "flex",
                    justifyContent: "space-around",
                    alignItems: "center",
                    boxShadow:
                      "0 15px 35px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.15)",
                    width: "100%",
                    boxSizing: "border-box",
                    zIndex: 5,
                  }}
                >
                  {/* Phone Icon */}
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "12px",
                      background:
                        "linear-gradient(135deg, #4ade80 0%, #16a34a 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      boxShadow: "0 4px 12px rgba(22, 163, 74, 0.3)",
                      transition:
                        "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                    onClick={() => handleIconClick("phone")}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.transform = "scale(1.08)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.transform = "scale(1)")
                    }
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2.5"
                    >
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </div>

                  {/* Messages Icon */}
                  <div
                    id="dock-messages-btn"
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "12px",
                      background:
                        "linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      boxShadow: "0 4px 12px rgba(59, 130, 246, 0.3)",
                      transition:
                        "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                    onClick={() => handleIconClick("messages")}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.transform = "scale(1.08)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.transform = "scale(1)")
                    }
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2.5"
                    >
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                  </div>

                  {/* Music Icon */}
                  <div
                    id="dock-music-btn"
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "12px",
                      background:
                        "linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      boxShadow: "0 4px 12px rgba(225, 29, 72, 0.3)",
                      transition:
                        "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                    onClick={() => handleIconClick("music")}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.transform = "scale(1.08)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.transform = "scale(1)")
                    }
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2.5"
                    >
                      <path d="M9 18V5l12-2v13" />
                      <circle cx="6" cy="18" r="3" />
                      <circle cx="18" cy="16" r="3" />
                    </svg>
                  </div>

                  {/* Notes Icon */}
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "12px",
                      background:
                        "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      boxShadow: "0 4px 12px rgba(217, 119, 6, 0.3)",
                      transition:
                        "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                    onClick={() => handleIconClick("notes")}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.transform = "scale(1.08)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.transform = "scale(1)")
                    }
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2.5"
                    >
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="16" y1="13" x2="8" y2="13" />
                      <line x1="16" y1="17" x2="8" y2="17" />
                      <line x1="10" y1="9" x2="8" y2="9" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* ─── WAYVORA DETAIL ─── */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  transition:
                    "opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
                  opacity:
                    activeApp === "aether" || activeApp === "wayvora" ? 1 : 0,
                  transform:
                    activeApp === "aether" || activeApp === "wayvora"
                      ? "scale(1)"
                      : "scale(0.1)",
                  transformOrigin: "20% 28%",
                  visibility:
                    activeApp === "aether" || activeApp === "wayvora"
                      ? "visible"
                      : "hidden",
                  pointerEvents:
                    activeApp === "aether" || activeApp === "wayvora"
                      ? "auto"
                      : "none",
                  zIndex:
                    activeApp === "aether" || activeApp === "wayvora" ? 10 : 1,
                  borderRadius: "32px",
                  overflow: "hidden",
                }}
              >
                <WayvoraApp
                  onBack={() => handleIconClick("home")}
                  isActive={activeApp === "aether" || activeApp === "wayvora"}
                />
              </div>

              {/* ─── EXAMÍNATE DETAIL ─── */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  transition:
                    "opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
                  opacity:
                    activeApp === "neural" || activeApp === "examinate" ? 1 : 0,
                  transform:
                    activeApp === "neural" || activeApp === "examinate"
                      ? "scale(1)"
                      : "scale(0.1)",
                  transformOrigin: "43% 28%",
                  visibility:
                    activeApp === "neural" || activeApp === "examinate"
                      ? "visible"
                      : "hidden",
                  pointerEvents:
                    activeApp === "neural" || activeApp === "examinate"
                      ? "auto"
                      : "none",
                  zIndex:
                    activeApp === "neural" || activeApp === "examinate"
                      ? 10
                      : 1,
                  borderRadius: "32px",
                  overflow: "hidden",
                }}
              >
                <ExaminateApp
                  onBack={() => handleIconClick("home")}
                  isActive={activeApp === "neural" || activeApp === "examinate"}
                />
              </div>

              {/* ─── REBOOKD DETAIL ─── */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  transition:
                    "opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
                  opacity:
                    activeApp === "vortex" || activeApp === "rebookd" ? 1 : 0,
                  transform:
                    activeApp === "vortex" || activeApp === "rebookd"
                      ? "scale(1)"
                      : "scale(0.1)",
                  transformOrigin: "66% 28%",
                  visibility:
                    activeApp === "vortex" || activeApp === "rebookd"
                      ? "visible"
                      : "hidden",
                  pointerEvents:
                    activeApp === "vortex" || activeApp === "rebookd"
                      ? "auto"
                      : "none",
                  zIndex:
                    activeApp === "vortex" || activeApp === "rebookd" ? 10 : 1,
                  borderRadius: "32px",
                  overflow: "hidden",
                }}
              >
                <RebookdApp
                  onBack={() => handleIconClick("home")}
                  isActive={activeApp === "vortex" || activeApp === "rebookd"}
                />
              </div>

              {/* ─── WEATHER DETAIL ─── */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  transition:
                    "opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
                  opacity: activeApp === "weather" ? 1 : 0,
                  transform:
                    activeApp === "weather" ? "scale(1)" : "scale(0.1)",
                  transformOrigin: "88% 28%",
                  visibility: activeApp === "weather" ? "visible" : "hidden",
                  pointerEvents: activeApp === "weather" ? "auto" : "none",
                  zIndex: activeApp === "weather" ? 10 : 1,
                  borderRadius: "32px",
                  overflow: "hidden",
                }}
              >
                <WeatherApp
                  onBack={() => handleIconClick("home")}
                  isActive={activeApp === "weather"}
                />
              </div>

              {/* ─── CAMERA DETAIL ─── */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  transition:
                    "opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
                  opacity: activeApp === "camera" ? 1 : 0,
                  transform: activeApp === "camera" ? "scale(1)" : "scale(0.1)",
                  transformOrigin: "20% 45%",
                  visibility: activeApp === "camera" ? "visible" : "hidden",
                  pointerEvents: activeApp === "camera" ? "auto" : "none",
                  zIndex: activeApp === "camera" ? 10 : 1,
                  borderRadius: "32px",
                  overflow: "hidden",
                }}
              >
                <CameraApp
                  onBack={() => handleIconClick("home")}
                  onOpenApp={(app) => handleIconClick(app)}
                  isActive={activeApp === "camera"}
                />
              </div>

              {/* ─── WALLPAPER DETAIL ─── */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  transition:
                    "opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
                  opacity: activeApp === "wallpaper" ? 1 : 0,
                  transform:
                    activeApp === "wallpaper" ? "scale(1)" : "scale(0.1)",
                  transformOrigin: "43% 45%",
                  visibility: activeApp === "wallpaper" ? "visible" : "hidden",
                  pointerEvents: activeApp === "wallpaper" ? "auto" : "none",
                  zIndex: activeApp === "wallpaper" ? 10 : 1,
                  borderRadius: "32px",
                  overflow: "hidden",
                }}
              >
                <WallpaperApp
                  onBack={() => handleIconClick("home")}
                  onOpenApp={(app) => handleIconClick(app)}
                  isActive={activeApp === "wallpaper"}
                />
              </div>

              {/* ─── BROWSER DETAIL ─── */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  transition:
                    "opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
                  opacity: activeApp === "browser" ? 1 : 0,
                  transform:
                    activeApp === "browser" ? "scale(1)" : "scale(0.1)",
                  transformOrigin: "12% 45%",
                  visibility: activeApp === "browser" ? "visible" : "hidden",
                  pointerEvents: activeApp === "browser" ? "auto" : "none",
                  zIndex: activeApp === "browser" ? 10 : 1,
                  borderRadius: "32px",
                  overflow: "hidden",
                }}
              >
                <BrowserApp
                  onBack={() => handleIconClick("home")}
                  isActive={activeApp === "browser"}
                />
              </div>

              {/* ─── MUSIC DETAIL ─── */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  transition:
                    "opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
                  opacity: activeApp === "music" ? 1 : 0,
                  transform: activeApp === "music" ? "scale(1)" : "scale(0.1)",
                  transformOrigin: "60% 90%",
                  visibility: activeApp === "music" ? "visible" : "hidden",
                  pointerEvents: activeApp === "music" ? "auto" : "none",
                  zIndex: activeApp === "music" ? 10 : 1,
                  borderRadius: "32px",
                  overflow: "hidden",
                }}
              >
                <MusicApp
                  onBack={() => handleIconClick("home")}
                  isActive={activeApp === "music"}
                />
              </div>

              {/* ─── PHONE DETAIL ─── */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  transition:
                    "opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
                  opacity: activeApp === "phone" ? 1 : 0,
                  transform: activeApp === "phone" ? "scale(1)" : "scale(0.1)",
                  transformOrigin: "20% 90%",
                  visibility: activeApp === "phone" ? "visible" : "hidden",
                  pointerEvents: activeApp === "phone" ? "auto" : "none",
                  zIndex: activeApp === "phone" ? 10 : 1,
                  borderRadius: "32px",
                  overflow: "hidden",
                }}
              >
                <PhoneDialerApp
                  onBack={() => handleIconClick("home")}
                  isActive={activeApp === "phone"}
                />
              </div>

              {/* ─── MESSAGES DETAIL ─── */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  transition:
                    "opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
                  opacity: activeApp === "messages" ? 1 : 0,
                  transform:
                    activeApp === "messages" ? "scale(1)" : "scale(0.1)",
                  transformOrigin: "40% 90%",
                  visibility: activeApp === "messages" ? "visible" : "hidden",
                  pointerEvents: activeApp === "messages" ? "auto" : "none",
                  zIndex: activeApp === "messages" ? 10 : 1,
                  borderRadius: "32px",
                  overflow: "hidden",
                }}
              >
                <MessagesApp
                  onBack={() => handleIconClick("home")}
                  isActive={activeApp === "messages"}
                />
              </div>

              {/* ─── NOTES DETAIL ─── */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  transition:
                    "opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
                  opacity: activeApp === "notes" ? 1 : 0,
                  transform: activeApp === "notes" ? "scale(1)" : "scale(0.1)",
                  transformOrigin: "80% 90%",
                  visibility: activeApp === "notes" ? "visible" : "hidden",
                  pointerEvents: activeApp === "notes" ? "auto" : "none",
                  zIndex: activeApp === "notes" ? 10 : 1,
                  borderRadius: "32px",
                  overflow: "hidden",
                }}
              >
                <NotesApp
                  onBack={() => handleIconClick("home")}
                  isActive={activeApp === "notes"}
                />
              </div>
            </div>

            {/* Home Indicator Bar */}
            <div
              onClick={() => handleIconClick("home")}
              style={{
                position: "absolute",
                bottom: "8px",
                left: "50%",
                transform: "translateX(-50%)",
                width: "120px",
                height: "5px",
                backgroundColor:
                  activeApp === "home" || activeApp === "explore"
                    ? "rgba(255, 255, 255, 0.25)"
                    : "rgba(255, 255, 255, 0.5)",
                borderRadius: "2.5px",
                zIndex: 102,
                cursor: "pointer",
                transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor =
                  "rgba(255, 255, 255, 0.85)";
                e.currentTarget.style.transform =
                  "translateX(-50%) scaleY(1.3)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor =
                  activeApp === "home" || activeApp === "explore"
                    ? "rgba(255, 255, 255, 0.25)"
                    : "rgba(255, 255, 255, 0.5)";
                e.currentTarget.style.transform = "translateX(-50%)";
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// 3.5 Waving Paper for website mockups
const WavingPaper = ({
  url,
  itemId,
  index,
}: {
  url: string;
  itemId: string;
  index: number;
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const fallbackTexture = useLoader(THREE.TextureLoader, url);
  const [activeTexture, setActiveTexture] =
    useState<THREE.Texture>(fallbackTexture);
  const cardElRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isPlayingRef = useRef(false);

  const lastScrollY = useRef(0);
  const velocity = useRef(0);
  const darkProgressRef = useRef(0);
  const [hovered, setHovered] = useState(false);
  const mouseRef = useRef(new THREE.Vector2(0, 0));

  useEffect(() => {
    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
    const primaryPath = isMobile
      ? `/assets/website-videos/${itemId}-mobile.mp4`
      : `/assets/website-videos/${itemId}.mp4`;

    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");

    let loaded = false;
    const handleVideoReady = () => {
      if (loaded) return;
      loaded = true;
      const vTexture = new THREE.VideoTexture(video);
      vTexture.minFilter = THREE.LinearFilter;
      vTexture.magFilter = THREE.LinearFilter;
      vTexture.format = THREE.RGBAFormat;
      vTexture.generateMipmaps = false;
      vTexture.needsUpdate = true;
      setActiveTexture(vTexture);
    };

    const handleError = () => {
      if (isMobile && video.src.includes("-mobile.mp4")) {
        video.src = `/assets/website-videos/${itemId}.mp4`;
        video.load();
      }
    };

    video.addEventListener("canplay", handleVideoReady);
    video.addEventListener("loadeddata", handleVideoReady);
    video.addEventListener("error", handleError);

    video.src = primaryPath;
    video.load();

    videoRef.current = video;

    return () => {
      video.removeEventListener("canplay", handleVideoReady);
      video.removeEventListener("loadeddata", handleVideoReady);
      video.removeEventListener("error", handleError);
      video.pause();
      video.removeAttribute("src");
      video.load();
      videoRef.current = null;
      isPlayingRef.current = false;
    };
  }, [itemId]);

  useEffect(() => {
    const handleDarkProgress = (e: Event) => {
      darkProgressRef.current = (e as CustomEvent).detail;
    };
    const handleCardHover = (e: Event) => {
      const { index: hoverIdx, hovered: isHovered } = (e as CustomEvent).detail;
      if (hoverIdx === index) {
        setHovered(isHovered);
      }
    };
    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -(e.clientY / window.innerHeight) * 2 + 1;
      mouseRef.current.set(x, y);
    };
    window.addEventListener("dark-progress", handleDarkProgress);
    window.addEventListener("card-hover", handleCardHover);
    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("dark-progress", handleDarkProgress);
      window.removeEventListener("card-hover", handleCardHover);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, [index]);

  useFrame((state) => {
    if (!meshRef.current) return;

    if (!cardElRef.current) {
      cardElRef.current = document.getElementById(`work-card-${index}`);
    }
    const cardEl = cardElRef.current;
    if (!cardEl) return;

    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    const diff = scrollY - lastScrollY.current;
    velocity.current = THREE.MathUtils.lerp(velocity.current, diff, 0.08);
    lastScrollY.current = scrollY;

    const windowWidth =
      typeof window !== "undefined" ? window.innerWidth : 1000;
    const windowHeight =
      typeof window !== "undefined" ? window.innerHeight : 800;

    // Get actual bounding rect of the HTML card representing the website image
    const rect = cardEl.getBoundingClientRect();

    // Early exit & cull GPU mesh when offscreen to eliminate layout thrashing & GPU overhead
    if (
      rect.bottom < -300 ||
      rect.top > windowHeight + 300 ||
      rect.right < -300 ||
      rect.left > windowWidth + 300
    ) {
      meshRef.current.visible = false;
      return;
    }
    meshRef.current.visible = true;

    // Convert screen center delta to 3D world coordinates
    const dx = rect.left + rect.width / 2 - windowWidth / 2;
    const dy = rect.top + rect.height / 2 - windowHeight / 2;

    const { viewport } = state;

    // Position plane exactly on the HTML card coords (dx is relative to screen center)
    meshRef.current.position.x = dx * (viewport.width / windowWidth);
    meshRef.current.position.y = -dy * (viewport.height / windowHeight);
    meshRef.current.position.z = 0.1; // Place slightly in front of other particle planes

    // Calculate base dimensions in 3D units using unscaled layout offsetWidth/Height
    const baseW = (cardEl as HTMLElement).offsetWidth || rect.width;
    const baseH = (cardEl as HTMLElement).offsetHeight || rect.height;
    const finalWidth = baseW * (viewport.width / windowWidth);
    const finalHeight = baseH * (viewport.height / windowHeight);
    meshRef.current.scale.set(finalWidth, finalHeight, 1.0);

    // Update shader uniforms
    const mat = meshRef.current.material as THREE.ShaderMaterial;
    if (activeTexture) mat.uniforms.uTexture.value = activeTexture;
    mat.uniforms.uTime.value = state.clock.getElapsedTime();
    mat.uniforms.uVelocity.value = velocity.current;
    mat.uniforms.uWidth.value = finalWidth;
    mat.uniforms.uHeight.value = finalHeight;
    mat.uniforms.uViewportWidth.value = viewport.width;

    // Track mouse position in world coordinates relative to the card's center
    const pointer = mouseRef.current;
    const worldMouseX = pointer.x * (viewport.width / 2);
    const worldMouseY = pointer.y * (viewport.height / 2);

    const localMouseX = worldMouseX - meshRef.current.position.x;
    const localMouseY = worldMouseY - meshRef.current.position.y;

    // Normalized mouse position in range [-0.5, 0.5] relative to 1x1 plane geometry
    const normMouseX = localMouseX / finalWidth;
    const normMouseY = localMouseY / finalHeight;
    mat.uniforms.uMouse.value.set(normMouseX, normMouseY);

    // Compute dynamic 3D tilt towards mouse position
    const clampMouseX = Math.max(-1.2, Math.min(1.2, normMouseX));
    const clampMouseY = Math.max(-1.2, Math.min(1.2, normMouseY));
    const distToCenter = Math.sqrt(
      clampMouseX * clampMouseX + clampMouseY * clampMouseY,
    );
    const tiltInfluence = Math.max(0.0, 1.0 - distToCenter / 1.2); // 1.2 unit falloff for card proximity

    const tiltY = clampMouseX * 0.1 * tiltInfluence; // Yaw (reduced from 0.22)
    const tiltX = -clampMouseY * 0.07 * tiltInfluence; // Pitch (reduced from 0.15)

    // Dynamic tilt (scroll velocity bending restored with 80% less tilt for subtlety)
    const targetRotZ = -velocity.current * 0.0006;
    meshRef.current.rotation.z = THREE.MathUtils.lerp(
      meshRef.current.rotation.z,
      targetRotZ,
      0.08,
    );

    const targetRotY = tiltY;
    meshRef.current.rotation.y = THREE.MathUtils.lerp(
      meshRef.current.rotation.y,
      targetRotY,
      0.08,
    );

    // Apply scroll velocity to X rotation (pitch) for vertical scrolling
    const targetRotX = velocity.current * 0.001 + tiltX;
    meshRef.current.rotation.x = THREE.MathUtils.lerp(
      meshRef.current.rotation.x,
      targetRotX,
      0.08,
    );

    // Opacity: hidden during the Hero section, quickly fades in as the website section begins
    const vh = windowHeight;
    // Pin range matches Hero pinning duration (derived from config)
    const pinRange = vh * (SITE_CONFIG.hero.pinDurationPercent / 100);
    const worksProgress = Math.min(
      1.0,
      Math.max(0.0, (scrollY - pinRange) / vh),
    );
    const worksAlpha = Math.min(1.0, worksProgress / 0.05);

    // Fade out cards when they are off-screen vertically (with a smooth 100px buffer)
    const topEdge = rect.top;
    const bottomEdge = rect.bottom;
    let verticalVisibility = 1.0;
    const fadeBuffer = 100; // px

    // Fading logic removed per user request to not fade out at the end
    verticalVisibility = 1.0;

    // Read DOM opacity set by GSAP for the card element
    const domOpacity = cardEl ? parseFloat(window.getComputedStyle(cardEl as HTMLElement).opacity || "1") : 1.0;

    const darkProgress = darkProgressRef.current;
    // Removed fadeOutFactor so cards do not fade out at the end, they just slide off screen
    const currentOpacity = worksAlpha * verticalVisibility * domOpacity;
    mat.uniforms.uOpacity.value = currentOpacity;

    // Smart Video Playback Controller: Play video ONLY when card is actively visible on screen
    if (videoRef.current) {
      const isCardVisible =
        currentOpacity > 0.05 && bottomEdge > -50 && topEdge < windowHeight + 50;

      if (isCardVisible) {
        if (!isPlayingRef.current) {
          isPlayingRef.current = true;
          videoRef.current.play().catch(() => {});
        }
      } else {
        if (isPlayingRef.current) {
          isPlayingRef.current = false;
          videoRef.current.pause();
        }
      }
    }
  });

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[1, 1, 64, 64]} />
      <shaderMaterial
        vertexShader={`
          uniform float uTime;
          uniform float uVelocity;
          uniform float uWidth;
          uniform float uHeight;
          uniform float uViewportWidth;
          uniform float uIndex;
          uniform vec2 uMouse;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewPosition;

          // Helper function to calculate local-space vertex displacements
          vec3 getDisplacedPosition(vec3 p, vec2 uv_coord) {
            vec3 displaced = p;
            
            // Smoothly clamped velocity for elastic warping
            float clampedVel = clamp(uVelocity * 0.002, -0.15, 0.15);
            
            // 1. Natural cylindrical bend along the Y-axis (direction of travel)
            // Top and bottom edges curve backwards in Z, centered around uv.y = 0.5
            float cylinderBend = sin(uv_coord.y * 3.14159);
            displaced.z -= cylinderBend * abs(clampedVel) * 0.55;
            
            // 2. Drag-lag in Y-axis (disabled to prevent italic tilting)
            // displaced.y -= cylinderBend * clampedVel * 0.15;
            
            // 3. Subtle flapping/fluttering wave animation
            float wave = sin(uv_coord.x * 4.0 - uTime * 3.0) * cos(uv_coord.y * 3.0 - uTime * 2.0);
            displaced.z += wave * 0.015;
            
            // 4. Physical mouse indentation: cursor acts like a soft press into depth
            float safeWidth = max(0.001, uWidth);
            float safeHeight = max(0.001, uHeight);
            vec2 posScaled = displaced.xy * vec2(safeWidth, safeHeight);
            vec2 mouseScaled = uMouse * vec2(safeWidth, safeHeight);
            float dist = distance(posScaled, mouseScaled);
            
            // Proximity influence: 1.2 unit radius
            float influence = smoothstep(1.2, 0.0, dist);
            float mouseDent = -0.12 * influence;
            
            // Push vertices slightly outward away from the cursor
            vec2 dir = posScaled - mouseScaled;
            float len = length(dir);
            vec2 pushWorld = (dir / (len + 0.0001)) * influence * 0.03;
            displaced.xy += pushWorld / vec2(safeWidth, safeHeight);
            
            displaced.z += mouseDent;
            return displaced;
          }

          void main() {
            vUv = uv;
            
            // Calculate displaced position in local space
            vec3 displacedPos = getDisplacedPosition(position, uv);
            
            // Finite differences to calculate accurate local surface normal
            float eps = 0.01;
            vec3 displacedPosX = getDisplacedPosition(position + vec3(eps, 0.0, 0.0), uv + vec2(eps, 0.0));
            vec3 displacedPosY = getDisplacedPosition(position + vec3(0.0, eps, 0.0), uv + vec2(0.0, eps));
            
            vec3 tangent = displacedPosX - displacedPos;
            vec3 bitangent = displacedPosY - displacedPos;
            vec3 localNormal = normalize(cross(tangent, bitangent));
            
            // Transform normal to view space for lighting calculations
            vNormal = normalize(normalMatrix * localNormal);
            
            // Transform position to view-space
            vec4 mvPosition = modelViewMatrix * vec4(displacedPos, 1.0);
            vViewPosition = -mvPosition.xyz;
            
            // 5. Viewport-space edge Z-warping (Dynamic S-curve cylinder)
            // Keep the center 75% of the screen perfectly flat, and only bend backwards near the extreme edges.
            float absX = abs(mvPosition.x);
            float threshold = uViewportWidth * 0.38; // Dynamic threshold based on screen width
            float excessX = max(0.0, absX - threshold);
            
            // Disable Z-warping on the left side of the first card
            if (uIndex == 0.0 && mvPosition.x < 0.0) {
              excessX = 0.0;
            }
            
            // Gentle Z-warp at the very borders of the viewport
            float edgeBendFactor = 0.45;
            mvPosition.z -= (excessX * excessX * edgeBendFactor) + (mvPosition.y * mvPosition.y * 0.01);
            
            // Extreme fluid stretch (disabled to prevent italic tilting)
            // float clampedVel = clamp(uVelocity * 0.002, -0.15, 0.15);
            // float distSqX = mvPosition.x * mvPosition.x;
            // mvPosition.x -= distSqX * clampedVel * 0.15;
            
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={`
          uniform sampler2D uTexture;
          uniform float uOpacity;
          uniform float uTime;
          uniform float uVelocity;
          uniform float uWidth;
          uniform float uHeight;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewPosition;

          // Simple pseudorandom noise for tactile grain
          float noise(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          // Signed Distance Field of a rounded box
          float sdRoundedBox(vec2 p, vec2 b, vec4 r) {
            vec2 q = abs(p) - b + vec2(r.x);
            return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r.x;
          }

          void main() {
            // 1. Calculate local coordinates mapped to world units for SDF boundary
            vec2 p = (vUv - 0.5) * vec2(uWidth, uHeight);
            
            // Corner radius of 0.12 units in world space (approx 12px)
            float cornerRadius = 0.12;
            vec2 extents = vec2(uWidth, uHeight) * 0.5;
            
            // Calculate distance to rounded box edge
            float dist = sdRoundedBox(p, extents, vec4(cornerRadius));
            
            // 2. Discard pixels outside the rounded box with clean antialiasing
            float edgeAA = 0.008; // width of border anti-aliasing
            float mask = 1.0 - smoothstep(-edgeAA, edgeAA, dist);
            if (mask < 0.01) discard;
            
            // 3. Chromatic Aberration (RGB split) linked to scroll velocity
            float clampedVel = clamp(uVelocity * 0.002, -0.15, 0.15);
            vec2 chromaticShift = vec2(clampedVel * 0.045, 0.0);
            
            float texR = texture2D(uTexture, vUv + chromaticShift).r;
            float texG = texture2D(uTexture, vUv).g;
            float texB = texture2D(uTexture, vUv - chromaticShift).b;
            vec4 texColor = vec4(texR, texG, texB, 1.0);
            
            // 4. Shading & Lighting (Wrapped Studio Diffuse + Specular Gloss)
            vec3 normal = normalize(vNormal);
            vec3 viewDir = normalize(vViewPosition);
            vec3 lightDir = normalize(vec3(0.3, 0.5, 0.8));
            
            float wrapDiffuse = max(0.0, dot(normal, lightDir) * 0.7 + 0.3);
            float ambient = 0.45;
            float lightIntensity = ambient + wrapDiffuse * 0.55;
            
            vec3 halfDir = normalize(lightDir + viewDir);
            float spec = pow(max(0.0, dot(normal, halfDir)), 24.0);
            float specularIntensity = spec * 0.18;
            
            // Fresnel rim reflection
            float fresnel = pow(1.0 - max(0.0, dot(normal, viewDir)), 4.0);
            float rimLight = fresnel * 0.22;
            
            vec3 litColor = texColor.rgb * lightIntensity + vec3(specularIntensity + rimLight);
            
            // 5. Glassmorphic Inner Border
            // Border runs slightly inside the SDF edge (dist < 0.0)
            float borderThickness = 0.022;
            float borderMask = smoothstep(-borderThickness - edgeAA, -borderThickness + edgeAA, dist) * (1.0 - smoothstep(-edgeAA, edgeAA, dist));
            
            // Glow color catchesSpecular light
            vec3 borderColor = vec3(1.0) * (0.85 + spec * 0.4);
            litColor = mix(litColor, borderColor, borderMask * 0.65);
            
            // 6. Tactile Paper/Frosted Grain Noise
            float grainValue = noise(vUv * 900.0 + sin(uTime)) * 2.0 - 1.0;
            litColor += vec3(grainValue) * 0.035;
            
            gl_FragColor = vec4(litColor, mask * uOpacity);
          }
        `}
        uniforms={useMemo(
          () => ({
            uTexture: { value: activeTexture },
            uTime: { value: 0 },
            uVelocity: { value: 0 },
            uOpacity: { value: 0.0 },
            uWidth: { value: 3.6 },
            uHeight: { value: 2.0 },
            uViewportWidth: { value: 10.0 },
            uIndex: { value: index },
            uMouse: { value: new THREE.Vector2(0, 0) },
          }),
          [activeTexture, index],
        )}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
};

// 4. Clean Studio Canvas Wrapper
export default function Canvas3D({
  loading = false,
  bgAppsRef,
  logoPosition = SITE_CONFIG.three.position,
  logoScale = SITE_CONFIG.three.scaleMultiplier,
  logoDensitySpacing = SITE_CONFIG.three.densitySpacing,
  logoParticleSize = SITE_CONFIG.three.particleSize,
  logoParticleColor = SITE_CONFIG.three.particleColor,
  logoIdleSpeed = SITE_CONFIG.three.idleSpeed,
  logoIdleAmplitude = SITE_CONFIG.three.idleAmplitude,
  logoMouseRadius = SITE_CONFIG.three.mouseRadius,
  logoMouseForce = SITE_CONFIG.three.mouseForce,
  logoSpringBase = SITE_CONFIG.three.springBase,
  logoSpringGrowth = SITE_CONFIG.three.springGrowth,
  logoDamping = SITE_CONFIG.three.damping,
}: {
  loading?: boolean;
  bgAppsRef?: React.RefObject<HTMLDivElement | null>;
  logoPosition?: [number, number, number];
  logoScale?: number;
  logoDensitySpacing?: number;
  logoParticleSize?: number;
  logoParticleColor?: string;
  logoIdleSpeed?: number;
  logoIdleAmplitude?: number;
  logoMouseRadius?: number;
  logoMouseForce?: number;
  logoSpringBase?: number;
  logoSpringGrowth?: number;
  logoDamping?: number;
}) {
  const [eventSource, setEventSource] = useState<HTMLElement | undefined>(
    undefined,
  );

  useEffect(() => {
    const el = document.getElementById("canvas-container");
    if (el) setEventSource(el);
  }, []);

  return (
    <>
      <div
        id="canvas-container"
        style={{
          position: "fixed",
          display: "block",
          inset: 0,
          width: "100%",
          height: "100%",
          zIndex: -1,
          pointerEvents: "none",
        }}
      >
        <div
          ref={bgAppsRef}
          className="bg-apps-title"
          style={{
            position: "absolute",
            left: "calc(100% - 18vw - 460px)",
            width: "auto",
            whiteSpace: "nowrap",
            top: "14vh",
            display: "none",
            alignItems: "center",
            justifyContent: "flex-start",
            fontSize: "clamp(6.4rem, 17.6vw, 12.16rem)",
            color: "#ffffff",
            opacity: 0,
            WebkitMaskImage:
              "linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.15) 100%)",
            pointerEvents: "none",
            zIndex: 0,
            fontWeight: "800",
            letterSpacing: "normal",
            overflow: "visible",
            lineHeight: 1,
          }}
        >
          {["A", "P", "P", "S"].map((char, idx) => (
            <span
              key={idx}
              className="bg-apps-char-outer"
              style={{
                display: "inline-block",
                overflow: "hidden",
                height: "1.2em",
                lineHeight: "1.2em",
                verticalAlign: "bottom",
                letterSpacing: "normal",
                flexShrink: 0, // Prevent flex-shrink from squishing and clipping letters
                marginRight: idx < 3 ? "-0.1em" : "0", // Pull letters closer horizontally
              }}
            >
              <span
                className="bg-apps-char-inner"
                style={{
                  display: "inline-block",
                  letterSpacing: "normal",
                  paddingRight: "0.1em", // Expands hardware layer for italic slant
                  transform: "translateY(100%)",
                  willChange: "transform",
                }}
              >
                {char}
              </span>
            </span>
          ))}
        </div>
        <FluidSimulation
          opacity={0.85}
          dissipation={0.94}
          velocityDissipation={0.965}
          splatRadius={0.0015}
        />
        <Canvas
          frameloop="always"
          eventSource={eventSource}
          eventPrefix="client"
          camera={{
            position: [0, 0, SITE_CONFIG.three.cameraZ],
            fov: SITE_CONFIG.three.cameraFov,
          }}
          dpr={[1, 2]}
          style={{
            width: "100%",
            height: "100%",
          }}
        >
          <ambientLight intensity={0.5} />
          <directionalLight position={[5, 8, 5]} intensity={1.8} />
          <pointLight position={[-4, 3, 3]} intensity={1.2} />
          {/* <StarParticles
            offsetX={-2.5}
            offsetY={-2.3}
            scale={0.005}
            particleSize={0.05}
            density={1}
            count={500}
          /> */}
          {/* <StarParticles
            offsetX={4}
            offsetY={-2.5}
            scale={0.005}
            particleSize={0.05}
            density={4}
            count={500}
          /> */}
          {/* <StarParticles
            offsetX={-3.5}
            offsetY={-2}
            scale={0.005}
            particleSize={0.05}
            density={4}
            count={500}
          /> */}
          <ParticleText
            loading={loading}
            position={logoPosition}
            scaleMultiplier={logoScale}
            densitySpacing={logoDensitySpacing}
            particleSize={logoParticleSize}
            particleColor={logoParticleColor}
            idleSpeed={logoIdleSpeed}
            idleAmplitude={logoIdleAmplitude}
            mouseRadius={logoMouseRadius}
            mouseForce={logoMouseForce}
            springBase={logoSpringBase}
            springGrowth={logoSpringGrowth}
            damping={logoDamping}
          />
          {SITE_CONFIG.works.items.map((item, idx) => (
            <WavingPaper
              key={item.id}
              itemId={item.id}
              url={`/assets/website-pics/${item.id}.png`}
              index={idx}
            />
          ))}
          <SceneController />
        </Canvas>
      </div>

      <div
        id="phone-container"
        style={{
          position: "fixed",
          display: "block",
          inset: 0,
          width: "100%",
          height: "100%",
          zIndex: 5,
          pointerEvents: "none",
        }}
      >
        <PhoneHTML />
      </div>

      {/* Fixed Full-Screen WebGL Subpixel & Matrix Shader Overlay */}
      <ScreenShaderOverlay zoomProgress={0} matrixProgress={0} />

      {/* Dev Menu */}
      <FluidDevMenu />
    </>
  );
}
