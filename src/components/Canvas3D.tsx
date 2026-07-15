"use client";
import { useRef, useMemo, useEffect, useState, useCallback } from "react";
import { Canvas, useFrame, useThree, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBox, Html } from "@react-three/drei";
import gsap from "gsap";
import FluidSimulation from "./FluidSimulation";
import { SITE_CONFIG } from "@/config/site";
import ShapeMorpher from "./particles/ShapeMorpher";
import { generateAndAlignShapes } from "./particles/generators";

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
  const groupRef = useRef<THREE.Group>(null);
  const { viewport } = useThree();

  const scrollProgress = useRef(0);
  const darkProgressRef = useRef(0);
  const particlesHiddenRef = useRef(false);

  const [isTeamMode, setIsTeamMode] = useState(false);
  const [teamActiveShape, setTeamActiveShape] = useState<string>("arvex");
  const [teamOpacity, setTeamOpacity] = useState(0.0);

  useEffect(() => {
    const handleDarkProgress = (e: Event) => {
      darkProgressRef.current = (e as CustomEvent).detail;
    };
    const handleParticlesHidden = (e: Event) => {
      particlesHiddenRef.current = (e as CustomEvent).detail;
    };
    const handleTeamParticles = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) {
        setIsTeamMode(detail.active);
        if (detail.shape) setTeamActiveShape(detail.shape);
        if (detail.opacity !== undefined) setTeamOpacity(detail.opacity);
      }
    };
    window.addEventListener("dark-progress", handleDarkProgress);
    window.addEventListener("particles-hidden", handleParticlesHidden);
    window.addEventListener("team-particles", handleTeamParticles);
    return () => {
      window.removeEventListener("dark-progress", handleDarkProgress);
      window.removeEventListener("particles-hidden", handleParticlesHidden);
      window.removeEventListener("team-particles", handleTeamParticles);
    };
  }, []);

  // Generate and align the shapes using the reusable generators library
  const alignedShapes = useMemo(() => {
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
        team1: {
          type: "svg",
          svgPath: "M 50,15 L 75,30 L 75,60 L 50,85 L 25,60 L 25,30 Z M 35,40 L 45,40 M 55,40 L 65,40 M 42,60 L 58,60",
          scale: 0.075,
          offsetX: -50,
          offsetY: -50,
        },
        team2: {
          type: "svg",
          svgPath: "M 50,15 C 68,15 78,30 78,50 C 78,70 65,85 50,85 C 35,85 22,70 22,50 C 22,30 32,15 50,15 Z M 35,45 C 40,40 45,45 45,45 M 65,45 C 60,40 55,45 55,45 M 40,65 C 45,70 55,70 60,65",
          scale: 0.075,
          offsetX: -50,
          offsetY: -50,
        },
        team3: {
          type: "svg",
          svgPath: "M 25,20 L 75,20 L 75,70 L 65,70 L 65,85 L 35,85 L 35,70 L 25,70 Z M 35,45 L 45,45 M 55,45 L 65,45 M 35,60 L 65,60",
          scale: 0.075,
          offsetX: -50,
          offsetY: -50,
        },
        team4: {
          type: "svg",
          svgPath: "M 50,20 A 30,30 0 1,1 50,80 A 30,30 0 1,1 50,20 M 50,10 A 40,40 0 1,1 50,90 A 40,40 0 1,1 50,10 M 35,50 L 45,50 M 55,50 L 65,50",
          scale: 0.075,
          offsetX: -50,
          offsetY: -50,
        },
      },
      "arvex",
    );
  }, [densitySpacing]);

  // Responsive scale factor for the logo
  const logoScale = Math.min(1.2, viewport.width / 12) * scaleMultiplier;

  // High-performance scroll/timeline segment resolver called inside useFrame of the child
  const getSegment = useCallback(() => {
    if (isTeamMode) return null as any;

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

  useFrame(() => {
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const pinRange = vh * (SITE_CONFIG.hero.pinDurationPercent / 100);
    const targetProgress = Math.min(1.0, Math.max(0.0, scrollY / pinRange));

    // Smooth lerping of scroll progress for group transforms
    const sProgress = THREE.MathUtils.lerp(
      scrollProgress.current,
      targetProgress,
      0.08,
    );

    const [logoX, logoY, logoZ] = position;
    const currentY = THREE.MathUtils.lerp(logoY, 0, sProgress);
    const currentScale = logoScale * THREE.MathUtils.lerp(1.0, 0.85, sProgress);

    const darkProgress = darkProgressRef.current;

    if (groupRef.current) {
      // Animate group transform attributes
      groupRef.current.position.y = isTeamMode ? 0 : currentY;
      // Parallax slide-out to the left as transition to dark/APPS state occurs
      groupRef.current.position.x = isTeamMode ? 0 : -darkProgress * 6.0;
      groupRef.current.scale.setScalar(isTeamMode ? 1.2 : currentScale);

      // Transition material properties
      const pointsMesh = groupRef.current.children[0] as THREE.Points;
      if (pointsMesh) {
        const material = pointsMesh.material as THREE.PointsMaterial;
        if (isTeamMode) {
          material.color.setRGB(1.0, 1.0, 1.0);
          material.opacity = teamOpacity;
        } else if (particlesHiddenRef.current) {
          material.opacity = 0;
        } else {
          material.color.r = THREE.MathUtils.lerp(0.039, 1.0, darkProgress);
          material.color.g = THREE.MathUtils.lerp(0.039, 1.0, darkProgress);
          material.color.b = THREE.MathUtils.lerp(0.047, 1.0, darkProgress);
          material.opacity = 0.95 * (1.0 - sProgress) * (1.0 - darkProgress);
        }
      }
    }
  });

  return (
    <group position={[position[0], 0, position[2]]}>
      <ShapeMorpher
        ref={groupRef}
        shapes={alignedShapes}
        primaryShapeKey="arvex"
        getSegment={getSegment}
        activeShape={isTeamMode ? teamActiveShape : undefined}
        loading={loading}
        particleSize={particleSize}
        particleColor={particleColor}
        idleSpeed={idleSpeed}
        idleAmplitude={idleAmplitude}
        mouseRadius={mouseRadius}
        mouseForce={mouseForce}
        springBase={springBase}
        springGrowth={springGrowth}
        damping={damping}
      />
    </group>
  );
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
    const pathData =
      "M62.43,122.88h-1.98c0-16.15-6.04-30.27-18.11-42.34C30.27,68.47,16.16,62.43,0,62.43v-1.98 c16.16,0,30.27-6.04,42.34-18.14C54.41,30.21,60.45,16.1,60.45,0h1.98c0,16.15,6.04,30.27,18.11,42.34 c12.07,12.07,26.18,18.11,42.34,18.11v1.98c-16.15,0-30.27,6.04-42.34,18.11C68.47,92.61,62.43,106.72,62.43,122.88L62.43,122.88z";

    // Setup a 2D canvas to draw and fill the SVG path
    const canvas = document.createElement("canvas");
    canvas.width = 200;
    canvas.height = 200;
    const ctx = canvas.getContext("2d");

    const svgPts: { x: number; y: number; z: number }[] = [];

    if (ctx) {
      ctx.fillStyle = "#000000";
      // Translate the context to center the 122.88x122.88 star inside the 200x200 canvas buffer
      // This prevents the top and left points (touching 0,0) from getting clipped
      ctx.translate(38.56, 38.56);
      const path = new Path2D(pathData);
      ctx.fill(path);

      // Read pixel data to find coordinates inside the filled shape
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;
      const width = imgData.width;
      const height = imgData.height;

      // Sample coordinates relative to the new center (100, 100)
      for (let y = 0; y < height; y += density) {
        for (let x = 0; x < width; x += density) {
          const idx = (Math.floor(y) * width + Math.floor(x)) * 4;
          const alpha = data[idx + 3];
          if (alpha > 128) {
            svgPts.push({
              x: (x - 100) * scale, // center it at (0,0) and scale to be smaller
              y: -(y - 100) * scale, // SVG coordinates are Y-down, Three.js is Y-up
              z: (Math.random() - 0.5) * 0.08,
            });
          }
        }
      }
    }

    // fallback if canvas fails
    if (svgPts.length === 0) {
      console.warn("StarParticles: svgPts is empty!");
      for (let i = 0; i < count; i++) {
        svgPts.push({ x: 0, y: 0, z: 0 });
      }
    } else {
      console.log(
        "StarParticles: successfully sampled points, count =",
        svgPts.length,
      );
    }

    // Ensure we have exactly `count` points by repeating or slicing
    const positions = new Float32Array(count * 3);
    const targetPositions = new Float32Array(count * 3);
    const velocitiesX = new Float32Array(count);
    const velocitiesY = new Float32Array(count);
    const velocitiesZ = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Uniformly sample from the entire svgPts array to prevent cutting off the bottom
      const pt = svgPts[Math.floor((i / count) * svgPts.length)];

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

    // Pin range matches Hero height (100vh) + Hero pinning duration (derived from config)
    const pinRange = vh * (1.0 + SITE_CONFIG.hero.pinDurationPercent / 100);

    // Panning starts past pinRange (exactly when Hero unpins and Works pins)
    const panStart = pinRange;
    const scrollPastPan = Math.max(0, scrollY - panStart);

    // Panning should complete over the horizontal scroll phase (occupies the first 1.0 of the 1.5 units timeline, i.e. 2/3 of total duration)
    const worksDurationVh = SITE_CONFIG.works.scrollDurationPercent / 100;
    const panDurationVh = (1.0 / 1.5) * worksDurationVh;
    const clampedScrollPastPan = Math.min(panDurationVh * vh, scrollPastPan);

    // Pan horizontally past the panStart point dynamically based on works scroll duration and total pan distance
    const totalPan =
      SITE_CONFIG.works.items.length * SITE_CONFIG.three.cardSpacing3D;
    const targetCamX = isTeamMode ? 0 : (clampedScrollPastPan / vh) * (totalPan / panDurationVh);

    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      targetCamX,
      0.06,
    );

    // Camera Y is now fixed at 0 since frames are horizontal!
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      0,
      0.06,
    );

    const targetRotX = pointer.y * 0.03;
    const targetRotY = pointer.x * 0.03;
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

