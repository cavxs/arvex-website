"use client";

import React, { useRef, useMemo, useEffect, useState, useImperativeHandle, useCallback } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GPUComputationRenderer, Variable } from "three/examples/jsm/misc/GPUComputationRenderer.js";
import { 
  computePositionShader, 
  computeVelocityShader, 
  particleVertexShader, 
  particleFragmentShader,
  splatVert,
  splatFrag,
  fullscreenVert,
  normalizeFrag,
  divergenceFrag,
  jacobiFrag,
  subtractFrag
} from "./shaders";
import { Point3D } from "../types";
import { isMobilePhone } from "@/hooks/useIsMobilePhone";

export interface GPUShapeMorpherProps {
  shapes: Record<string, Point3D[]>;
  primaryShapeKey?: string;
  activeShape?: string;
  getActiveShape?: () => string | undefined;
  particleSize?: number;
  particleColor?: string;
  scatterProgress?: number | React.MutableRefObject<number>;
  fluidIdle?: boolean;
  fluidFloorY?: number | null;
  useGlobalMouse?: boolean;
  vertexColors?: Record<string, Float32Array>;
  loading?: boolean;
  getSegment?: () => any;
  idleSpeed?: number;
  idleAmplitude?: number;
  mouseRadius?: number;
  mouseForce?: number;
  springBase?: number;
  springGrowth?: number;
  springDamping?: number | React.MutableRefObject<number>;
  damping?: number;
  fluidGravity?: number;
  fluidRestitution?: number;
  fluidFriction?: number;
  fluidSubsteps?: number;
  fluidDamping?: number;
  fluidCollisionDistance?: number | null;
}

