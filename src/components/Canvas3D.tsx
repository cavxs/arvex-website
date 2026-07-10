'use client';
import { useRef, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// 3D Fibonacci Spiral particle system
const FibonacciSpiral = () => {
  const pointsRef = useRef<THREE.Points>(null);
  const { pointer } = useThree();

  const particleCount = 1200;

  // Generate the coordinates of the spiral using the golden ratio / Fibonacci spiral mathematical distribution
  const [positions, colors] = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const cols = new Float32Array(particleCount * 3);
    const goldenAngle = 137.5 * (Math.PI / 180); // Fibonacci Golden Angle

    for (let i = 0; i < particleCount; i++) {
      // radius grows logarithmically/square-root based on distance from center
      const r = Math.sqrt(i) * 0.16;
      const theta = i * goldenAngle;

      const x = r * Math.cos(theta);
      const y = r * Math.sin(theta);
      
      // Give a slight wavy 3D depth to make it look like a vortex shell
      const z = Math.sin(r * 1.5) * 0.6 + (Math.random() - 0.5) * 0.1;

      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      // Golden gradient color palette from golden yellow to amber and soft white
      const mixRatio = i / particleCount;
      const col = new THREE.Color('#d97706') // Amber
        .lerp(new THREE.Color('#fcd34d'), mixRatio * 0.6) // Light Amber
        .lerp(new THREE.Color('#ffffff'), mixRatio * 0.4); // White edges
      
      cols[i * 3] = col.r;
      cols[i * 3 + 1] = col.g;
      cols[i * 3 + 2] = col.b;
    }

    return [pos, cols];
  }, []);

  useFrame((state) => {
    if (!pointsRef.current) return;

    // Slow atmospheric rotation
    const t = state.clock.getElapsedTime();
    pointsRef.current.rotation.z = t * 0.05;

    // Smooth tilt interaction based on pointer coordinates
    const targetX = pointer.y * 0.4;
    const targetY = pointer.x * 0.4;
    
    pointsRef.current.rotation.x = THREE.MathUtils.lerp(pointsRef.current.rotation.x, targetX, 0.06);
    pointsRef.current.rotation.y = THREE.MathUtils.lerp(pointsRef.current.rotation.y, targetY, 0.06);
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-color"
          args={[colors, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.06}
        sizeAttenuation
        vertexColors
        transparent
        opacity={0.7}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
};

export default function Canvas3D() {
  return (
    <div id="canvas-container">
      {/* Light background color to match the aesthetic */}
      <div style={{ position: 'absolute', inset: 0, backgroundColor: '#fafafa', zIndex: -2 }} />
      <Canvas camera={{ position: [0, 0, 7], fov: 45 }} dpr={[1, 2]}>
        <ambientLight intensity={0.8} />
        <FibonacciSpiral />
      </Canvas>
    </div>
  );
}
