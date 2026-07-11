"use client";
import { useRef, useMemo, useEffect, useState, useCallback } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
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
          rangeY: [SITE_CONFIG.three.cardCenterY3D - 0.2, SITE_CONFIG.three.cardCenterY3D + 0.2],
          rangeZ: [-0.15, 0.15],
        },
        frames: {
          type: "frames",
          cardWidth: SITE_CONFIG.three.cardWidth3D,
          cardHeight: SITE_CONFIG.three.cardHeight3D,
          spacingX: SITE_CONFIG.three.cardSpacing3D,
          numCards: SITE_CONFIG.works.items.length,
          centerY: SITE_CONFIG.three.cardCenterY3D,
        },
      },
      "arvex"
    );
  }, [densitySpacing]);

  // Responsive scale factor for the logo
  const logoScale = Math.min(1.2, viewport.width / 12) * scaleMultiplier;

  // High-performance scroll/timeline segment resolver called inside useFrame of the child
  const getSegment = useCallback(() => {
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const pinRange = vh * (SITE_CONFIG.hero.pinDurationPercent / 100);

    const targetProgress = Math.min(1.0, Math.max(0.0, scrollY / pinRange));
    scrollProgress.current = THREE.MathUtils.lerp(
      scrollProgress.current,
      targetProgress,
      0.08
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
      const worksProgress = Math.min(1.0, Math.max(0.0, (scrollY - pinRange) / vh));
      if (worksProgress < 0.4) {
        return {
          from: "dispersed",
          to: "line",
          progress: worksProgress / 0.4,
        };
      } else {
        return {
          from: "line",
          to: "frames",
          progress: (worksProgress - 0.4) / 0.6,
        };
      }
    }
  }, []);

  useFrame(() => {
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const pinRange = vh * (SITE_CONFIG.hero.pinDurationPercent / 100);
    const targetProgress = Math.min(1.0, Math.max(0.0, scrollY / pinRange));
    
    // Smooth lerping of scroll progress for group transforms
    const sProgress = THREE.MathUtils.lerp(
      scrollProgress.current,
      targetProgress,
      0.08
    );

    const [logoX, logoY, logoZ] = position;
    const currentY = THREE.MathUtils.lerp(logoY, 0, sProgress);
    const currentScale = logoScale * THREE.MathUtils.lerp(1.0, 0.85, sProgress);
    
    const darkProgress = darkProgressRef.current;

    if (groupRef.current) {
      // Animate group transform attributes
      groupRef.current.position.y = currentY;
      // Parallax slide-out to the left as transition to dark/APPS state occurs
      groupRef.current.position.x = -darkProgress * 6.0;
      groupRef.current.scale.setScalar(currentScale);

      // Transition material properties
      const pointsMesh = groupRef.current.children[0] as THREE.Points;
      if (pointsMesh) {
        const material = pointsMesh.material as THREE.PointsMaterial;
        if (particlesHiddenRef.current) {
          material.opacity = 0;
        } else {
          material.color.r = THREE.MathUtils.lerp(0.039, 1.0, darkProgress);
          material.color.g = THREE.MathUtils.lerp(0.039, 1.0, darkProgress);
          material.color.b = THREE.MathUtils.lerp(0.047, 1.0, darkProgress);
          material.opacity = 0.95 * (1.0 - darkProgress);
        }
      }
    }
  });

  return (
    <group position={[position[0], position[1], position[2]]}>
      <ShapeMorpher
        ref={groupRef}
        shapes={alignedShapes}
        primaryShapeKey="arvex"
        getSegment={getSegment}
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
