"use client";
import { useRef, useMemo, useEffect, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBox, Html } from "@react-three/drei";
import gsap from "gsap";
import FluidSimulation from "./FluidSimulation";
import { SITE_CONFIG } from "@/config/site";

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

// Helper function: Interpolates points along a multi-segment line
function getPathPoints(
  path: THREE.Vector3[],
  progress: number,
): THREE.Vector3[] {
  if (path.length === 0) return [];
  if (progress <= 0) return [path[0].clone()];
  if (progress >= 1) return path.map((p) => p.clone());

  const segmentsDistances: number[] = [];
  let totalLength = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const d = path[i].distanceTo(path[i + 1]);
    segmentsDistances.push(d);
    totalLength += d;
  }

  const targetLength = progress * totalLength;
  const result: THREE.Vector3[] = [path[0].clone()];

  let currentLength = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const segmentD = segmentsDistances[i];
    if (currentLength + segmentD >= targetLength) {
      const rem = targetLength - currentLength;
      const ratio = rem / segmentD;
      const interpPt = new THREE.Vector3().lerpVectors(
        path[i],
        path[i + 1],
        ratio,
      );
      result.push(interpPt);
      break;
    } else {
      result.push(path[i + 1].clone());
      currentLength += segmentD;
    }
  }

  return result;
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
  const pointsRef = useRef<THREE.Points>(null);
  const groupRef = useRef<THREE.Group>(null);
  const { viewport } = useThree();

  const mouse = useRef({ x: -999, y: -999 });
  const scrollProgress = useRef(0);
  const darkProgressRef = useRef(0);
  const particlesHiddenRef = useRef(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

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

  // Dynamically generate a soft round circle texture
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

  const [pointsData, setPointsData] = useState<{
    particleCount: number;
    positions: Float32Array;
    targetPositionsArvex: Float32Array;
    targetPositionsExpertise: Float32Array;
    targetPositionsDispersed: Float32Array;
    targetPositionsLine: Float32Array;
    velocitiesX: Float32Array;
    velocitiesY: Float32Array;
    velocitiesZ: Float32Array;
    currentPositions: Float32Array;
    curveAngles: Float32Array;
    curveAmplitudes: Float32Array;
  } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const generateParticles = () => {
      const sampleText = (
        text: string,
        fontSize: string,
        canvasWidth: number,
        canvasHeight: number,
        spacing: number,
        scale: number
      ) => {
        const canvas = document.createElement("canvas");
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) return [];

        ctx.fillStyle = "#000000";
        ctx.font = `900 ${fontSize} 'Inter Custom', sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        if ("letterSpacing" in ctx) {
          (ctx as any).letterSpacing = "6px";
        }

        ctx.fillText(text, canvas.width / 2, canvas.height / 2);

        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;
        const pts: { x: number; y: number }[] = [];

        for (let y = 0; y < canvas.height; y += spacing) {
          for (let x = 0; x < canvas.width; x += spacing) {
            const idx = (Math.floor(y) * canvas.width + Math.floor(x)) * 4;
            const alpha = data[idx + 3];
            if (alpha > 128) {
              pts.push({
                x: (x - canvas.width / 2) * scale,
                y: -(y - canvas.height / 2) * scale,
              });
            }
          }
        }
        return pts;
      };

      const ptsArvex = sampleText(SITE_CONFIG.brandName, "120px", 600, 200, densitySpacing, 0.015);

      if (ptsArvex.length === 0) return;

      const pCount = ptsArvex.length;

      // Custom card frames outline generator (horizontal layout)
      const generateFrames = (count: number) => {
        const numCards = SITE_CONFIG.works.items.length;
        const cardW = SITE_CONFIG.three.cardWidth3D;
        const cardH = SITE_CONFIG.three.cardHeight3D;
        const spacingX = SITE_CONFIG.three.cardSpacing3D;
        const startX = 0;
        const centerY = SITE_CONFIG.three.cardCenterY3D;
        
        const pts: { x: number; y: number }[] = [];
        
        // Distribute all particles to card outlines (no lines between frames)
        const pointsPerCard = Math.floor(count / numCards);
        
        for (let c = 0; c < numCards; c++) {
          const centerX = startX + c * spacingX;
          const perimeter = 2 * (cardW + cardH);
          
          for (let i = 0; i < pointsPerCard; i++) {
            const dist = (i / pointsPerCard) * perimeter;
            let x = 0;
            let y = 0;
            
            if (dist < cardW) {
              x = -cardW / 2 + dist;
              y = cardH / 2;
            } else if (dist < cardW + cardH) {
              x = cardW / 2;
              y = cardH / 2 - (dist - cardW);
            } else if (dist < 2 * cardW + cardH) {
              x = cardW / 2 - (dist - cardW - cardH);
              y = -cardH / 2;
            } else {
              x = -cardW / 2;
              y = -cardH / 2 + (dist - 2 * cardW - cardH);
            }
            pts.push({ x: centerX + x, y: centerY + y });
          }
        }
        
        // Pad the remaining points to match the exact count
        while (pts.length < count) {
          pts.push({ ...pts[pts.length - 1] });
        }
        
        return pts;
      };

      // Sort target coordinates horizontally so particles do not cross paths during morphing
      ptsArvex.sort((a, b) => a.x - b.x);

      const ptsExpertise = generateFrames(pCount);
      ptsExpertise.sort((a, b) => a.x - b.x);

      const ptsDispersed: { x: number; y: number; z: number }[] = [];
      const ptsLine: { x: number; y: number; z: number }[] = [];

      const centerY = SITE_CONFIG.three.cardCenterY3D;
      for (let i = 0; i < pCount; i++) {
        // Sweep to the right as a tight horizontal stroke, but randomized so it doesn't look like italic text
        const t = Math.random();
        ptsDispersed.push({
          x: 6.0 + t * 4.0,            // spread along x from 6 to 10 (off-screen right)
          y: centerY + (Math.random() - 0.5) * 0.4, // shifted down to match card center
          z: (Math.random() - 0.5) * 0.3  // minimal depth
        });

        // Re-enter as a similar horizontal line across the screen
        const t2 = Math.random();
        ptsLine.push({
          x: -4.0 + t2 * 8.0, 
          y: centerY + (Math.random() - 0.5) * 0.4, // Keep it as a tight line shifted down
          z: (Math.random() - 0.5) * 0.3 
        });
      }

      // Sort transitions horizontally by X coordinate to guarantee smooth mapping
      ptsDispersed.sort((a, b) => a.x - b.x);
      ptsLine.sort((a, b) => a.x - b.x);

      const targetPositionsArvex = new Float32Array(pCount * 3);
      const targetPositionsExpertise = new Float32Array(pCount * 3);
      const targetPositionsDispersed = new Float32Array(pCount * 3);
      const targetPositionsLine = new Float32Array(pCount * 3);
      const curveAngles = new Float32Array(pCount);
      const curveAmplitudes = new Float32Array(pCount);
      const positions = new Float32Array(pCount * 3);
      const currentPositions = new Float32Array(pCount * 3);
      const velocitiesX = new Float32Array(pCount);
      const velocitiesY = new Float32Array(pCount);
      const velocitiesZ = new Float32Array(pCount);

      for (let i = 0; i < pCount; i++) {
        const ptArvex = ptsArvex[i];
        targetPositionsArvex[i * 3] = ptArvex.x;
        targetPositionsArvex[i * 3 + 1] = ptArvex.y;
        targetPositionsArvex[i * 3 + 2] = 0;

        // Base direction pointing away from center (x=0) and creating elegant curves
        let angle = 0;
        if (ptArvex.x < -0.8) {
          // Left side: sweep leftwards and up/down (angle in range [3pi/4, 5pi/4])
          angle = Math.PI + (Math.random() - 0.5) * 1.5; 
        } else if (ptArvex.x > 0.8) {
          // Right side: sweep rightwards and up/down (angle in range [-3pi/8, 3pi/8])
          angle = (Math.random() - 0.5) * 1.5;
        } else {
          // Middle: sweep upwards or downwards (around pi/2 or -pi/2)
          angle = (Math.random() > 0.5 ? 1 : -1) * (Math.PI / 2 + (Math.random() - 0.5) * 1.0);
        }
        
        curveAngles[i] = angle;
        
        // Curve amplitude: randomize it to create organic, overlapping paths
        // Give particles on the outer edges larger sweeps
        const distFromCenter = Math.abs(ptArvex.x);
        curveAmplitudes[i] = 1.0 + Math.random() * 2.5 + distFromCenter * 0.8;

        const ptExpertise = ptsExpertise[i];
        // Add fuzziness (noise) to the frames so they aren't perfectly straight lines
        targetPositionsExpertise[i * 3] = ptExpertise.x + (Math.random() - 0.5) * 0.2;
        targetPositionsExpertise[i * 3 + 1] = ptExpertise.y + (Math.random() - 0.5) * 0.2;
        targetPositionsExpertise[i * 3 + 2] = (Math.random() - 0.5) * 0.2;

        targetPositionsDispersed[i * 3] = ptsDispersed[i].x;
        targetPositionsDispersed[i * 3 + 1] = ptsDispersed[i].y;
        targetPositionsDispersed[i * 3 + 2] = ptsDispersed[i].z;

        targetPositionsLine[i * 3] = ptsLine[i].x;
        targetPositionsLine[i * 3 + 1] = ptsLine[i].y;
        targetPositionsLine[i * 3 + 2] = ptsLine[i].z;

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
        targetPositionsArvex,
        targetPositionsExpertise,
        targetPositionsDispersed,
        targetPositionsLine,
        velocitiesX,
        velocitiesY,
        velocitiesZ,
        currentPositions,
        curveAngles,
        curveAmplitudes,
      });
    };

    if (document.fonts) {
      document.fonts.ready.then(generateParticles);
    } else {
      generateParticles();
    }
  }, [densitySpacing]);

  const transitionProgress = useRef(0);
  useEffect(() => {
    if (!loading && pointsData) {
      gsap.to(transitionProgress, {
        current: 1.0,
        duration: 3.5,
        ease: "power3.out",
      });
    }
  }, [loading, pointsData]);

  // Responsive scale factor for the logo
  const logoScale = Math.min(1.2, viewport.width / 12) * scaleMultiplier;

  useFrame((state) => {
    if (!pointsRef.current || !pointsData) return;

    const posAttr = pointsRef.current.geometry.attributes.position
      .array as Float32Array;

    const [logoX, logoY, logoZ] = position;

    // Track scroll and calculate scrollProgress
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const pinRange = vh * (SITE_CONFIG.hero.pinDurationPercent / 100);
    // Map progress to match the pinning range of the Hero component
    const targetProgress = Math.min(1.0, Math.max(0.0, scrollY / pinRange));
    
    // Smooth lerping of scroll progress
    scrollProgress.current = THREE.MathUtils.lerp(
      scrollProgress.current,
      targetProgress,
      0.08
    );
    const sProgress = scrollProgress.current;

    // Update group position and scale dynamically on frame
    const currentY = THREE.MathUtils.lerp(logoY, 0, sProgress);
    const currentScale = logoScale * THREE.MathUtils.lerp(1.0, 0.85, sProgress);
    
    const darkProgress = darkProgressRef.current;

    if (groupRef.current) {
      groupRef.current.position.y = currentY;
      // Parallax slide-out to the left as transition to dark/APPS state occurs
      groupRef.current.position.x = -darkProgress * 6.0;
      groupRef.current.scale.setScalar(currentScale);
    }

    // Transition particle colors and fade them out
    if (pointsRef.current) {
      const material = pointsRef.current.material as THREE.PointsMaterial;
      if (particlesHiddenRef.current) {
        material.opacity = 0;
      } else {
        material.color.r = THREE.MathUtils.lerp(0.039, 1.0, darkProgress);
        material.color.g = THREE.MathUtils.lerp(0.039, 1.0, darkProgress);
        material.color.b = THREE.MathUtils.lerp(0.047, 1.0, darkProgress);
        material.opacity = 0.95 * (1.0 - darkProgress);
      }
    }

    // Relative mouse coordinate based on group Y position
    const mouseX = (mouse.current.x * viewport.width) / 2 - logoX;
    const mouseY = (mouse.current.y * viewport.height) / 2 - currentY;

    const {
      particleCount,
      currentPositions,
      targetPositionsArvex,
      targetPositionsExpertise,
      targetPositionsDispersed,
      targetPositionsLine,
      velocitiesX,
      velocitiesY,
      velocitiesZ,
      curveAngles,
      curveAmplitudes,
    } = pointsData;
    const tProgress = transitionProgress.current;

    // Repulsion hover radius
    const radius = mouseRadius;
    const radiusSq = radius * radius;

    const time = state.clock.getElapsedTime();
    const speed = idleSpeed;
    const amp = idleAmplitude;

    for (let i = 0; i < particleCount; i++) {
      let x = currentPositions[i * 3];
      let y = currentPositions[i * 3 + 1];
      let z = currentPositions[i * 3 + 2];

      let tx = 0;
      let ty = 0;
      let tz = 0;

      const txArvex = targetPositionsArvex[i * 3];
      const tyArvex = targetPositionsArvex[i * 3 + 1];
      const tzArvex = targetPositionsArvex[i * 3 + 2];

      const txDispersed = targetPositionsDispersed[i * 3];
      const tyDispersed = targetPositionsDispersed[i * 3 + 1];
      const tzDispersed = targetPositionsDispersed[i * 3 + 2];

      const txLine = targetPositionsLine[i * 3];
      const tyLine = targetPositionsLine[i * 3 + 1];
      const tzLine = targetPositionsLine[i * 3 + 2];

      const txFrames = targetPositionsExpertise[i * 3];
      const tyFrames = targetPositionsExpertise[i * 3 + 1];
      const tzFrames = targetPositionsExpertise[i * 3 + 2];

      // Staggered sweep delay based on horizontal order (index) to create a premium wave transition
      const progressShift = (i / particleCount) * 0.35; // 35% delay range

      if (sProgress < 0.99) {
        // Range 1: Move from Arvex to Dispersed
        const sp = Math.min(1.0, Math.max(0.0, (sProgress - progressShift) / (1.0 - 0.35)));
        
        // Curved offset path using sine curve deflection (deflects in custom angle and depth)
        const curveFactor = Math.sin(Math.PI * sp);
        const offsetX = curveAmplitudes[i] * Math.cos(curveAngles[i]) * curveFactor;
        const offsetY = curveAmplitudes[i] * Math.sin(curveAngles[i]) * curveFactor;
        const offsetZ = curveAmplitudes[i] * 0.45 * curveFactor;

        tx = THREE.MathUtils.lerp(txArvex, txDispersed, sp) + offsetX;
        ty = THREE.MathUtils.lerp(tyArvex, tyDispersed, sp) + offsetY;
        tz = THREE.MathUtils.lerp(tzArvex, tzDispersed, sp) + (i % 2 === 0 ? offsetZ : -offsetZ);
      } else {
        // Range 2: Past pinning range (Works scroll progress)
        // Lerp coordinates based on Works scroll progress
        const worksProgress = Math.min(1.0, Math.max(0.0, (scrollY - pinRange) / vh));
        
        if (worksProgress < 0.4) {
          // Stage A: Gather from dispersed cloud to the thin line on the right
          const tBase = worksProgress / 0.4;
          const t = Math.min(1.0, Math.max(0.0, (tBase - progressShift) / (1.0 - 0.35)));
          tx = THREE.MathUtils.lerp(txDispersed, txLine, t);
          ty = THREE.MathUtils.lerp(tyDispersed, tyLine, t);
          tz = THREE.MathUtils.lerp(tzDispersed, tzLine, t);
        } else {
          // Stage B: Expand from the thin line to the horizontal card outlines
          const tBase = (worksProgress - 0.4) / 0.6;
          const t = Math.min(1.0, Math.max(0.0, (tBase - progressShift) / (1.0 - 0.35)));
          tx = THREE.MathUtils.lerp(txLine, txFrames, t);
          ty = THREE.MathUtils.lerp(tyLine, tyFrames, t);
          tz = THREE.MathUtils.lerp(tzLine, tzFrames, t);
        }
      }

      const dxMouse = x - mouseX;
      const dyMouse = y - mouseY;
      const distMouseSq = dxMouse * dxMouse + dyMouse * dyMouse;

      // Idle wave offsets combining different spatial frequencies
      const waveX = Math.sin(time * speed + ty * 2.2 + tx * 1.4) * amp;
      const waveY =
        Math.cos(time * speed * 0.85 + tx * 1.8 + ty * 0.8) * amp * 0.75;
      const waveZ =
        Math.sin(time * speed * 1.1 + tx * 1.1 - ty * 1.1) * amp * 1.4;

      // PHYSICS SLEEP: Skips calculations when particle is settled, but keeps idle waves running
      if (tProgress > 0.99 && (sProgress < 0.01 || sProgress > 0.99)) {
        const isSettled =
          Math.abs(tx - x) < 0.01 &&
          Math.abs(ty - y) < 0.01 &&
          Math.abs(tz - z) < 0.01;
        const isStill =
          Math.abs(velocitiesX[i]) < 0.005 && Math.abs(velocitiesY[i]) < 0.005;

        if (isSettled && isStill && distMouseSq > radiusSq) {
          currentPositions[i * 3] = tx;
          currentPositions[i * 3 + 1] = ty;
          currentPositions[i * 3 + 2] = tz;
          posAttr[i * 3] = tx + waveX;
          posAttr[i * 3 + 1] = ty + waveY;
          posAttr[i * 3 + 2] = tz + waveZ;
          velocitiesX[i] = 0;
          velocitiesY[i] = 0;
          velocitiesZ[i] = 0;
          continue;
        }
      }

      const springConst = springBase + tProgress * springGrowth;
      let ax = (tx - x) * springConst;
      let ay = (ty - y) * springConst;
      let az = (tz - z) * springConst;

      if (distMouseSq < radiusSq) {
        const dist = Math.sqrt(distMouseSq);
        const force = (radius - dist) / radius;
        ax += (dxMouse / dist) * force * mouseForce;
        ay += (dyMouse / dist) * force * mouseForce;
        az += (Math.random() - 0.5) * force * (mouseForce * 0.45);
      }

      velocitiesX[i] = velocitiesX[i] * damping + ax;
      velocitiesY[i] = velocitiesY[i] * damping + ay;
      velocitiesZ[i] = velocitiesZ[i] * damping + az;

      // Limit particle speed to prevent chaotic explosions when scrolling fast
      const maxVel = 0.15; // Premium speed cap for smooth flow
      const velSq = velocitiesX[i] * velocitiesX[i] + velocitiesY[i] * velocitiesY[i] + velocitiesZ[i] * velocitiesZ[i];
      if (velSq > maxVel * maxVel) {
        const vel = Math.sqrt(velSq);
        velocitiesX[i] = (velocitiesX[i] / vel) * maxVel;
        velocitiesY[i] = (velocitiesY[i] / vel) * maxVel;
        velocitiesZ[i] = (velocitiesZ[i] / vel) * maxVel;
      }

      x += velocitiesX[i];
      y += velocitiesY[i];
      z += velocitiesZ[i];

      currentPositions[i * 3] = x;
      currentPositions[i * 3 + 1] = y;
      currentPositions[i * 3 + 2] = z;

      posAttr[i * 3] = x + waveX;
      posAttr[i * 3 + 1] = y + waveY;
      posAttr[i * 3 + 2] = z + waveZ;
    }

    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  if (!pointsData) return null;

  return (
    <group
      ref={groupRef}
      position={[position[0], position[1], position[2]]}
      scale={[logoScale, logoScale, logoScale]}
    >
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
          opacity={0.95}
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
  useFrame((state) => {
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    
    // Pin range matches Hero pinning duration (derived from config)
    const pinRange = vh * (SITE_CONFIG.hero.pinDurationPercent / 100);
    
    // Panning starts past pinRange (exactly when Hero unpins)
    const panStart = pinRange;
    const scrollPastPan = Math.max(0, scrollY - panStart);
    
    // Panning should complete over the first 3.0 * vh (duration of card horizontal scroll phase)
    const panDurationVh = 3.0;
    const clampedScrollPastPan = Math.min(panDurationVh * vh, scrollPastPan);
    
    // Pan horizontally past the panStart point dynamically based on works scroll duration and total pan distance
    const totalPan = (SITE_CONFIG.works.items.length - 1) * SITE_CONFIG.three.cardSpacing3D;
    const targetCamX = (clampedScrollPastPan / vh) * (totalPan / panDurationVh);
    
    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      targetCamX,
      0.06
    );
    
    // Camera Y is now fixed at 0 since frames are horizontal!
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      0,
      0.06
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
    return () => window.removeEventListener("apps-progress", handleAppsProgress);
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
    const targetX = camX - 8.0 + (8.0 - 1.75) * smoothedEntry - (8.0 - 1.75) * smoothedExit;
    const targetY = idleY;
    const targetZ = THREE.MathUtils.lerp(-2.0, 0.0, smoothedEntry);

    phoneRef.current.position.set(targetX, targetY, targetZ);

    // 3. Premium Rotation:
    // Y-spin: spins from profile/back angle (Math.PI * 1.2) to front-facing screen (-Math.PI * 0.15)
    phoneRef.current.rotation.y = THREE.MathUtils.lerp(
      Math.PI * 1.2,
      -Math.PI * 0.15,
      smoothedEntry
    ) + Math.sin(time * 0.5) * 0.08;

    // X-tilt: tilts from angled (-0.4) to upright (0.05)
    phoneRef.current.rotation.x = THREE.MathUtils.lerp(
      -0.4,
      0.05,
      smoothedEntry
    ) + Math.cos(time * 0.5) * 0.04;

    // Z-roll: rolls from slanted (-0.3) to upright (0.0)
    phoneRef.current.rotation.z = THREE.MathUtils.lerp(
      -0.3,
      0.0,
      smoothedEntry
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
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "10px 24px",
            fontSize: "12px",
            fontWeight: "bold",
            opacity: 0.8,
            color: "#ffffff"
          }}>
            <span>9:41</span>
            <div style={{ display: "flex", gap: "6px" }}>
              <span>5G</span>
              <span>100%</span>
            </div>
          </div>

          {/* App Header */}
          <div style={{ padding: "16px 24px" }}>
            <h1 style={{ fontSize: "24px", fontWeight: "900", margin: 0, letterSpacing: "-0.5px" }}>ARVEX</h1>
            <span style={{ fontSize: "12px", opacity: 0.6 }}>CREATIVE SYSTEMS</span>
          </div>

          {/* Apps mock listing */}
          <div style={{
            padding: "0 24px",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            overflowY: "auto",
            height: "560px",
            scrollbarWidth: "none"
          }}>
            {/* Aether Card */}
            <div style={{
              background: "linear-gradient(135deg, #a78bfa, #7c3aed)",
              borderRadius: "20px",
              padding: "20px",
              display: "flex",
              flexDirection: "column",
              gap: "24px",
              minHeight: "150px"
            }}>
              <div>
                <span style={{ fontSize: "10px", fontWeight: "bold", opacity: 0.8, textTransform: "uppercase" }}>01 / AUDIO CONTROL</span>
                <h3 style={{ fontSize: "18px", fontWeight: "800", margin: "4px 0 0 0" }}>Aether Engine</h3>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                <span style={{ fontSize: "11px", opacity: 0.9 }}>DEVICES CONNECTED</span>
                <div style={{ width: "24px", height: "24px", borderRadius: "50%", backgroundColor: "rgba(255,255,255,0.2)" }} />
              </div>
            </div>

            {/* Neural Card */}
            <div style={{
              background: "linear-gradient(135deg, #60a5fa, #2563eb)",
              borderRadius: "20px",
              padding: "20px",
              display: "flex",
              flexDirection: "column",
              gap: "24px",
              minHeight: "150px"
            }}>
              <div>
                <span style={{ fontSize: "10px", fontWeight: "bold", opacity: 0.8, textTransform: "uppercase" }}>02 / AI SYSTEM</span>
                <h3 style={{ fontSize: "18px", fontWeight: "800", margin: "4px 0 0 0" }}>Neural core</h3>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                <span style={{ fontSize: "11px", opacity: 0.9 }}>92.4 TFLOPS ACTIVE</span>
                <div style={{ width: "24px", height: "24px", borderRadius: "50%", backgroundColor: "rgba(255,255,255,0.2)" }} />
              </div>
            </div>

            {/* Vortex Card */}
            <div style={{
              background: "linear-gradient(135deg, #f59e0b, #d97706)",
              borderRadius: "20px",
              padding: "20px",
              display: "flex",
              flexDirection: "column",
              gap: "24px",
              minHeight: "150px"
            }}>
              <div>
                <span style={{ fontSize: "10px", fontWeight: "bold", opacity: 0.8, textTransform: "uppercase" }}>03 / SECURE PAY</span>
                <h3 style={{ fontSize: "18px", fontWeight: "800", margin: "4px 0 0 0" }}>Vortex wallet</h3>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                <span style={{ fontSize: "11px", opacity: 0.9 }}>VERIFIED TRANSACTION</span>
                <div style={{ width: "24px", height: "24px", borderRadius: "50%", backgroundColor: "rgba(255,255,255,0.2)" }} />
              </div>
            </div>
          </div>
        </Html>
      </group>
    </group>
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
    <div id="canvas-container" style={{ pointerEvents: "none", backgroundColor: "#000000" }}>
      {/* APPS Watermark behind the white window */}
      <div
        ref={bgAppsRef}
        style={{
          position: 'absolute',
          left: '50%',
          top: '22%',
          transform: 'translate(-50%, -50%) scale(5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 'clamp(2rem, 5.5vw, 3.8rem)',
          color: '#ffffff',
          opacity: 0.85,
          pointerEvents: 'none',
          zIndex: -4, // Behind white-bg-window
        }}
      >
        <svg viewBox="0 0 400 100" style={{ width: '4em', height: '1em', overflow: 'visible' }}>
          <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fill="currentColor" fontWeight="800" fontSize="85" letterSpacing="-0.03em" fontFamily="inherit">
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
        opacity={0.05}
        dissipation={0.8}
        velocityDissipation={0.1}
      />
      <Canvas camera={{ position: [0, 0, SITE_CONFIG.three.cameraZ], fov: SITE_CONFIG.three.cameraFov }} dpr={[1, 2]}>
        <ambientLight intensity={1.0} />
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
        <Phone3D />
        <SceneController />
      </Canvas>
    </div>
  );
}
