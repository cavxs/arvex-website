"use client";

import React, { useRef, useMemo, useEffect, useState, useImperativeHandle } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { Point3D, TimelineSegment } from "./types";

export interface ShapeMorpherProps {
  /**
   * Named coordinate maps for all shapes. Points in these shapes must be pre-aligned and sorted.
   */
  shapes: Record<string, Point3D[]>;

  /**
   * Key of the shape to calculate the initial curve deflection directions and distances.
   */
  primaryShapeKey?: string;

  /**
   * The current active segment for scrolling/timeline transitions.
   */
  activeSegment?: TimelineSegment;

  /**
   * Optional dynamic callback to retrieve the active timeline segment on every frame.
   * This prevents React re-renders during high-frequency scroll or time updates.
   */
  getSegment?: () => TimelineSegment | null | undefined;

  /**
   * Direct target key. If set, morphs dynamically towards this shape.
   */
  activeShape?: string;

  /**
   * Raw custom target coordinates. Overrides activeSegment and activeShape morphs.
   */
  targetPositions?: Float32Array;

  /**
   * Page loading state. Delays the entry transition until false.
   */
  loading?: boolean;

  /**
   * Duration in seconds for the initial entry dispersion transition.
   * @default 3.5
   */
  entryDuration?: number;

  /**
   * Duration in seconds for the state-based activeShape morph transition.
   * @default 1.5
   */
  morphDuration?: number;

  // Particle Material Configs
  particleSize?: number;
  particleColor?: string;
  particleOpacity?: number;

  // Physics Configs
  idleSpeed?: number;
  idleAmplitude?: number;
  mouseRadius?: number;
  mouseForce?: number;
  springBase?: number;
  springGrowth?: number;
  damping?: number;

  // Custom Texture Map
  textureMap?: THREE.Texture;

  /**
   * Controlled dispersion / assemble / disassemble progress (0.0 = fully assembled, 1.0 = fully scattered).
   */
  scatterProgress?: number;
}

// ─── FLYWEIGHT PATTERN IMPLEMENTATION FOR PARTICLE TEXTURE ─────────────────
// Shared singleton texture Flyweight across all particle component instances
let globalParticleTextureFlyweight: THREE.CanvasTexture | null = null;

const getParticleTextureFlyweight = (): THREE.CanvasTexture | null => {
  if (typeof window === "undefined") return null;
  if (!globalParticleTextureFlyweight) {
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
    globalParticleTextureFlyweight = new THREE.CanvasTexture(canvas);
  }
  return globalParticleTextureFlyweight;
};

