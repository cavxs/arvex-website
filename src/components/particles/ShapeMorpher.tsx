"use client";

import React, { useRef, useMemo, useEffect, useState, useImperativeHandle } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { isMobilePhone } from "@/hooks/useIsMobilePhone";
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
  fluidRestitution?: number;
  fluidFriction?: number;
  fluidSubsteps?: number;
  fluidDamping?: number;
  fluidCollisionDistance?: number | null;

  /**
   * Optional custom RGB color mapping per shape key. If provided, colors will interpolate.
   * Float32Array of [r,g,b, r,g,b]
   */
  vertexColors?: Record<string, Float32Array>;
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
    fluidRestitution = 0.2,
    fluidFriction = 0.15,
    fluidSubsteps = 3,
    fluidDamping = 0.985,
    fluidCollisionDistance = null,
    vertexColors,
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
      if (isMobilePhone()) {
        mouse.current.x = -999;
        mouse.current.y = -999;
        return;
      }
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
    densities: Float32Array;
    pressures: Float32Array;
    curveAngles: Float32Array;
    curveAmplitudes: Float32Array;
    progressShifts: Float32Array;
    randomOffsets: Float32Array;
    phaseOffsets: Float32Array;
    currentColors: Float32Array;
  } | null>(null);

  // Pre-allocated spatial grid buffers for O(N) 2D particle-particle collisions
  const spatialGrid2D = useMemo(() => {
    if (!pointsData) return null;
    const gridCapacity = Math.max(1000, pointsData.particleCount * 2);
    return {
      gridCapacity,
      head: new Int32Array(gridCapacity),
      next: new Int32Array(pointsData.particleCount),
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
    const densities = new Float32Array(pCount);
    const pressures = new Float32Array(pCount);
    const progressShifts = new Float32Array(pCount);
    const randomOffsets = new Float32Array(pCount);
    const phaseOffsets = new Float32Array(pCount);
    const currentColors = new Float32Array(pCount * 3);
    
    // Default base color to white or particleColor
    const defaultColor = new THREE.Color(particleColor);
    for (let i = 0; i < pCount; i++) {
      currentColors[i * 3] = defaultColor.r;
      currentColors[i * 3 + 1] = defaultColor.g;
      currentColors[i * 3 + 2] = defaultColor.b;
    }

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

      progressShifts[i] = Math.random() * 0.2;
      randomOffsets[i] = Math.random() - 0.5;
      phaseOffsets[i] = Math.random() * Math.PI * 2;

      // Start scattered/dispersed in 3D space
      let rx = (Math.random() - 0.5) * 20;
      let ry = (Math.random() - 0.5) * 15;
      let rz = (Math.random() - 0.5) * 4 - 8;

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
      densities,
      pressures,
      curveAngles,
      curveAmplitudes,
      progressShifts,
      randomOffsets,
      phaseOffsets,
      currentColors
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
  }, [shapes, primaryShapeKey, particleColor]);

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
      if (!pointsRef.current.geometry.hasAttribute('position')) {
        pointsRef.current.geometry.setAttribute("position", new THREE.BufferAttribute(pointsData.currentPositions, 3));
      }
      if (vertexColors && !pointsRef.current.geometry.hasAttribute('color')) {
        pointsRef.current.geometry.setAttribute("color", new THREE.BufferAttribute(pointsData.currentColors, 3));
      }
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

    const currentSegment = getSegment ? getSegment() : activeSegment;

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
      densities,
      pressures,
      curveAngles,
      curveAmplitudes,
      progressShifts,
      randomOffsets,
      phaseOffsets,
      currentColors,
    } = pointsData;

    if (!tempPositionsRef.current || tempPositionsRef.current.length !== particleCount * 3) {
      tempPositionsRef.current = new Float32Array(particleCount * 3);
    }

    let groupScaleX = 1.0;
    let groupScaleY = 1.0;
    if (pointsRef.current) {
      groupScaleX = pointsRef.current.scale.x;
      groupScaleY = pointsRef.current.scale.y;
      let curr = pointsRef.current.parent;
      while (curr) {
        groupScaleX *= curr.scale.x;
        groupScaleY *= curr.scale.y;
        curr = curr.parent;
      }
    }
    
    // Scale-aware repulsion radius so cursor repulsion bubble stays consistent regardless of model scale
    // On mobile phones, particle scattering from touch/tap is strictly disabled
    const isMobile = isMobilePhone();
    const influenceFactor = isFluidActive ? mouseInfluence.current : 1.0;
    const effectiveMouseRadius = isMobile ? 0 : (mouseRadius * influenceFactor) / (groupScaleX || 1.0);
    const repulsionRadiusSq = effectiveMouseRadius * effectiveMouseRadius;
    const time = state.clock.getElapsedTime();
    const tProgress = entryProgress.current.value;

    const boundX = (state.viewport.width / 2) / (groupScaleX || 1.0);
    const limitX = boundX - 0.15; // clean wall boundaries

    const bottomY = -(state.viewport.height / 2) / (groupScaleY || 1.0);
    const floorY = fluidFloorY !== null ? fluidFloorY : (bottomY + 0.35);

    // Cache keys outside the high-frequency loop to prevent massive garbage collection overhead and lag
    const defaultShapeKey = Object.keys(shapes)[0] || "";
    const stateFromKey = prevShapeKey.current || defaultShapeKey;
    const stateToKey = currentShapeKey.current || defaultShapeKey;

    const fromArr = flatShapes[stateFromKey];
    const toArr = flatShapes[stateToKey];
    const segmentFromArr = currentSegment ? (currentSegment.from === "current" ? currentPositions : flatShapes[currentSegment.from]) : null;
    const segmentToArr = currentSegment ? flatShapes[currentSegment.to] : null;

    if ((!fromArr || !toArr) && !currentSegment) return;

    const localMorph = morphProgress.current.value;
    const currentScatterProgress = typeof scatterProgress === "number" ? scatterProgress : scatterProgress.current;
    const scatter = currentScatterProgress;

    // ───────────────── SPH FLUID PHYSICS SOLVER ─────────────────
    if (isFluidActive && spatialGrid2D) {
      const { head, next, gridCapacity } = spatialGrid2D;
      const substeps = fluidSubsteps;
      
      const colDist = fluidCollisionDistance !== null ? fluidCollisionDistance : (particleSize * 0.9);
      
      const h = colDist * 2.5; // Smoothing radius
      const hSq = h * h;
      
      // SPH Constants (tuned for visual 60fps stability)
      const mass = 1.0;
      const poly6 = 4.0 / (Math.PI * Math.pow(h, 8)); 
      const spikyGrad = 30.0 / (Math.PI * Math.pow(h, 5));
      const viscLap = 20.0 / (Math.PI * Math.pow(h, 5));
      
      const restDensity = 25.0; // Target particles per kernel volume
      const stiffness = 1.2; // Lowered to prevent explosive forces
      const viscosity = 0.1;
      const stepGravity = fluidGravity;
      const dt = 0.016 / substeps;

      // Define grid cell size to be smoothing radius
      const gridCellSize = h;
      const invCellSize = 1.0 / gridCellSize;

      for (let step = 0; step < substeps; step++) {
        
        // 1. Build 2D Spatial Hash Grid
        head.fill(-1);
        for (let i = 0; i < particleCount; i++) {
          const px = currentPositions[i * 3];
          const py = currentPositions[i * 3 + 1];
          const cx = Math.floor(px * invCellSize);
          const cy = Math.floor(py * invCellSize);
          // Use Math.trunc to ensure bitwise operations don't overflow unexpectedly, and Math.abs for positive modulo
          const hash = Math.abs((Math.trunc(cx) * 73856093) ^ (Math.trunc(cy) * 19349663)) % gridCapacity;
          next[i] = head[hash];
          head[hash] = i;
        }

        // 2. Compute Density and Pressure
        for (let i = 0; i < particleCount; i++) {
          const idx = i * 3;
          const px = currentPositions[idx];
          const py = currentPositions[idx + 1];
          
          let density = 0;
          
          const cx = Math.floor(px * invCellSize);
          const cy = Math.floor(py * invCellSize);

          for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
              const hash = Math.abs((Math.trunc(cx + dx) * 73856093) ^ (Math.trunc(cy + dy) * 19349663)) % gridCapacity;
              let j = head[hash];
              while (j !== -1) {
                const jdx = j * 3;
                const diffX = px - currentPositions[jdx];
                const diffY = py - currentPositions[jdx + 1];
                const distSq = diffX * diffX + diffY * diffY;
                
                if (distSq < hSq) {
                  const h2_r2 = hSq - distSq;
                  density += mass * poly6 * h2_r2 * h2_r2 * h2_r2;
                }
                j = next[j];
              }
            }
          }
          
          density = Math.max(density, 0.001); // Prevent division by zero
          densities[i] = density;
          // Prevent negative pressure (tensile instability) which causes clumping and subsequent explosions
          pressures[i] = stiffness * Math.max(density - restDensity, 0);
        }

        // 3. Compute SPH Forces
        for (let i = 0; i < particleCount; i++) {
          const idx = i * 3;
          const px = currentPositions[idx];
          const py = currentPositions[idx + 1];
          
          let forceX = 0;
          let forceY = 0;

          const cx = Math.floor(px * invCellSize);
          const cy = Math.floor(py * invCellSize);

          for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
              const hash = Math.abs((Math.trunc(cx + dx) * 73856093) ^ (Math.trunc(cy + dy) * 19349663)) % gridCapacity;
              let j = head[hash];
              while (j !== -1) {
                if (i !== j) {
                  const jdx = j * 3;
                  const diffX = px - currentPositions[jdx];
                  const diffY = py - currentPositions[jdx + 1];
                  const distSq = diffX * diffX + diffY * diffY;
                  
                  if (distSq < hSq) {
                    if (distSq > 1e-8) {
                      const dist = Math.sqrt(distSq);
                      const h_r = h - dist;
                      
                      // Pressure Force (Spiky gradient)
                      // pressureForce is positive to push particles apart when P > 0
                      const pressureTerm = mass * (pressures[i] + pressures[j]) / (2.0 * densities[j]);
                      let pressureForce = pressureTerm * spikyGrad * h_r * h_r;
                      
                      // Clamp maximum pressure force to avoid popcorn effect
                      pressureForce = Math.min(pressureForce, 25.0);
                      
                      forceX += pressureForce * (diffX / dist);
                      forceY += pressureForce * (diffY / dist);
                      
                      // Viscosity Force
                      const velDiffX = velocitiesX[j] - velocitiesX[i];
                      const velDiffY = velocitiesY[j] - velocitiesY[i];
                      const viscForce = mass * viscosity * viscLap * h_r / densities[j];
                      forceX += viscForce * velDiffX;
                      forceY += viscForce * velDiffY;
                    } else {
                      // Particles perfectly overlapping, apply random singularity break force
                      forceX += (Math.random() - 0.5) * 20.0;
                      forceY += (Math.random() - 0.5) * 20.0;
                    }
                  }
                }
                j = next[j];
              }
            }
          }

          // Add Mouse Interaction Force
          if (Math.abs(mouseX) < 100) {
            const dx = px - mouseX;
            const dy = py - mouseY;
            const distSq = dx * dx + dy * dy;
            const mouseRadSq = effectiveMouseRadius * effectiveMouseRadius;
            if (distSq < mouseRadSq) {
              const dist = Math.sqrt(distSq) || 0.001;
              const force = (effectiveMouseRadius - dist) / effectiveMouseRadius;
              
              // Soft push force away from mouse center
              forceX += (dx / dist) * force * mouseForce * 150.0;
              forceY += (dy / dist) * force * mouseForce * 150.0;
              
              // Cursor swipe velocity transfer
              forceX += mouseVelX * force * 50.0;
              forceY += mouseVelY * force * 50.0;
            }
          }

          // Acceleration = Force / Density
          let accX = forceX / densities[i];
          let accY = (forceY / densities[i]) - stepGravity;
          
          // Clamp massive accelerations (popcorn effect catch-all)
          const accSq = accX * accX + accY * accY;
          if (accSq > 2500.0) {
            const acc = Math.sqrt(accSq);
            accX = (accX / acc) * 50.0;
            accY = (accY / acc) * 50.0;
          }

          velocitiesX[i] += accX * dt;
          velocitiesY[i] += accY * dt;
          
          // Background air damping
          const currentDamping = (py < floorY + 0.15) ? Math.pow(0.85, 1 / substeps) : Math.pow(fluidDamping, 1 / substeps);
          velocitiesX[i] *= Math.pow(0.99, 1 / substeps); // Light horizontal air resistance
          velocitiesY[i] *= currentDamping;

          // Speed limit cap (Must respect CFL condition: maxVel per substep < smoothing radius)
          const maxVel = 0.05;
          const velSq = velocitiesX[i] * velocitiesX[i] + velocitiesY[i] * velocitiesY[i];
          if (velSq > maxVel * maxVel) {
            const vel = Math.sqrt(velSq);
            velocitiesX[i] = (velocitiesX[i] / vel) * maxVel;
            velocitiesY[i] = (velocitiesY[i] / vel) * maxVel;
          }

          // Position update
          currentPositions[idx] += velocitiesX[i];
          currentPositions[idx + 1] += velocitiesY[i];
        }

        // 4. Resolve boundary wall and floor collisions
        for (let i = 0; i < particleCount; i++) {
          const idx = i * 3;
          let px = currentPositions[idx];
          let py = currentPositions[idx + 1];

          // Floor boundary collision
          if (py < floorY) {
            py = floorY + 0.005; // Slightly thicker floor margin to prevent perfect stacking
            velocitiesY[i] = -velocitiesY[i] * fluidRestitution;
            velocitiesX[i] *= (1 - fluidFriction); 
            if (Math.abs(velocitiesY[i]) < 0.015) {
              velocitiesY[i] = 0;
            }
          }

          // Wall boundary collisions
          if (px < -limitX) {
            px = -limitX + 0.001;
            velocitiesX[i] = -velocitiesX[i] * fluidRestitution;
          } else if (px > limitX) {
            px = limitX - 0.001;
            velocitiesX[i] = -velocitiesX[i] * fluidRestitution;
          }

          currentPositions[idx] = px;
          currentPositions[idx + 1] = py;
        }
      }
    } else {
      // ───────────────── STANDARD SPRING MORPHING SOLVER ─────────────────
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
          tx = targetPositions[idx];
          ty = targetPositions[idx + 1];
          tz = targetPositions[idx + 2];
        } else if (currentSegment && segmentFromArr && segmentToArr) {
          const progressShift = progressShifts[i];
          const sp = Math.min(1.0, Math.max(0.0, (currentSegment.progress - progressShift) * 1.53846153846));

          const fx = segmentFromArr[idx];
          const fy = segmentFromArr[idx + 1];
          const fz = segmentFromArr[idx + 2];

          tx = fx + (segmentToArr[idx] - fx) * sp;
          ty = fy + (segmentToArr[idx + 1] - fy) * sp;
          tz = fz + (segmentToArr[idx + 2] - fz) * sp;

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

        const dxMouse = x - mouseX;
        const dyMouse = y - mouseY;
        const distMouseSq = dxMouse * dxMouse + dyMouse * dyMouse;

        // Physics Sleep Check
        if (tProgress > 0.99 && morphProgress.current.value > 0.99 && scatter <= 0.001) {
          const isSettled = Math.abs(tx - x) < 0.01 && Math.abs(ty - y) < 0.01 && Math.abs(tz - z) < 0.01;
          const isStill = Math.abs(velocitiesX[i]) < 0.005 && Math.abs(velocitiesY[i]) < 0.005;

          const phase = time * idleSpeed + phaseOffsets[i];
          const waveX = Math.sin(phase) * idleAmplitude;
          const waveY = Math.sin(phase + 1.5) * (idleAmplitude * 0.75);
          const waveZ = Math.sin(phase + 3.0) * (idleAmplitude * 1.4);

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

        // Compute spring forces
        const springConst = springBase + tProgress * springGrowth;
        let ax = 0;
        let ay = 0;
        let az = 0;
        
        if (!isFluidActive) {
          ax = (tx - x) * springConst;
          ay = (ty - y) * springConst;
          az = (tz - z) * springConst;
        }

        // Mouse Repulsion Force
        if (distMouseSq < repulsionRadiusSq) {
          const dist = Math.sqrt(distMouseSq);
          const force = (effectiveMouseRadius - dist) / effectiveMouseRadius;
          const invDist = 1.0 / (dist || 0.001);

          ax += dxMouse * invDist * force * mouseForce;
          ay += dyMouse * invDist * force * mouseForce;
          az += randomOffsets[i] * force * (mouseForce * 0.45);
        }

        // Update velocities
        velocitiesX[i] = velocitiesX[i] * damping + ax;
        velocitiesY[i] = velocitiesY[i] * damping + ay;
        velocitiesZ[i] = velocitiesZ[i] * damping + az;

        // Speed Limit Cap
        const maxVel = 0.15;
        const velSq = velocitiesX[i] * velocitiesX[i] + velocitiesY[i] * velocitiesY[i] + velocitiesZ[i] * velocitiesZ[i];
        if (velSq > maxVel * maxVel) {
          const vel = Math.sqrt(velSq);
          velocitiesX[i] = (velocitiesX[i] / vel) * maxVel;
          velocitiesY[i] = (velocitiesY[i] / vel) * maxVel;
          velocitiesZ[i] = (velocitiesZ[i] / vel) * maxVel;
        }

        // Update positions
        x += velocitiesX[i];
        y += velocitiesY[i];
        z += velocitiesZ[i];

        currentPositions[idx] = x;
        currentPositions[idx + 1] = y;
        currentPositions[idx + 2] = z;
      }
    }

    // Idle waves are completely disabled in fluid mode to prevent settled particles from vibrating/sliding
    const currentIdleAmp = isFluidActive ? 0.0 : idleAmplitude;

    for (let i = 0; i < particleCount; i++) {
      const idx = i * 3;
      const x = currentPositions[idx];
      const y = currentPositions[idx + 1];
      const z = currentPositions[idx + 2];

      const phase = time * idleSpeed + phaseOffsets[i];
      const waveX = Math.sin(phase) * currentIdleAmp;
      const waveY = Math.sin(phase + 1.5) * (currentIdleAmp * 0.75);
      const waveZ = Math.sin(phase + 3.0) * (currentIdleAmp * 1.4);

      posAttr[idx] = x + waveX;
      posAttr[idx + 1] = y + waveY;
      posAttr[idx + 2] = z + waveZ;

      // Color Interpolation
      if (vertexColors) {
        const fromColorArr = vertexColors[stateFromKey] || vertexColors[defaultShapeKey];
        const toColorArr = vertexColors[stateToKey] || vertexColors[defaultShapeKey];
        const segmentFromColorArr = currentSegment && vertexColors[currentSegment.from] ? vertexColors[currentSegment.from] : null;
        const segmentToColorArr = currentSegment && vertexColors[currentSegment.to] ? vertexColors[currentSegment.to] : null;

        if (fromColorArr && toColorArr) {
          let r = 1, g = 1, b = 1;

          if (currentSegment) {
            const cFromR = segmentFromColorArr ? segmentFromColorArr[idx] : 1;
            const cFromG = segmentFromColorArr ? segmentFromColorArr[idx + 1] : 1;
            const cFromB = segmentFromColorArr ? segmentFromColorArr[idx + 2] : 1;
            
            const cToR = segmentToColorArr ? segmentToColorArr[idx] : 1;
            const cToG = segmentToColorArr ? segmentToColorArr[idx + 1] : 1;
            const cToB = segmentToColorArr ? segmentToColorArr[idx + 2] : 1;
            
            r = THREE.MathUtils.lerp(cFromR, cToR, currentSegment.progress);
            g = THREE.MathUtils.lerp(cFromG, cToG, currentSegment.progress);
            b = THREE.MathUtils.lerp(cFromB, cToB, currentSegment.progress);
          } else {
            const ptMorph = localMorph;
            const cFromR = fromColorArr[idx];
            const cFromG = fromColorArr[idx + 1];
            const cFromB = fromColorArr[idx + 2];
            
            const cToR = toColorArr[idx];
            const cToG = toColorArr[idx + 1];
            const cToB = toColorArr[idx + 2];
            
            r = THREE.MathUtils.lerp(cFromR, cToR, ptMorph);
            g = THREE.MathUtils.lerp(cFromG, cToG, ptMorph);
            b = THREE.MathUtils.lerp(cFromB, cToB, ptMorph);
          }

          // Color shift to BLACK when falling into the white footer (y < -0.1)
          const py = currentPositions[idx + 1];
          if (py < 0.2 || isFluidActive) {
            const footerDarkFactor = Math.min(1.0, Math.max(0.0, (0.2 - py) / 0.5));
            r = THREE.MathUtils.lerp(r, 0.04, footerDarkFactor);
            g = THREE.MathUtils.lerp(g, 0.04, footerDarkFactor);
            b = THREE.MathUtils.lerp(b, 0.05, footerDarkFactor);
          }

          // Directly apply entry fading via lerping to black or primary color (scatter dims colors)
          currentColors[idx] = THREE.MathUtils.lerp(r, 0.1, scatter);
          currentColors[idx + 1] = THREE.MathUtils.lerp(g, 0.1, scatter);
          currentColors[idx + 2] = THREE.MathUtils.lerp(b, 0.1, scatter);
        }
      }
    }

    if (pointsRef.current) {
      pointsRef.current.geometry.attributes.position.needsUpdate = true;
      if (vertexColors && pointsRef.current.geometry.attributes.color) {
        pointsRef.current.geometry.attributes.color.needsUpdate = true;
      }
    }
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
          color={vertexColors ? 0xffffff : particleColor}
          vertexColors={!!vertexColors}
          sizeAttenuation
          transparent={true}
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