const Phone3D = () => {
  const phoneRef = useRef<THREE.Group>(null);
  const appsProgressRef = useRef(0);

  useEffect(() => {
    const handleAppsProgress = (e: Event) => {
      appsProgressRef.current = (e as CustomEvent).detail;
    };
    window.addEventListener("apps-progress", handleAppsProgress);
    return () =>
      window.removeEventListener("apps-progress", handleAppsProgress);
  }, []);

  useFrame((state) => {
    if (!phoneRef.current) return;

    const progress = appsProgressRef.current;

    // Hide phone completely when not in the active range of the Apps section
    const isVisible = progress > 0.001 && progress < 0.999;
    phoneRef.current.visible = isVisible;
    if (!isVisible) {
      // Keep it far off-screen when invisible just in case
      phoneRef.current.position.x = -999;
      return;
    }

    const time = state.clock.getElapsedTime();
    const idleY = Math.sin(time * 1.5) * 0.08;

    // Position relative to current camera X
    const camX = state.camera.position.x;

    // 1. Entry Phase (0.0 -> 0.4): Slides from left (-8.0, fully off-screen) to visible (-1.75)
    const entryProgress = Math.min(1.0, Math.max(0.0, progress / 0.4));
    const smoothedEntry = 1.0 - Math.pow(1.0 - entryProgress, 3); // Smooth cubic ease-out

    // 2. Exit Phase (0.85 -> 1.0): Slides back to left (-8.0)
    const exitProgress = progress > 0.85 ? (progress - 0.85) / 0.15 : 0.0;
    const smoothedExit = Math.pow(exitProgress, 3); // Smooth cubic ease-in

    // Calculate dynamic position and scale
    const targetX =
      camX - 8.0 + (8.0 - 1.75) * smoothedEntry - (8.0 - 1.75) * smoothedExit;
    const targetY = idleY;
    const targetZ = THREE.MathUtils.lerp(-2.0, 0.0, smoothedEntry);

    phoneRef.current.position.set(targetX, targetY, targetZ);

    // 3. Premium Rotation:
    // Y-spin: spins from profile/back angle (Math.PI * 1.2) to front-facing screen (-Math.PI * 0.15)
    phoneRef.current.rotation.y =
      THREE.MathUtils.lerp(Math.PI * 1.2, -Math.PI * 0.15, smoothedEntry) +
      Math.sin(time * 0.5) * 0.08;

    // X-tilt: tilts from angled (-0.4) to upright (0.05)
    phoneRef.current.rotation.x =
      THREE.MathUtils.lerp(-0.4, 0.05, smoothedEntry) +
      Math.cos(time * 0.5) * 0.04;

    // Z-roll: rolls from slanted (-0.3) to upright (0.0)
    phoneRef.current.rotation.z = THREE.MathUtils.lerp(
      -0.3,
      0.0,
      smoothedEntry,
    );

    // Scale transitions
    const currentScale = 0.7 + 0.3 * smoothedEntry - 0.3 * smoothedExit;
    phoneRef.current.scale.setScalar(currentScale);
  });

  return (
    <group ref={phoneRef} position={[-5, 0, -2]}>
      {/* Sleek smartphone chassis */}
      <RoundedBox
        args={[1.8, 3.6, 0.15]} // width, height, depth
        radius={0.12} // smooth corners
        smoothness={4}
      >
        <meshPhysicalMaterial
          color="#1e1e24" // Space Gray titanium
          metalness={0.95}
          roughness={0.12}
          clearcoat={1.0}
          clearcoatRoughness={0.08}
        />
      </RoundedBox>

      {/* Glossy screen glass border */}
      <mesh position={[0, 0, 0.076]}>
        <boxGeometry args={[1.7, 3.5, 0.01]} />
        <meshBasicMaterial color="#000000" />
      </mesh>

      {/* Screen contents projected onto 3D face */}
      <group position={[0, 0, 0.082]}>
        <Html
          transform
          distanceFactor={3.6} // Match standard camera projection
          style={{
            width: "360px",
            height: "720px",
            backgroundColor: "#050508",
            color: "#ffffff",
            fontFamily: "'Inter Custom', sans-serif",
            overflow: "hidden",
            borderRadius: "32px",
            border: "6px solid #000000",
            boxSizing: "border-box",
            userSelect: "none",
          }}
        >
          {/* Status Bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "10px 24px",
              fontSize: "12px",
              fontWeight: "bold",
              opacity: 0.8,
              color: "#ffffff",
            }}
          >
            <span>9:41</span>
            <div style={{ display: "flex", gap: "6px" }}>
              <span>5G</span>
              <span>100%</span>
            </div>
          </div>

          {/* App Header */}
          <div style={{ padding: "16px 24px" }}>
            <h1
              style={{
                fontSize: "24px",
                fontWeight: "900",
                margin: 0,
                letterSpacing: "-0.5px",
              }}
            >
              ARVEX
            </h1>
            <span style={{ fontSize: "12px", opacity: 0.6 }}>
              CREATIVE SYSTEMS
            </span>
          </div>

          {/* Apps mock listing */}
          <div
            style={{
              padding: "0 24px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
              overflowY: "auto",
              height: "560px",
              scrollbarWidth: "none",
            }}
          >
            {/* Aether Card */}
            <div
              style={{
                background: "linear-gradient(135deg, #a78bfa, #7c3aed)",
                borderRadius: "20px",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                gap: "24px",
                minHeight: "150px",
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: "bold",
                    opacity: 0.8,
                    textTransform: "uppercase",
                  }}
                >
                  01 / AUDIO CONTROL
                </span>
                <h3
                  style={{
                    fontSize: "18px",
                    fontWeight: "800",
                    margin: "4px 0 0 0",
                  }}
                >
                  Aether Engine
                </h3>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-end",
                }}
              >
                <span style={{ fontSize: "11px", opacity: 0.9 }}>
                  DEVICES CONNECTED
                </span>
                <div
                  style={{
                    width: "24px",
                    height: "24px",
                    borderRadius: "50%",
                    backgroundColor: "rgba(255,255,255,0.2)",
                  }}
                />
              </div>
            </div>

            {/* Neural Card */}
            <div
              style={{
                background: "linear-gradient(135deg, #60a5fa, #2563eb)",
                borderRadius: "20px",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                gap: "24px",
                minHeight: "150px",
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: "bold",
                    opacity: 0.8,
                    textTransform: "uppercase",
                  }}
                >
                  02 / AI SYSTEM
                </span>
                <h3
                  style={{
                    fontSize: "18px",
                    fontWeight: "800",
                    margin: "4px 0 0 0",
                  }}
                >
                  Neural core
                </h3>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-end",
                }}
              >
                <span style={{ fontSize: "11px", opacity: 0.9 }}>
                  92.4 TFLOPS ACTIVE
                </span>
                <div
                  style={{
                    width: "24px",
                    height: "24px",
                    borderRadius: "50%",
                    backgroundColor: "rgba(255,255,255,0.2)",
                  }}
                />
              </div>
            </div>

            {/* Vortex Card */}
            <div
              style={{
                background: "linear-gradient(135deg, #f59e0b, #d97706)",
                borderRadius: "20px",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                gap: "24px",
                minHeight: "150px",
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: "bold",
                    opacity: 0.8,
                    textTransform: "uppercase",
                  }}
                >
                  03 / SECURE PAY
                </span>
                <h3
                  style={{
                    fontSize: "18px",
                    fontWeight: "800",
                    margin: "4px 0 0 0",
                  }}
                >
                  Vortex wallet
                </h3>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-end",
                }}
              >
                <span style={{ fontSize: "11px", opacity: 0.9 }}>
                  VERIFIED TRANSACTION
                </span>
                <div
                  style={{
                    width: "24px",
                    height: "24px",
                    borderRadius: "50%",
                    backgroundColor: "rgba(255,255,255,0.2)",
                  }}
                />
              </div>
            </div>
          </div>
        </Html>
      </group>
    </group>
  );
};