export const GPUShapeMorpher = React.forwardRef<THREE.Group, GPUShapeMorpherProps>((props, ref) => {
  const { gl } = useThree();
  const localRef = useRef<THREE.Group>(null);
  useImperativeHandle(ref, () => localRef.current!);
  
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  
  const [gpuCompute, setGpuCompute] = useState<GPUComputationRenderer | null>(null);
  const [positionVar, setPositionVar] = useState<Variable | null>(null);
  const [velocityVar, setVelocityVar] = useState<Variable | null>(null);
  const [texWidth, setTexWidth] = useState(64);
  const [particleCount, setParticleCount] = useState(4096);

  // Eulerian Grid Pipeline Resources
  const gridRefs = useRef<any>({});

  useEffect(() => {
    const targetPoints = props.shapes[props.primaryShapeKey || ""];
    const baseCount = targetPoints ? targetPoints.length : 4096;
    const width = Math.ceil(Math.sqrt(baseCount));
    const totalCount = width * width;
    
    setTexWidth(width);
    setParticleCount(totalCount);
    
    const gpu = new GPUComputationRenderer(width, width, gl);
    
    const dtPosition = gpu.createTexture();
    const dtVelocity = gpu.createTexture();
    const dtRandoms = gpu.createTexture();
    
    const posArray = dtPosition.image.data as Float32Array;
    const velArray = dtVelocity.image.data as Float32Array;
    const randArray = dtRandoms.image.data as Float32Array;
    
    const targetLength = targetPoints?.length || 1;
    for (let i = 0; i < posArray.length; i += 4) {
      const particleIdx = i / 4;
      const pIdx = Math.min(targetLength - 1, Math.floor((particleIdx * targetLength) / totalCount));
      const pt = targetPoints ? targetPoints[pIdx] : { x: 0, y: 0, z: 0 };
      
      posArray[i + 0] = pt.x;
      posArray[i + 1] = pt.y;
      posArray[i + 2] = pt.z;
      posArray[i + 3] = 1.0; 
      
      velArray[i + 0] = 0;
      velArray[i + 1] = 0;
      velArray[i + 2] = 0;
      velArray[i + 3] = 1.0;
      
      let angle;
      if (Math.random() > 0.3) {
        angle = (Math.random() > 0.5 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.4;
      } else {
        angle = (Math.random() > 0.5 ? 1 : -1) * (Math.PI / 2 + (Math.random() - 0.5) * 1.0);
      }
      
      let distFromCenter = Math.abs(pt.x);
      const amplitude = 1.0 + Math.random() * 2.5 + distFromCenter * 0.8;
      
      randArray[i + 0] = amplitude; 
      randArray[i + 1] = angle; 
      randArray[i + 2] = Math.random() * Math.PI * 2; 
      randArray[i + 3] = 1.0;
    }
    
    const velVar = gpu.addVariable("textureVelocity", computeVelocityShader, dtVelocity);
    const posVar = gpu.addVariable("texturePosition", computePositionShader, dtPosition);
    
    gpu.setVariableDependencies(posVar, [posVar, velVar]);
    gpu.setVariableDependencies(velVar, [posVar, velVar]);
    
    posVar.material.uniforms["u_dt"] = { value: 0.016 };
    
    velVar.material.uniforms["u_dt"] = { value: 0.016 };
    velVar.material.uniforms["u_mouse"] = { value: new THREE.Vector3(-99999, -99999, 0) };
    velVar.material.uniforms["u_scatterProgress"] = { value: 0.0 };
    velVar.material.uniforms["u_morphProgress"] = { value: 1.0 };
    velVar.material.uniforms["u_time"] = { value: 0.0 };
    velVar.material.uniforms["u_floorY"] = { value: props.fluidFloorY ?? -5.0 };
    velVar.material.uniforms["u_isFluid"] = { value: props.fluidIdle ? 1.0 : 0.0 };
    velVar.material.uniforms["u_containerWidth"] = { value: 9.0 };
    velVar.material.uniforms["u_randoms"] = { value: dtRandoms };
    velVar.material.uniforms["u_gridVelocity"] = { value: null };
    velVar.material.uniforms["u_picSpring"] = { value: 19.0 };
    velVar.material.uniforms["u_gravity"] = { value: 22.0 };
    velVar.material.uniforms["u_mouseRadius"] = { value: 0.9 };
    velVar.material.uniforms["u_mouseForce"] = { value: 8.2 };
    velVar.material.uniforms["u_maxSpeed"] = { value: 40.0 };
    velVar.material.uniforms["u_springDamping"] = { value: 8.5 };
    velVar.material.uniforms["u_breakdownAxis"] = { value: 0.0 };
    
    const dtTarget = gpu.createTexture();
    velVar.material.uniforms["u_targetShape"] = { value: dtTarget };
    velVar.material.uniforms["u_targetShape2"] = { value: dtTarget };
    
    gpu.init();
    
    setGpuCompute(gpu);
    setPositionVar(posVar);
    setVelocityVar(velVar);
    
    // ----------------------------------------------------
    // INITIALIZE Eulerian Grid Pipeline (PIC/FLIP)
    // ----------------------------------------------------
    const gridRes = 128;
    const fboOpts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat };
    const fboOptsNearest = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGBAFormat };
    
    const fbos = {
      splat: new THREE.WebGLRenderTarget(gridRes, gridRes, fboOpts),
      velRead: new THREE.WebGLRenderTarget(gridRes, gridRes, fboOpts),
      velWrite: new THREE.WebGLRenderTarget(gridRes, gridRes, fboOpts),
      divergence: new THREE.WebGLRenderTarget(gridRes, gridRes, fboOptsNearest),
      pressureRead: new THREE.WebGLRenderTarget(gridRes, gridRes, fboOptsNearest),
      pressureWrite: new THREE.WebGLRenderTarget(gridRes, gridRes, fboOptsNearest)
    };
    
    const orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadScene = new THREE.Scene();
    const quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    quadScene.add(quadMesh);
    
    const splatScene = new THREE.Scene();
    const splatGeo = new THREE.BufferGeometry();
    const splatPositions = new Float32Array(totalCount * 3);
    for (let i = 0; i < totalCount; i++) {
      splatPositions[i * 3 + 0] = (i % width) / width;
      splatPositions[i * 3 + 1] = Math.floor(i / width) / width;
      splatPositions[i * 3 + 2] = 0;
    }
    splatGeo.setAttribute('position', new THREE.BufferAttribute(splatPositions, 3));
    const splatPoints = new THREE.Points(splatGeo);
    splatScene.add(splatPoints);

    const texelSize = new THREE.Vector2(1.0 / gridRes, 1.0 / gridRes);

    const materials = {
      splat: new THREE.ShaderMaterial({
        vertexShader: splatVert,
        fragmentShader: splatFrag,
        uniforms: { 
            tPositions: { value: null }, 
            tVelocities: { value: null },
            u_containerWidth: { value: 9.0 },
            u_floorY: { value: props.fluidFloorY ?? -5.0 }
        },
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        depthTest: false
      }),
      normalize: new THREE.ShaderMaterial({
        vertexShader: fullscreenVert,
        fragmentShader: normalizeFrag,
        uniforms: { tSplat: { value: null } }
      }),
      divergence: new THREE.ShaderMaterial({
        vertexShader: fullscreenVert,
        fragmentShader: divergenceFrag,
        uniforms: { 
            tVelocity: { value: null }, 
            tSplat: { value: null },
            u_texelSize: { value: texelSize },
            u_targetDensity: { value: 2.4 },
            u_pressureMultiplier: { value: 0.1 }
        }
      }),
      jacobi: new THREE.ShaderMaterial({
        vertexShader: fullscreenVert,
        fragmentShader: jacobiFrag,
        uniforms: { tPressure: { value: null }, tDivergence: { value: null }, u_texelSize: { value: texelSize } }
      }),
      subtract: new THREE.ShaderMaterial({
        vertexShader: fullscreenVert,
        fragmentShader: subtractFrag,
        uniforms: { tVelocity: { value: null }, tPressure: { value: null }, u_texelSize: { value: texelSize } }
      })
    };
    
    splatPoints.material = materials.splat;
    
    gridRefs.current = { fbos, orthoCamera, quadScene, quadMesh, splatScene, splatPoints, materials };

    return () => {
      Object.values(fbos).forEach(f => f.dispose());
      Object.values(materials).forEach(m => m.dispose());
      splatGeo.dispose();
      quadMesh.geometry.dispose();
    };
  }, [gl]);

  // Dev Menu event listener
  useEffect(() => {
    const handleUpdateParams = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (velocityVar) {
        if (detail.floorY !== undefined) velocityVar.material.uniforms["u_floorY"].value = detail.floorY;
        if (detail.containerWidth !== undefined) velocityVar.material.uniforms["u_containerWidth"].value = detail.containerWidth;
        if (detail.picSpring !== undefined) velocityVar.material.uniforms["u_picSpring"].value = detail.picSpring;
        if (detail.gravity !== undefined) velocityVar.material.uniforms["u_gravity"].value = detail.gravity;
        if (detail.mouseRadius !== undefined) velocityVar.material.uniforms["u_mouseRadius"].value = detail.mouseRadius;
        if (detail.mouseForce !== undefined) velocityVar.material.uniforms["u_mouseForce"].value = detail.mouseForce;
        if (detail.maxSpeed !== undefined) velocityVar.material.uniforms["u_maxSpeed"].value = detail.maxSpeed;
      }
      if (gridRefs.current.materials) {
        if (detail.floorY !== undefined) gridRefs.current.materials.splat.uniforms["u_floorY"].value = detail.floorY;
        if (detail.containerWidth !== undefined) gridRefs.current.materials.splat.uniforms["u_containerWidth"].value = detail.containerWidth;
        if (detail.targetDensity !== undefined) gridRefs.current.materials.divergence.uniforms["u_targetDensity"].value = detail.targetDensity;
        if (detail.pressureMultiplier !== undefined) gridRefs.current.materials.divergence.uniforms["u_pressureMultiplier"].value = detail.pressureMultiplier;
      }
    };
    window.addEventListener("update-fluid-params", handleUpdateParams);
    return () => window.removeEventListener("update-fluid-params", handleUpdateParams);
  }, [velocityVar]);

  // Keep u_floorY uniform updated when props.fluidFloorY changes
  useEffect(() => {
    if (velocityVar && props.fluidFloorY !== undefined && props.fluidFloorY !== null) {
      velocityVar.material.uniforms["u_floorY"].value = props.fluidFloorY;
      if (gridRefs.current.materials?.splat) {
        gridRefs.current.materials.splat.uniforms["u_floorY"].value = props.fluidFloorY;
      }
    }
  }, [velocityVar, props.fluidFloorY]);

  const currentShape1 = useRef("");
  const currentShape2 = useRef("");

  const darkProgressRef = useRef(0.0);
  useEffect(() => {
    const handleDarkProgress = (e: Event) => {
      darkProgressRef.current = (e as CustomEvent).detail;
    };
    window.addEventListener("dark-progress", handleDarkProgress);
    return () =>
      window.removeEventListener("dark-progress", handleDarkProgress);
  }, []);

  const isTeamModeActiveRef = useRef(false);
  const isExitingNuaimiRef = useRef(false);

  const scatterOffscreenForTeam1 = useCallback(() => {
    if (!gpuCompute || !positionVar || !velocityVar) return;

    isExitingNuaimiRef.current = false;

    const dtPos = gpuCompute.createTexture();
    const dtVel = gpuCompute.createTexture();
    const posData = dtPos.image.data as Float32Array;
    const velData = dtVel.image.data as Float32Array;

    for (let i = 0; i < particleCount; i++) {
      const idx = i * 4;
      // Scatter widely in 360 degrees outside the visible viewport boundaries
      const angle = (i / particleCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.8;
      // Radial distance far beyond screen edges (10.0 to 24.0 units)
      const dist = 10.0 + Math.random() * 14.0;
      const x = Math.cos(angle) * dist * 1.35;
      const y = Math.sin(angle) * dist;
      const z = (Math.random() - 0.5) * 4.0;

      posData[idx + 0] = x;
      posData[idx + 1] = y;
      posData[idx + 2] = z;
      posData[idx + 3] = 1.0;

      // Small inward velocity impulse to kickstart the dynamic stream
      const inwardSpeed = 1.0 + Math.random() * 2.5;
      velData[idx + 0] = -Math.cos(angle) * inwardSpeed;
      velData[idx + 1] = -Math.sin(angle) * inwardSpeed;
      velData[idx + 2] = (Math.random() - 0.5) * 0.5;
      velData[idx + 3] = 1.0;
    }
    dtPos.needsUpdate = true;
    dtVel.needsUpdate = true;

    // Overwrite both ping-pong buffers of position and velocity
    gpuCompute.renderTexture(dtPos, positionVar.renderTargets[0]);
    gpuCompute.renderTexture(dtPos, positionVar.renderTargets[1]);
    gpuCompute.renderTexture(dtVel, velocityVar.renderTargets[0]);
    gpuCompute.renderTexture(dtVel, velocityVar.renderTargets[1]);
  }, [gpuCompute, positionVar, velocityVar, particleCount]);

  const scatterOutToOffscreenForTeam1 = useCallback(() => {
    if (!gpuCompute || !velocityVar) return;

    isExitingNuaimiRef.current = true;

    // Generate off-screen target positions in 360 degrees around the viewport
    const dtTargetOffscreen = gpuCompute.createTexture();
    const data = dtTargetOffscreen.image.data as Float32Array;

    for (let i = 0; i < particleCount; i++) {
      const idx = i * 4;
      const angle = (i / particleCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.8;
      const dist = 12.0 + Math.random() * 16.0;
      const x = Math.cos(angle) * dist * 1.35;
      const y = Math.sin(angle) * dist;
      const z = (Math.random() - 0.5) * 4.0;

      data[idx + 0] = x;
      data[idx + 1] = y;
      data[idx + 2] = z;
      data[idx + 3] = 1.0;
    }
    dtTargetOffscreen.needsUpdate = true;

    velocityVar.material.uniforms["u_targetShape"].value = dtTargetOffscreen;
    velocityVar.material.uniforms["u_targetShape2"].value = dtTargetOffscreen;
    currentShape1.current = "offscreen_exit";
    currentShape2.current = "offscreen_exit";
  }, [gpuCompute, velocityVar, particleCount]);

  useEffect(() => {
    const handleTeamParticles = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail) return;

      if (detail.exitFlyOut) {
        if (gpuCompute && velocityVar) {
          scatterOutToOffscreenForTeam1();
        }
        return;
      }

      const wasActive = isTeamModeActiveRef.current;
      const isNowActive = Boolean(detail.active);
      isTeamModeActiveRef.current = isNowActive;

      const isNuaimi = detail.shape === "team1";
      // ONLY trigger off-screen entrance when showing Nuaimi's face ('team1') from outside or upon entrance fly-in
      const shouldFlyIn = isNuaimi && isNowActive && (!wasActive || detail.entranceFlyIn);

      if (shouldFlyIn && gpuCompute && positionVar && velocityVar) {
        scatterOffscreenForTeam1();
      } else if (!isNuaimi || !isNowActive) {
        isExitingNuaimiRef.current = false;
      }
    };

    window.addEventListener("team-particles", handleTeamParticles);
    return () =>
      window.removeEventListener("team-particles", handleTeamParticles);
  }, [gpuCompute, positionVar, velocityVar, scatterOffscreenForTeam1, scatterOutToOffscreenForTeam1]);

  const pushShapeToGPU = (shapeKey: string, uniformName: string) => {
    if (!gpuCompute || !velocityVar) return;
    const targetPoints = props.shapes[shapeKey];
    if (!targetPoints) return;
    
    const dtTarget = gpuCompute.createTexture();
    const data = dtTarget.image.data as Float32Array;

    const targetLength = targetPoints.length;
    for (let i = 0; i < particleCount; i++) {
      const idx = i * 4;
      const pIdx = Math.min(targetLength - 1, Math.floor((i * targetLength) / particleCount));
      const pt = targetPoints[pIdx];
      data[idx + 0] = pt.x;
      data[idx + 1] = pt.y;
      data[idx + 2] = pt.z;
      data[idx + 3] = 1.0;
    }
    dtTarget.needsUpdate = true;
    velocityVar.material.uniforms[uniformName].value = dtTarget;
  };

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const uvs = new Float32Array(particleCount * 2);
    
    for (let i = 0; i < particleCount; i++) {
      const x = ((i % texWidth) + 0.5) / texWidth;
      const y = (Math.floor(i / texWidth) + 0.5) / texWidth;
      uvs[i * 2 + 0] = x;
      uvs[i * 2 + 1] = y;
    }
    
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    
    return geo;
  }, [particleCount, texWidth]);

  const hasMovedMouse = useRef(false);
  const globalMouse = useRef({ x: -99999, y: -99999 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isMobilePhone()) return;
      hasMovedMouse.current = true;
      globalMouse.current.x = e.clientX;
      globalMouse.current.y = e.clientY;
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useFrame((state, delta) => {
    if (!gpuCompute || !positionVar || !velocityVar) return;
    
    const dt = Math.min(delta, 0.033); 
    const uniforms = velocityVar.material.uniforms;
    
    uniforms["u_dt"].value = dt;
    positionVar.material.uniforms["u_dt"].value = dt;
    
    const currentScatter = typeof props.scatterProgress === "number" ? props.scatterProgress : (props.scatterProgress?.current || 0);
    uniforms["u_scatterProgress"].value = currentScatter;

    const currentDamping = typeof props.springDamping === "number" ? props.springDamping : (props.springDamping?.current ?? 8.5);
    uniforms["u_springDamping"].value = currentDamping;
    
    // Mouse (Strictly disabled on mobile phones to prevent tap/scroll scattering)
    const { pointer, viewport } = state;
    let mx = -99999;
    let my = -99999;
    if (hasMovedMouse.current && !isMobilePhone()) {
      if (props.useGlobalMouse && typeof window !== "undefined") {
        mx = (globalMouse.current.x / window.innerWidth) * viewport.width - viewport.width / 2;
        my = -(globalMouse.current.y / window.innerHeight) * viewport.height + viewport.height / 2;
      } else {
        mx = (pointer.x * viewport.width) / 2;
        my = (pointer.y * viewport.height) / 2;
      }
    }
    
    const mouseVec = new THREE.Vector3(mx, my, 0);
    if (localRef.current) localRef.current.worldToLocal(mouseVec);
    uniforms["u_mouse"].value.copy(mouseVec);
    
    const activeShape = props.getActiveShape
      ? props.getActiveShape()
      : props.activeShape;
    const isFluidActive = activeShape === "idle" || props.fluidIdle;
    uniforms["u_isFluid"].value = isFluidActive ? 1.0 : 0.0;
    
    // Morph Segment Logic
    let shape1 = activeShape || props.primaryShapeKey || "";
    let shape2 = shape1;
    let morphProgress = 0.0;
    let breakdownAxis = 0.0;

    if (props.getSegment && !activeShape) {
      const seg = props.getSegment();
      if (seg) {
        shape1 = seg.from;
        shape2 = seg.to;
        morphProgress = seg.progress;
        breakdownAxis = seg.breakdownAxis ?? 0.0;
      }
    }

    if (!isExitingNuaimiRef.current) {
      if (shape1 !== currentShape1.current) {
        pushShapeToGPU(shape1, "u_targetShape");
        currentShape1.current = shape1;
      }
      if (shape2 !== currentShape2.current) {
        pushShapeToGPU(shape2, "u_targetShape2");
        currentShape2.current = shape2;
      }
    }

    uniforms["u_morphProgress"].value = morphProgress;
    uniforms["u_breakdownAxis"].value = breakdownAxis;
    uniforms["u_time"].value = state.clock.elapsedTime;
    
    // ----------------------------------------------------
    // EXECUTE Eulerian Grid Pipeline (PIC/FLIP)
    // ----------------------------------------------------
    if (isFluidActive && gridRefs.current.fbos) {
      const { fbos, orthoCamera, quadScene, quadMesh, splatScene, materials } = gridRefs.current;
      
      const currentPosTex = gpuCompute.getCurrentRenderTarget(positionVar).texture;
      const currentVelTex = gpuCompute.getCurrentRenderTarget(velocityVar).texture;
      
      const oldClearColor = new THREE.Color();
      const oldClearAlpha = gl.getClearAlpha();
      gl.getClearColor(oldClearColor);
      
      // 1. Splat
      materials.splat.uniforms.tPositions.value = currentPosTex;
      materials.splat.uniforms.tVelocities.value = currentVelTex;
      gl.setRenderTarget(fbos.splat);
      gl.setClearColor(0x000000, 0);
      gl.clear(true, true, false);
      gl.render(splatScene, orthoCamera);
      
      // 2. Normalize
      quadMesh.material = materials.normalize;
      materials.normalize.uniforms.tSplat.value = fbos.splat.texture;
      gl.setRenderTarget(fbos.velRead);
      gl.render(quadScene, orthoCamera);
      
      // 3. Divergence
      quadMesh.material = materials.divergence;
      materials.divergence.uniforms.tVelocity.value = fbos.velRead.texture;
      materials.divergence.uniforms.tSplat.value = fbos.splat.texture;
      gl.setRenderTarget(fbos.divergence);
      gl.render(quadScene, orthoCamera);
      
      // 4. Jacobi (40 iterations)
      quadMesh.material = materials.jacobi;
      materials.jacobi.uniforms.tDivergence.value = fbos.divergence.texture;
      
      gl.setRenderTarget(fbos.pressureRead);
      gl.clear(true, true, false);
      gl.setRenderTarget(fbos.pressureWrite);
      gl.clear(true, true, false);
  
      let pRead = fbos.pressureRead;
      let pWrite = fbos.pressureWrite;
      
      for (let i = 0; i < 20; i++) {
          materials.jacobi.uniforms.tPressure.value = pRead.texture;
          gl.setRenderTarget(pWrite);
          gl.render(quadScene, orthoCamera);
          let temp = pRead;
          pRead = pWrite;
          pWrite = temp;
      }
      
      // 5. Subtract Pressure
      quadMesh.material = materials.subtract;
      materials.subtract.uniforms.tVelocity.value = fbos.velRead.texture;
      materials.subtract.uniforms.tPressure.value = pRead.texture;
      gl.setRenderTarget(fbos.velWrite);
      gl.render(quadScene, orthoCamera);
      
      // Pass solved grid to Lagrangian solver
      uniforms["u_gridVelocity"].value = fbos.velWrite.texture;
      
      // Cleanup GL State
      gl.setClearColor(oldClearColor, oldClearAlpha);
      gl.setRenderTarget(null);
    }
    
    // Execute Lagrangian physics (Advection/Morphing)
    gpuCompute.compute();
    
    if (materialRef.current) {
      materialRef.current.uniforms["texturePosition"].value = gpuCompute.getCurrentRenderTarget(positionVar).texture;
      materialRef.current.uniforms["u_scatterProgress"].value = currentScatter;
      if (props.particleSize !== undefined) {
        materialRef.current.uniforms["u_particleSize"].value = props.particleSize;
      }

      // Pass current dark-progress uniform
      materialRef.current.uniforms["u_darkProgress"].value = darkProgressRef.current;

      // Calculate exact physical screen-space split Y NDC (-1 to 1) for the footer boundary
      let splitYNDC = -2.0;
      if (typeof window !== "undefined") {
        const footerEl = document.getElementById("footer");
        if (footerEl) {
          const rect = footerEl.getBoundingClientRect();
          const vh = window.innerHeight || 800;
          if (rect.top < vh && rect.bottom > 0) {
            // Footer top edge is on screen
            splitYNDC = 1.0 - (rect.top / vh) * 2.0;
          } else if (rect.top <= 0 && rect.bottom >= vh) {
            // Footer covers entire screen
            splitYNDC = 2.0;
          } else {
            // Footer is offscreen below
            splitYNDC = -2.0;
          }
        }
      }
      materialRef.current.uniforms["u_splitY"].value = splitYNDC;
    }
  });

  const parsedColor = useMemo(() => new THREE.Color(props.particleColor || "#000000"), [props.particleColor]);

  return (
    <group ref={localRef}>
      <points frustumCulled={false}>
        <primitive object={geometry} attach="geometry" />
        <shaderMaterial
          ref={materialRef}
          vertexShader={particleVertexShader}
          fragmentShader={particleFragmentShader}
          uniforms={{
            texturePosition: { value: null },
            u_particleSize: { value: props.particleSize ?? 4.0 },
            u_color: { value: parsedColor },
            u_opacity: { value: 1.0 },
            u_scatterProgress: { value: 0.0 },
            u_splitY: { value: -2.0 },
            u_darkProgress: { value: 0.0 }
          }}
          transparent={true}
          depthWrite={false}
          blending={THREE.NormalBlending}
        />
      </points>
    </group>
  );
});

export default GPUShapeMorpher;

