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
   * Can be passed as a ref to avoid expensive re-renders when tracking scroll progress.
   */
  scatterProgress?: number | React.MutableRefObject<number>;

  /**
   * Whether to use the global window mouse coordinates instead of R3F's state.pointer.
   * Useful when the canvas has pointerEvents: "none".
   */
  useGlobalMouse?: boolean;

  /**
   * Gravity & fluid simulation settings when activeShape is "idle"
   */
  fluidIdle?: boolean;
  fluidFloorY?: number | null;
  fluidGravity?: number;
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
    useGlobalMouse = false,
    fluidIdle = false,
    fluidFloorY = null,
    fluidGravity = 0.004,
  } = props;

  const pointsRef = useRef<THREE.Points>(null);
  const internalGroupRef = useRef<THREE.Group>(null);
  const { viewport } = useThree();

  // Expose internal group ref to parent's forwarded ref
  useImperativeHandle(ref, () => internalGroupRef.current!);

  // Normalize mouse coordinates internally for self-containment
  const mouse = useRef({ x: -999, y: -999 });
  const prevMouseX = useRef(0);
  const prevMouseY = useRef(0);
  const tempPositionsRef = useRef<Float32Array | null>(null);
  const mouseInfluence = useRef(0.0);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    const handleMouseLeave = () => {
      mouse.current.x = -999;
      mouse.current.y = -999;
    };
    window.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseleave", handleMouseLeave);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  // Use Flyweight particle texture singleton
  const activeTexture = textureMap || getParticleTextureFlyweight();

  // Track shape morph state
  const prevShapeKey = useRef<string>("");
  const currentShapeKey = useRef<string>("");
  const morphProgress = useRef({ value: 1.0 });

  // Watch for activeShape changes to trigger morph animations
  useEffect(() => {
    if (!activeShape) {
      currentShapeKey.current = "";
      return;
    }
    if (activeShape && shapes[activeShape]) {
      if (currentShapeKey.current === "") {
        // First initialization when activeShape becomes defined
        prevShapeKey.current = primaryShapeKey || Object.keys(shapes)[0] || activeShape;
        currentShapeKey.current = activeShape;
        morphProgress.current.value = 0.0;
        
        gsap.to(morphProgress.current, {
          value: 1.0,
          duration: morphDuration,
          ease: "power3.out",
          overwrite: "auto",
        });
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
  }, [activeShape, shapes, morphDuration, primaryShapeKey]);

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

  // Pre-allocated spatial grid buffers for O(N) fluid particle-particle collisions
  const spatialGrid = useMemo(() => {
    if (!pointsData) return null;
    return {
      head: new Int16Array(100),
      next: new Int16Array(pointsData.particleCount),
    };
  }, [pointsData]);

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
      let rx = (Math.random() - 0.5) * 20;
      let ry = (Math.random() - 0.5) * 15;
      let rz = (Math.random() - 0.5) * 4 - 8;

      if (fluidIdle) {
        // Start high up in the sky with a wide vertical spread, forming a stream waterfall!
        rx = (Math.random() - 0.5) * 6.0;
        ry = 4.0 + Math.random() * 15.0; // wide height spread for waterfall stream
        rz = (Math.random() - 0.5) * 0.2;
      }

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
    
    // Use window listener mouse ref to prevent default (0,0) R3F phantom mouse repelling
    const pointerX = mouse.current.x;
    const pointerY = mouse.current.y;

    const tempMouseVec = new THREE.Vector3(
      (pointerX * state.viewport.width) / 2,
      (pointerY * state.viewport.height) / 2,
      0
    );
    if (pointsRef.current) {
      pointsRef.current.updateMatrixWorld(true);
      pointsRef.current.worldToLocal(tempMouseVec);
    }
    const mouseX = tempMouseVec.x;
    const mouseY = tempMouseVec.y;

    let mouseVelX = 0;
    let mouseVelY = 0;
    if (Math.abs(mouseX) < 100 && Math.abs(prevMouseX.current) < 100) {
      mouseVelX = mouseX - prevMouseX.current;
      mouseVelY = mouseY - prevMouseY.current;
    }
    prevMouseX.current = mouseX;
    prevMouseY.current = mouseY;

    const isFluidActive = activeShape === "idle" && fluidIdle;
    const mouseSpeed = Math.sqrt(mouseVelX * mouseVelX + mouseVelY * mouseVelY);
    const targetInfluence = mouseSpeed > 0.015 ? 1.0 : 0.05;
    mouseInfluence.current = THREE.MathUtils.lerp(
      mouseInfluence.current,
      targetInfluence,
      isFluidActive ? 0.06 : 1.0
    );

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

    if (!tempPositionsRef.current || tempPositionsRef.current.length !== particleCount * 3) {
      tempPositionsRef.current = new Float32Array(particleCount * 3);
    }
    const tempPositions = tempPositionsRef.current;
    tempPositions.set(currentPositions);

    // Scale-aware repulsion radius so cursor repulsion bubble stays consistent regardless of model scale
    const groupScaleX = pointsRef.current ? pointsRef.current.scale.x * (internalGroupRef.current ? internalGroupRef.current.scale.x : 1.0) : 1.0;
    const influenceFactor = isFluidActive ? mouseInfluence.current : 1.0;
    const effectiveMouseRadius = (mouseRadius * influenceFactor) / (groupScaleX || 1.0);
    const repulsionRadiusSq = effectiveMouseRadius * effectiveMouseRadius;
    const time = state.clock.getElapsedTime();
    const tProgress = entryProgress.current.value;

    const groupScaleY = pointsRef.current ? pointsRef.current.scale.y * (internalGroupRef.current ? internalGroupRef.current.scale.y : 1.0) : 1.0;
    const bottomY = -(state.viewport.height / 2) / (groupScaleY || 1.0);
    const floorY = fluidFloorY !== null ? fluidFloorY : (bottomY + 0.35);

    const currentSegment = getSegment ? getSegment() : activeSegment;

    // Cache keys outside the high-frequency loop to prevent massive garbage collection overhead and lag
    const defaultShapeKey = Object.keys(shapes)[0] || "";
    const stateFromKey = prevShapeKey.current || defaultShapeKey;
    const stateToKey = currentShapeKey.current || defaultShapeKey;

    const fromArr = flatShapes[stateFromKey];
    const toArr = flatShapes[stateToKey];
    const segmentFromArr = currentSegment ? flatShapes[currentSegment.from] : null;
    const segmentToArr = currentSegment ? flatShapes[currentSegment.to] : null;

    if (!fromArr || !toArr) return;

    const t = morphProgress.current.value;

    if (isFluidActive && spatialGrid) {
      const { head, next } = spatialGrid;
      head.fill(-1);

      const boundX = (state.viewport.width / 2) / (groupScaleX || 1.0);
      const paddingX = 0.25;
      const limitX = boundX - paddingX;

      for (let i = 0; i < particleCount; i++) {
        const px = currentPositions[i * 3];
        let bin = Math.floor(((px + limitX) / (2 * limitX)) * 100);
        if (bin < 0) bin = 0;
        if (bin >= 100) bin = 99;
        next[i] = head[bin];
        head[bin] = i;
      }
    }

    const currentScatterProgress = typeof scatterProgress === "number" ? scatterProgress : scatterProgress.current;
    const scatter = currentScatterProgress;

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
      if (scatter > 0.001) {
        const scatterDist = curveAmplitudes[i] * 5.0 * scatter;
        const scatterX = Math.cos(curveAngles[i]) * scatterDist;
        const scatterY = Math.sin(curveAngles[i]) * scatterDist;
        const scatterZ = (i % 2 === 0 ? 1 : -1) * (curveAmplitudes[i] * 2.0 * scatter);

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
      if (!isFluidActive && tProgress > 0.99 && morphProgress.current.value > 0.99 && scatter <= 0.001) {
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

      // 4. Forces calculation
      let ax = 0;
      let ay = 0;
      let az = 0;

      if (isFluidActive) {
        // Gravity force acting downwards
        ay -= fluidGravity;

        // Micro-turbulence / Brownian noise to simulate fluid shimmer
        ax += (Math.random() - 0.5) * 0.0012;
        ay += (Math.random() - 0.5) * 0.0006;

        // Slide drag / air resistance
        velocitiesX[i] *= 0.995;
        velocitiesY[i] *= 0.995;

        // ─── OPTIMIZED O(N) SPATIAL COLLISION REPULSION ───
        if (spatialGrid && tempPositions) {
          const { head, next } = spatialGrid;
          // Determine bin index for particle i
          const boundX = (state.viewport.width / 2) / (groupScaleX || 1.0);
          const paddingX = 0.25;
          const limitX = boundX - paddingX;
          let bin = Math.floor(((x + limitX) / (2 * limitX)) * 100);
          if (bin < 0) bin = 0;
          if (bin >= 100) bin = 99;

          // Define responsive particle repulsion radius (large for high volume filling effect)
          const colRadius = particleSize * 3.5;
          const colRadiusSq = colRadius * colRadius;
          const repulsionStrength = 0.08; // balanced for soft-core SPH stacking

          const startBin = Math.max(0, bin - 1);
          const endBin = Math.min(99, bin + 1);

          let checksCount = 0;
          for (let b = startBin; b <= endBin; b++) {
            let j = head[b];
            while (j !== -1) {
              if (j !== i) {
                const jIdx = j * 3;
                const jx = tempPositions[jIdx];
                const jy = tempPositions[jIdx + 1];

                const dx = tempPositions[idx] - jx;
                const dy = tempPositions[idx + 1] - jy;
                const distSq = dx * dx + dy * dy;

                if (distSq < colRadiusSq) {
                  const dist = Math.sqrt(distSq) || 0.001;
                  const force = (colRadius - dist) / colRadius;
                  
                  // Bounded soft-core repulsion denominator to prevent infinite push spikes and fountains
                  const push = (force * repulsionStrength) / (dist + colRadius * 0.18);
                  ax += dx * push;
                  ay += dy * push * 0.65; // vertical push to allow stacking and thickness
                  
                  // Relative velocity damping (shock absorbers) to absorb collision energy and settle
                  const rvx = velocitiesX[i] - velocitiesX[j];
                  const rvy = velocitiesY[i] - velocitiesY[j];
                  ax -= rvx * 0.06;
                  ay -= rvy * 0.06;

                  checksCount++;
                  if (checksCount >= 12) break;
                }
              }
              j = next[j];
            }
            if (checksCount >= 12) break;
          }
        }
      } else {
        // Standard Spring Force towards target (Morphing / Letters)
        const springConst = springBase + tProgress * springGrowth;
        ax = (tx - x) * springConst;
        ay = (ty - y) * springConst;
        az = (tz - z) * springConst;
      }

      // 5. Mouse Interaction Forces
      if (distMouseSq < repulsionRadiusSq) {
        const dist = Math.sqrt(distMouseSq);
        const force = (effectiveMouseRadius - dist) / effectiveMouseRadius;
        const invDist = 1.0 / (dist || 0.001);

        if (isFluidActive) {
          // FLUID MOUSE DYNAMICS (modulated by speed-based mouseInfluence)
          const influence = mouseInfluence.current;
          // - Radial repulsion pushes away from mouse cursor
          ax += dxMouse * invDist * force * mouseForce * 2.2 * influence;
          ay += dyMouse * invDist * force * mouseForce * 2.2 * influence;

          // - Drag force pulls particles along the mouse movement direction
          ax += mouseVelX * force * 1.5 * influence;
          ay += mouseVelY * force * 1.5 * influence;

          // - Vortex force creates swirl rotations around the mouse cursor
          ax += -dyMouse * invDist * force * mouseForce * 1.6 * influence;
          ay += dxMouse * invDist * force * mouseForce * 1.6 * influence;
        } else {
          // Standard repulsion
          ax += dxMouse * invDist * force * mouseForce;
          ay += dyMouse * invDist * force * mouseForce;
          az += randomOffsets[i] * force * (mouseForce * 0.45);
        }
      }

      // Update Velocities & Apply Damping
      // Near floor, drag is slightly higher to allow settling, but low enough for fluid sliding and stacking!
      const currentDamping = isFluidActive 
        ? ((y < floorY + 0.15) ? 0.965 : 0.985)
        : damping;
      velocitiesX[i] = velocitiesX[i] * currentDamping + ax;
      velocitiesY[i] = velocitiesY[i] * currentDamping + ay;
      velocitiesZ[i] = velocitiesZ[i] * currentDamping + az;

      // Premium Speed Cap to prevent chaotic explosions
      const maxVel = isFluidActive ? 0.24 : 0.15;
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

      // Floor & Wall boundaries collision (Only active in fluid mode)
      if (isFluidActive) {
        // Floor collision
        if (y < floorY) {
          y = floorY;
          velocitiesY[i] = -velocitiesY[i] * 0.15; // low bounce to settle fast
          velocitiesX[i] *= 0.85; // moderate friction to allow fluid sliding
        }

        // Left/Right Screen Boundaries
        const groupScaleX = pointsRef.current ? pointsRef.current.scale.x * (internalGroupRef.current ? internalGroupRef.current.scale.x : 1.0) : 1.0;
        const boundX = (state.viewport.width / 2) / (groupScaleX || 1.0);
        const paddingX = 0.25;
        const limitX = boundX - paddingX;
        if (x < -limitX) {
          x = -limitX;
          velocitiesX[i] = -velocitiesX[i] * 0.35; // bounce off walls
        } else if (x > limitX) {
          x = limitX;
          velocitiesX[i] = -velocitiesX[i] * 0.35; // bounce off walls
        }
      }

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