// 3.5 Waving Paper for website mockups
const WavingPaper = ({ url, index }: { url: string; index: number }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const texture = useLoader(THREE.TextureLoader, url);
  const cardElRef = useRef<HTMLElement | null>(null);

  const lastScrollY = useRef(0);
  const velocity = useRef(0);
  const darkProgressRef = useRef(0);
  const [hovered, setHovered] = useState(false);
  const mouseRef = useRef(new THREE.Vector2(0, 0));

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

    // Get actual bounding rect of the HTML card representing the website image
    const rect = cardEl.getBoundingClientRect();
    const windowWidth =
      typeof window !== "undefined" ? window.innerWidth : 1000;
    const windowHeight =
      typeof window !== "undefined" ? window.innerHeight : 800;

    // Convert screen center delta to 3D world coordinates
    const dx = rect.left + rect.width / 2 - windowWidth / 2;
    const dy = rect.top + rect.height / 2 - windowHeight / 2;

    const { viewport } = state;

    // Position plane exactly on the HTML card coords (accounting for camera pan)
    meshRef.current.position.x =
      state.camera.position.x + dx * (viewport.width / windowWidth);
    meshRef.current.position.y =
      state.camera.position.y - dy * (viewport.height / windowHeight);
    meshRef.current.position.z = 0.1; // Place slightly in front of other particle planes

    // Calculate base dimensions in 3D units directly from actual HTML bounding rect
    const finalWidth = rect.width * (viewport.width / windowWidth);
    const finalHeight = rect.height * (viewport.height / windowHeight);
    meshRef.current.scale.set(finalWidth, finalHeight, 1.0);

    // Update shader uniforms
    const mat = meshRef.current.material as THREE.ShaderMaterial;
    mat.uniforms.uTime.value = state.clock.getElapsedTime();
    mat.uniforms.uVelocity.value = velocity.current;
    mat.uniforms.uWidth.value = finalWidth;
    mat.uniforms.uHeight.value = finalHeight;
    mat.uniforms.uViewportWidth.value = viewport.width;

    // Track mouse position in world coordinates relative to the card's center
    const pointer = mouseRef.current;
    const worldMouseX =
      state.camera.position.x + pointer.x * (viewport.width / 2);
    const worldMouseY =
      state.camera.position.y + pointer.y * (viewport.height / 2);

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

    const targetRotY = -velocity.current * 0.001 + tiltY;
    meshRef.current.rotation.y = THREE.MathUtils.lerp(
      meshRef.current.rotation.y,
      targetRotY,
      0.08,
    );

    const targetRotX = tiltX;
    meshRef.current.rotation.x = THREE.MathUtils.lerp(
      meshRef.current.rotation.x,
      targetRotX,
      0.08,
    );

    // Opacity: hidden during the Hero section, quickly fades in as the website section begins
    const vh = windowHeight;
    // Pin range matches Hero height (100vh) + Hero pinning duration (derived from config)
    const pinRange = vh * (1.0 + SITE_CONFIG.hero.pinDurationPercent / 100);
    const worksProgress = Math.min(
      1.0,
      Math.max(0.0, (scrollY - pinRange) / vh),
    );
    const worksAlpha = Math.min(1.0, worksProgress / 0.05);

    // Fade out cards when they are off-screen horizontally (with a smooth 100px buffer)
    const leftEdge = rect.left;
    const rightEdge = rect.right;
    let horizontalVisibility = 1.0;
    const fadeBuffer = 100; // px
    
    if (rightEdge < 0) {
      horizontalVisibility = Math.max(0.0, 1.0 + rightEdge / fadeBuffer);
    } else if (leftEdge > windowWidth) {
      horizontalVisibility = Math.max(0.0, 1.0 - (leftEdge - windowWidth) / fadeBuffer);
    }

    const darkProgress = darkProgressRef.current;
    mat.uniforms.uOpacity.value = worksAlpha * horizontalVisibility;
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
            
            // 1. Natural cylindrical bend along the X-axis (direction of travel)
            // Left and right edges curve backwards in Z, centered around uv.x = 0.5
            float cylinderBend = sin(uv_coord.x * 3.14159);
            displaced.z -= cylinderBend * abs(clampedVel) * 0.55;
            
            // 2. Drag-lag in X-axis (disabled to prevent italic tilting)
            // displaced.x -= cylinderBend * clampedVel * 0.15;
            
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
            uTexture: { value: texture },
            uTime: { value: 0 },
            uVelocity: { value: 0 },
            uOpacity: { value: 0.0 },
            uWidth: { value: 3.6 },
            uHeight: { value: 2.0 },
            uViewportWidth: { value: 10.0 },
            uIndex: { value: index },
            uMouse: { value: new THREE.Vector2(0, 0) },
          }),
          [texture, index],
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
  return (
    <div
      id="canvas-container"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        zIndex: -1,
        pointerEvents: "none",
      }}
    >
      {/* APPS Watermark behind the white window */}
      <div
        ref={bgAppsRef}
        style={{
          position: "absolute",
          left: "50%",
          top: "22%",
          transform: "translate(-50%, -50%) scale(5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "clamp(2rem, 5.5vw, 3.8rem)",
          color: "#ffffff",
          opacity: 0.85,
          pointerEvents: "none",
          zIndex: -4, // Behind white-bg-window
        }}
      >
        <svg
          viewBox="0 0 400 100"
          style={{ width: "4em", height: "1em", overflow: "visible" }}
        >
          <text
            x="50%"
            y="50%"
            dominantBaseline="central"
            textAnchor="middle"
            fill="currentColor"
            fontWeight="800"
            fontSize="85"
            letterSpacing="-0.03em"
            fontFamily="inherit"
          >
            APPS
          </text>
        </svg>
      </div>

      <div
        id="white-bg-window"
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "#ffffff",
          zIndex: -3,
        }}
      />
      <FluidSimulation
        opacity={0.65}
        dissipation={0.94}
        velocityDissipation={0.98}
        splatRadius={0.0007}
      />
      <Canvas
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
        <ambientLight intensity={1.0} />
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
            url={`/assets/website-pics/${item.id}.png`}
            index={idx}
          />
        ))}
        <Phone3D />
        <SceneController />
      </Canvas>
    </div>
  );
}