const ShapeMorpher = React.forwardRef<THREE.Group, ShapeMorpherProps>((props, ref) => {
  const {
    shapes,
    primaryShapeKey,
    activeSegment,
    getSegment,
    activeShape,
    targetPositions,
    loading = false,
    entryDuration = 3.5,
    morphDuration = 1.5,
    particleSize = 0.06,
    particleColor = "#0a0a0c",
    particleOpacity = 0.95,
    idleSpeed = 1.5,
    idleAmplitude = 0.04,
    mouseRadius = 0.6,
    mouseForce = 0.3,
    springBase = 0.01,
    springGrowth = 0.05,
    damping = 0.82,
    textureMap,
    scatterProgress = 0.0,
  } = props;

  const pointsRef = useRef<THREE.Points>(null);
  const internalGroupRef = useRef<THREE.Group>(null);
  const { viewport } = useThree();

  // Expose internal group ref to parent's forwarded ref
  useImperativeHandle(ref, () => internalGroupRef.current!);

  // Normalize mouse coordinates internally for self-containment
  const mouse = useRef({ x: -999, y: -999 });
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // Use Flyweight particle texture singleton
  const activeTexture = textureMap || getParticleTextureFlyweight();

  // Track shape morph state
  const prevShapeKey = useRef<string>("");
  const currentShapeKey = useRef<string>("");
  const morphProgress = useRef({ value: 1.0 });

  // Watch for activeShape changes to trigger morph animations
  useEffect(() => {
    if (activeShape && shapes[activeShape]) {
      if (currentShapeKey.current === "") {
        // First initialization
        currentShapeKey.current = activeShape;
        prevShapeKey.current = activeShape;
        morphProgress.current.value = 1.0;
      } else if (currentShapeKey.current !== activeShape) {
        prevShapeKey.current = currentShapeKey.current;
        currentShapeKey.current = activeShape;
        morphProgress.current.value = 0.0;
        
        gsap.to(morphProgress.current, {
          value: 1.0,
          duration: morphDuration,
          ease: "power3.out",
          overwrite: "auto",
        });
      }
    }
  }, [activeShape, shapes, morphDuration]);

  // Pre-flatten shapes into Float32Array to avoid object lookups and allocations in useFrame
  const flatShapes = useMemo(() => {
    const result: Record<string, Float32Array> = {};
    for (const [key, pts] of Object.entries(shapes)) {
      const arr = new Float32Array(pts.length * 3);
      for (let i = 0; i < pts.length; i++) {
        arr[i * 3] = pts[i].x;
        arr[i * 3 + 1] = pts[i].y;
        arr[i * 3 + 2] = pts[i].z;
      }
      result[key] = arr;
    }
    return result;
  }, [shapes]);

  // Points metadata & state buffers
  const [pointsData, setPointsData] = useState<{
    particleCount: number;
    positions: Float32Array;
    velocitiesX: Float32Array;
    velocitiesY: Float32Array;
    velocitiesZ: Float32Array;
    currentPositions: Float32Array;
    curveAngles: Float32Array;
    curveAmplitudes: Float32Array;
    progressShifts: Float32Array;
    randomOffsets: Float32Array;
    phaseOffsets: Float32Array;
  } | null>(null);

  // Initialize and rebuild coordinates on shapes updates
  useEffect(() => {
    const keys = Object.keys(shapes);
    if (keys.length === 0) return;

    const baseKey = primaryShapeKey && shapes[primaryShapeKey] ? primaryShapeKey : keys[0];
    const basePoints = shapes[baseKey];
    const pCount = basePoints.length;

    const curveAngles = new Float32Array(pCount);
    const curveAmplitudes = new Float32Array(pCount);
    const positions = new Float32Array(pCount * 3);
    const currentPositions = new Float32Array(pCount * 3);
    const velocitiesX = new Float32Array(pCount);
    const velocitiesY = new Float32Array(pCount);
    const velocitiesZ = new Float32Array(pCount);
    const progressShifts = new Float32Array(pCount);
    const randomOffsets = new Float32Array(pCount);
    const phaseOffsets = new Float32Array(pCount);

    for (let i = 0; i < pCount; i++) {
      const pt = basePoints[i];

      // Base direction pointing away from center (x=0) and creating elegant curves
      let angle = 0;
      if (pt.x < -0.8) {
        angle = Math.PI + (Math.random() - 0.5) * 1.5;
      } else if (pt.x > 0.8) {
        angle = (Math.random() - 0.5) * 1.5;
      } else {
        angle = (Math.random() > 0.5 ? 1 : -1) * (Math.PI / 2 + (Math.random() - 0.5) * 1.0);
      }
      curveAngles[i] = angle;

      const distFromCenter = Math.abs(pt.x);
      curveAmplitudes[i] = 1.0 + Math.random() * 2.5 + distFromCenter * 0.8;

      progressShifts[i] = (i / pCount) * 0.35;
      randomOffsets[i] = Math.random() - 0.5;
      phaseOffsets[i] = Math.random() * Math.PI * 2;

      // Start scattered/dispersed in 3D space
      const rx = (Math.random() - 0.5) * 20;
      const ry = (Math.random() - 0.5) * 15;
      const rz = (Math.random() - 0.5) * 4 - 8;

      positions[i * 3] = rx;
      positions[i * 3 + 1] = ry;
      positions[i * 3 + 2] = rz;

      currentPositions[i * 3] = rx;
      currentPositions[i * 3 + 1] = ry;
      currentPositions[i * 3 + 2] = rz;
    }

    setPointsData({
      particleCount: pCount,
      positions,
      velocitiesX,
      velocitiesY,
      velocitiesZ,
      currentPositions,
      curveAngles,
      curveAmplitudes,
      progressShifts,
      randomOffsets,
      phaseOffsets,
    });

    // Reset morph tracking
    if (activeShape && shapes[activeShape]) {
      currentShapeKey.current = activeShape;
      prevShapeKey.current = activeShape;
    } else {
      currentShapeKey.current = baseKey;
      prevShapeKey.current = baseKey;
    }
    morphProgress.current.value = 1.0;
  }, [shapes, primaryShapeKey]);

  // Animate the initial entry transition from loading -> loaded
  const entryProgress = useRef({ value: 0.0 });
  useEffect(() => {
    if (!loading && pointsData) {
      gsap.to(entryProgress.current, {
        value: 1.0,
        duration: entryDuration,
        ease: "power3.out",
      });
    }
  }, [loading, pointsData, entryDuration]);

  // Frame update physics loop
  useFrame((state) => {
    if (!pointsRef.current || !pointsData) return;

    // Execution Culling: Skip heavy CPU particle physics loop if particles are transparent / hidden
    const mat = pointsRef.current.material as THREE.PointsMaterial;
    if (mat && mat.opacity <= 0.001) return;

    const posAttr = pointsRef.current.geometry.attributes.position.array as Float32Array;
    
    // Use R3F state.pointer for 100% accurate normalized pointer coordinates dead-centered on cursor
    const pointerX = state.pointer ? state.pointer.x : mouse.current.x;
    const pointerY = state.pointer ? state.pointer.y : mouse.current.y;

    const tempMouseVec = new THREE.Vector3(
      (pointerX * state.viewport.width) / 2,
      (pointerY * state.viewport.height) / 2,
      0
    );
    pointsRef.current.worldToLocal(tempMouseVec);
    const mouseX = tempMouseVec.x;
    const mouseY = tempMouseVec.y;

    const {
      particleCount,
      currentPositions,
      velocitiesX,
      velocitiesY,
      velocitiesZ,
      curveAngles,
      curveAmplitudes,
      progressShifts,
      randomOffsets,
      phaseOffsets,
    } = pointsData;

    const repulsionRadiusSq = mouseRadius * mouseRadius;
    const time = state.clock.getElapsedTime();
    const tProgress = entryProgress.current.value;

    const currentSegment = getSegment ? getSegment() : activeSegment;

    // Cache keys outside the high-frequency loop to prevent massive garbage collection overhead and lag
    const defaultShapeKey = Object.keys(shapes)[0] || "";
    const stateFromKey = prevShapeKey.current || defaultShapeKey;
    const stateToKey = currentShapeKey.current || defaultShapeKey;

    const fromArr = flatShapes[stateFromKey];
    const toArr = flatShapes[stateToKey];
    const segmentFromArr = currentSegment ? flatShapes[currentSegment.from] : null;
    const segmentToArr = currentSegment ? flatShapes[currentSegment.to] : null;

    for (let i = 0; i < particleCount; i++) {
      const idx = i * 3;
      let x = currentPositions[idx];
      let y = currentPositions[idx + 1];
      let z = currentPositions[idx + 2];

      let tx = 0;
      let ty = 0;
      let tz = 0;

      // 1. Determine Interpolation Target
      if (targetPositions) {
        // Direct Float32Array target override
        tx = targetPositions[idx];
        ty = targetPositions[idx + 1];
        tz = targetPositions[idx + 2];
      } else if (currentSegment && segmentFromArr && segmentToArr) {
        // Scroll/Timeline Segment Mode
        const progressShift = progressShifts[i];
        const sp = Math.min(1.0, Math.max(0.0, (currentSegment.progress - progressShift) * 1.53846153846));

        const fx = segmentFromArr[idx];
        const fy = segmentFromArr[idx + 1];
        const fz = segmentFromArr[idx + 2];

        tx = fx + (segmentToArr[idx] - fx) * sp;
        ty = fy + (segmentToArr[idx + 1] - fy) * sp;
        tz = fz + (segmentToArr[idx + 2] - fz) * sp;

        // Apply Curved Offset Paths if requested
        if (currentSegment.applyCurves) {
          const curveFactor = Math.sin(Math.PI * sp);
          const offsetX = curveAmplitudes[i] * Math.cos(curveAngles[i]) * curveFactor;
          const offsetY = curveAmplitudes[i] * Math.sin(curveAngles[i]) * curveFactor;
          const offsetZ = curveAmplitudes[i] * 0.45 * curveFactor;

          tx += offsetX;
          ty += offsetY;
          tz += (i % 2 === 0 ? offsetZ : -offsetZ);
        }
      } else if (fromArr && toArr) {
        // State-based Active Shape Mode
        const progressShift = progressShifts[i];
        const sp = Math.min(1.0, Math.max(0.0, (morphProgress.current.value - progressShift) * 1.53846153846));

        const fx = fromArr[idx];
        const fy = fromArr[idx + 1];
        const fz = fromArr[idx + 2];

        tx = fx + (toArr[idx] - fx) * sp;
        ty = fy + (toArr[idx + 1] - fy) * sp;
        tz = fz + (toArr[idx + 2] - fz) * sp;
      }

      // Apply assemble/disassemble scatter offsets
      if (scatterProgress > 0.001) {
        const scatterDist = curveAmplitudes[i] * 4.0 * scatterProgress;
        const scatterX = Math.cos(curveAngles[i]) * scatterDist;
        const scatterY = Math.sin(curveAngles[i]) * scatterDist;
        const scatterZ = (i % 2 === 0 ? 1 : -1) * (curveAmplitudes[i] * 1.8 * scatterProgress);

        tx += scatterX;
        ty += scatterY;
        tz += scatterZ;
      }

      // 2. Optimized Single Sine Wave Offset Calculations
      const phase = time * idleSpeed + phaseOffsets[i];
      const sinVal = Math.sin(phase);
      const waveX = sinVal * idleAmplitude;
      const waveY = Math.sin(phase + 1.5) * (idleAmplitude * 0.75);
      const waveZ = Math.sin(phase + 3.0) * (idleAmplitude * 1.4);

      const dxMouse = x - mouseX;
      const dyMouse = y - mouseY;
      const distMouseSq = dxMouse * dxMouse + dyMouse * dyMouse;

      // 3. Physics Sleep (Skips calculations when particle is settled, keeps waves running)
      if (tProgress > 0.99 && morphProgress.current.value > 0.99 && scatterProgress <= 0.001) {
        const isSettled = Math.abs(tx - x) < 0.01 && Math.abs(ty - y) < 0.01 && Math.abs(tz - z) < 0.01;
        const isStill = Math.abs(velocitiesX[i]) < 0.005 && Math.abs(velocitiesY[i]) < 0.005;

        if (isSettled && isStill && distMouseSq > repulsionRadiusSq) {
          currentPositions[idx] = tx;
          currentPositions[idx + 1] = ty;
          currentPositions[idx + 2] = tz;
          
          posAttr[idx] = tx + waveX;
          posAttr[idx + 1] = ty + waveY;
          posAttr[idx + 2] = tz + waveZ;

          velocitiesX[i] = 0;
          velocitiesY[i] = 0;
          velocitiesZ[i] = 0;
          continue;
        }
      }

      // 4. Spring Forces calculation
      const springConst = springBase + tProgress * springGrowth;
      let ax = (tx - x) * springConst;
      let ay = (ty - y) * springConst;
      let az = (tz - z) * springConst;

      // 5. Mouse Repulsion Force
      if (distMouseSq < repulsionRadiusSq) {
        const dist = Math.sqrt(distMouseSq);
        const force = (mouseRadius - dist) / mouseRadius;
        const invDist = 1.0 / (dist || 0.001);
        ax += dxMouse * invDist * force * mouseForce;
        ay += dyMouse * invDist * force * mouseForce;
        az += randomOffsets[i] * force * (mouseForce * 0.45);
      }

      // Update Velocities & Apply Damping
      velocitiesX[i] = velocitiesX[i] * damping + ax;
      velocitiesY[i] = velocitiesY[i] * damping + ay;
      velocitiesZ[i] = velocitiesZ[i] * damping + az;

      // Premium Speed Cap to prevent chaotic explosions
      const maxVel = 0.15;
      const velSq = velocitiesX[i] * velocitiesX[i] + velocitiesY[i] * velocitiesY[i] + velocitiesZ[i] * velocitiesZ[i];
      if (velSq > maxVel * maxVel) {
        const vel = Math.sqrt(velSq);
        velocitiesX[i] = (velocitiesX[i] / vel) * maxVel;
        velocitiesY[i] = (velocitiesY[i] / vel) * maxVel;
        velocitiesZ[i] = (velocitiesZ[i] / vel) * maxVel;
      }

      // Update Current Positions
      x += velocitiesX[i];
      y += velocitiesY[i];
      z += velocitiesZ[i];

      currentPositions[idx] = x;
      currentPositions[idx + 1] = y;
      currentPositions[idx + 2] = z;

      // Apply Idle Waves to position buffer directly
      posAttr[idx] = x + waveX;
      posAttr[idx + 1] = y + waveY;
      posAttr[idx + 2] = z + waveZ;
    }

    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  if (!pointsData) return null;

  return (
    <group ref={internalGroupRef}>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[pointsData.positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={particleSize}
          sizeAttenuation
          color={particleColor}
          transparent
          opacity={particleOpacity}
          depthWrite={false}
          map={activeTexture || undefined}
          alphaTest={0.001}
        />
      </points>
    </group>
  );
});

ShapeMorpher.displayName = "ShapeMorpher";

export default ShapeMorpher;
