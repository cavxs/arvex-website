'use client';
import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';

// SVG coordinate vertices for the letters ARVEX (approx. 143x137 viewBox)
const LETTERS_DATA: { [key: string]: { points: [number, number][] }[] } = {
  A: [
    { points: [[0, 136.73], [73.79, 0], [142.16, 136.73]] }
  ],
  R: [
    { points: [[0, 136.73], [0, 0], [99, 0], [142.92, 46.73], [99, 89.87], [142.92, 136.73]] }
  ],
  V: [
    { points: [[0, 0], [142.16, 0], [71.08, 136.73]] }
  ],
  E: [
    { points: [[123.01, 0], [0, 0], [0.47, 136.73], [123.48, 136.73]] }, // Stem
    { points: [[96.76, 0], [143.29, 0], [143.29, 37], [96.76, 37]] }, // Top Bar
    { points: [[96.76, 49.87], [143.29, 49.87], [143.29, 86.87], [96.76, 86.87]] }, // Mid Bar
    { points: [[96.76, 99.73], [143.29, 99.73], [143.29, 136.73], [96.76, 136.73]] } // Bottom Bar
  ],
  X: [
    { points: [[0, 136.73], [60.46, 136.73], [142.16, 0], [81.7, 0]] }
  ]
};

interface ShardState {
  id: string;
  shape: THREE.Shape;
  localTargetPosition: THREE.Vector3;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  rotation: THREE.Euler;
  angularVelocity: THREE.Vector3;
  isLocked: boolean;
}

interface LetterState {
  char: string;
  targetX: number;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  rotation: THREE.Euler;
  angularVelocity: THREE.Vector3;
  isBroken: boolean;
  isSpawned: boolean;
  wasThrown: boolean;
  intactGeometry: THREE.ExtrudeGeometry;
  shards: ShardState[];
}

const EXTRUDE_SETTINGS = {
  depth: 0.15,
  bevelEnabled: true,
  bevelThickness: 0.02,
  bevelSize: 0.005,
  bevelSegments: 2
};

// Helper to initialize positions, intact shape, and shard shapes
const initializeLetters = (viewportWidth: number, viewportHeight: number) => {
  const letters: LetterState[] = [];
  const chars = ['A', 'R', 'V', 'E', 'X'];
  
  chars.forEach((char, letterIdx) => {
    const polygons = LETTERS_DATA[char];
    
    // Bounding box calculation for centering
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    polygons.forEach(poly => {
      poly.points.forEach(([x, y]) => {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      });
    });
    
    const letterW = maxX - minX;
    const letterH = maxY - minY;
    const letterCX = minX + letterW / 2;
    const letterCY = minY + letterH / 2;
    
    const scale = 1.4 / 136.73; // scale to ~1.4 units height
    
    // 1. Build intact letter geometry
    const letterShapes: THREE.Shape[] = [];
    polygons.forEach(poly => {
      const processedPoints = poly.points.map(([x, y]) => {
        return new THREE.Vector2(
          (x - letterCX) * scale,
          -(y - letterCY) * scale
        );
      });
      
      const shape = new THREE.Shape();
      shape.moveTo(processedPoints[0].x, processedPoints[0].y);
      for (let i = 1; i < processedPoints.length; i++) {
        shape.lineTo(processedPoints[i].x, processedPoints[i].y);
      }
      shape.closePath();
      letterShapes.push(shape);
    });
    
    const intactGeometry = new THREE.ExtrudeGeometry(letterShapes, EXTRUDE_SETTINGS);
    intactGeometry.center();
    
    // 2. Build shards
    const shards: ShardState[] = [];
    let shardCounter = 0;
    polygons.forEach((poly, polyIdx) => {
      const processedPoints = poly.points.map(([x, y]) => {
        return new THREE.Vector2(
          (x - letterCX) * scale,
          -(y - letterCY) * scale
        );
      });
      
      const centroid = new THREE.Vector2(0, 0);
      processedPoints.forEach(p => centroid.add(p));
      centroid.divideScalar(processedPoints.length);
      
      const numEdges = processedPoints.length;
      for (let i = 0; i < numEdges; i++) {
        const p1 = processedPoints[i];
        const p2 = processedPoints[(i + 1) % numEdges];
        
        const shardCentroid = new THREE.Vector2()
          .addVectors(p1, p2)
          .add(centroid)
          .divideScalar(3);
          
        const localPoints = [p1, p2, centroid].map(p => p.clone().sub(shardCentroid));
        
        const shape = new THREE.Shape();
        shape.moveTo(localPoints[0].x, localPoints[0].y);
        shape.lineTo(localPoints[1].x, localPoints[1].y);
        shape.lineTo(localPoints[2].x, localPoints[2].y);
        shape.closePath();
        
        shards.push({
          id: `${char}_p${polyIdx}_s${shardCounter++}`,
          shape,
          localTargetPosition: new THREE.Vector3(shardCentroid.x, shardCentroid.y, 0),
          position: new THREE.Vector3(),
          velocity: new THREE.Vector3(),
          rotation: new THREE.Euler(),
          angularVelocity: new THREE.Vector3(),
          isLocked: true
        });
      }
    });
    
    const letterScale = Math.min(1.0, viewportWidth / 8.5);
    const targetX = (letterIdx - 2) * 1.6 * letterScale;
    
    const initialPosition = new THREE.Vector3(
      targetX + (Math.random() - 0.5) * 0.4,
      viewportHeight / 2 + 1.5,
      (Math.random() - 0.5) * 0.2
    );
    
    const initialVelocity = new THREE.Vector3(
      (Math.random() - 0.5) * 0.5,
      -2.0 - Math.random() * 2.0,
      (Math.random() - 0.5) * 0.2
    );
    
    const initialRotation = new THREE.Euler(
      (Math.random() - 0.5) * 0.5,
      (Math.random() - 0.5) * 0.5,
      (Math.random() - 0.5) * 0.5
    );
    
    const initialAngularVelocity = new THREE.Vector3(
      (Math.random() - 0.5) * 2,
      (Math.random() - 0.5) * 2,
      (Math.random() - 0.5) * 2
    );
    
    letters.push({
      char,
      targetX,
      position: initialPosition,
      velocity: initialVelocity,
      rotation: initialRotation,
      angularVelocity: initialAngularVelocity,
      isBroken: false,
      isSpawned: false,
      wasThrown: false,
      intactGeometry,
      shards
    });
  });
  
  return letters;
};

const PhysicsLoaderScene = ({ 
  isLoaded, 
  isTriggered,
  onAssembled,
  activeDragRef
}: { 
  isLoaded: boolean; 
  isTriggered: boolean;
  onAssembled: () => void;
  activeDragRef: React.MutableRefObject<any>;
}) => {
  const { viewport, pointer } = useThree();
  const lettersRef = useRef<LetterState[]>([]);
  const letterGroupsRef = useRef<(THREE.Group | null)[]>([]);
  const [initialized, setInitialized] = useState(false);
  const [brokenState, setBrokenState] = useState<{ [key: number]: boolean }>({});
  const [spawnedState, setSpawnedState] = useState<{ [key: number]: boolean }>({});
  
  const lastMousePosRef = useRef(new THREE.Vector3());
  const mouseVelocityRef = useRef(new THREE.Vector3());
  const mouseLightRef = useRef<THREE.PointLight>(null);

  useEffect(() => {
    if (viewport.width > 0 && viewport.height > 0 && !initialized) {
      lettersRef.current = initializeLetters(viewport.width, viewport.height);
      setInitialized(true);
    }
  }, [viewport.width, viewport.height, initialized]);

  useEffect(() => {
    if (!initialized) return;
    const letters = lettersRef.current;
    letters.forEach((letter, idx) => {
      const delay = idx * 0.75;
      gsap.delayedCall(delay, () => {
        if (!lettersRef.current[idx].isSpawned) {
          lettersRef.current[idx].isSpawned = true;
          setSpawnedState(prev => ({ ...prev, [idx]: true }));
        }
      });
    });
  }, [initialized]);

  useEffect(() => {
    if (isLoaded && initialized) {
      const letters = lettersRef.current;
      letters.forEach((letter, idx) => {
        if (!letter.isSpawned) {
          letter.isSpawned = true;
          setSpawnedState(prev => ({ ...prev, [idx]: true }));
        }
      });
    }
  }, [isLoaded, initialized]);

  const shatterLetter = (letterIdx: number, baseVelocity: THREE.Vector3) => {
    const letters = lettersRef.current;
    const letter = letters[letterIdx];
    if (letter.isBroken) return;
    letter.isBroken = true;
    setBrokenState(prev => ({ ...prev, [letterIdx]: true }));
    const parentRotationMatrix = new THREE.Matrix4().makeRotationFromEuler(letter.rotation);
    letter.shards.forEach((shard) => {
      shard.isLocked = false;
      const rotatedLocalPos = shard.localTargetPosition.clone().applyMatrix4(parentRotationMatrix);
      shard.position.copy(letter.position).add(rotatedLocalPos);
      shard.rotation.copy(letter.rotation);
      const explodeDir = shard.localTargetPosition.clone().normalize();
      const explodeForce = 2.0 + Math.random() * 3.0;
      shard.velocity.copy(baseVelocity).multiplyScalar(0.4).addScaledVector(explodeDir, explodeForce);
      shard.angularVelocity.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
    });
  };

  const handleDragStart = (e: any, letterIdx: number, shardIdx?: number) => {
    if (isTriggered) return;
    const letters = lettersRef.current;
    const letter = letters[letterIdx];
    const intersection3D = e.point;
    if (letter.isBroken && shardIdx !== undefined) {
      const shard = letter.shards[shardIdx];
      activeDragRef.current = { letterIdx, shardIdx, offset: intersection3D.clone().sub(shard.position) };
    } else {
      activeDragRef.current = { letterIdx, offset: intersection3D.clone().sub(letter.position) };
    }
  };

  useFrame((state, delta) => {
    if (!initialized) return;
    const dt = Math.min(delta, 0.03);
    const letters = lettersRef.current;
    const activeDrag = activeDragRef.current;
    const currentMousePos = new THREE.Vector3((pointer.x * viewport.width) / 2, (pointer.y * viewport.height) / 2, 0);
    mouseVelocityRef.current.subVectors(currentMousePos, lastMousePosRef.current).divideScalar(dt);
    lastMousePosRef.current.copy(currentMousePos);
    if (mouseLightRef.current) mouseLightRef.current.position.set(currentMousePos.x, currentMousePos.y, 2.0);

    if (activeDrag) {
      const targetPos = currentMousePos.clone().sub(activeDrag.offset);
      if (activeDrag.shardIdx !== undefined) {
        const shard = letters[activeDrag.letterIdx].shards[activeDrag.shardIdx];
        shard.position.lerp(targetPos, 0.25);
        shard.velocity.copy(mouseVelocityRef.current);
      } else {
        const letter = letters[activeDrag.letterIdx];
        letter.position.lerp(targetPos, 0.25);
        letter.velocity.copy(mouseVelocityRef.current);
        letter.wasThrown = true;
      }
    }

    const floorY = -viewport.height / 2 + 0.4;
    const wallX = viewport.width / 2 - 0.4;
    const ceilingY = viewport.height / 2 + 2.5;
    const mouseRadius = 0.6;
    const mouseSpeed = mouseVelocityRef.current.length();

    if (!isTriggered && !activeDrag) {
      letters.forEach((letter) => {
        if (!letter.isSpawned) return;
        if (!letter.isBroken) {
          const dist = letter.position.distanceTo(currentMousePos);
          if (dist < mouseRadius) {
            const dir = letter.position.clone().sub(currentMousePos);
            dir.z = 0; dir.normalize();
            const force = (mouseRadius - dist) * 2.0 + mouseSpeed * 0.02;
            letter.velocity.addScaledVector(dir, force);
          }
        } else {
          letter.shards.forEach((shard) => {
            const dist = shard.position.distanceTo(currentMousePos);
            const shardRadius = 0.35;
            if (dist < shardRadius) {
              const dir = shard.position.clone().sub(currentMousePos);
              dir.z = 0; dir.normalize();
              const force = (shardRadius - dist) * 2.5 + mouseSpeed * 0.02;
              shard.velocity.addScaledVector(dir, force);
            }
          });
        }
      });
    }

    let allAssembled = true;
    const letterScale = Math.min(1.0, viewport.width / 8.5);
    letters.forEach((letter, letterIdx) => {
      if (!letter.isSpawned) { allAssembled = false; return; }
      const groupMesh = letterGroupsRef.current[letterIdx];
      if (!groupMesh) return;
      const isDraggingLetter = activeDrag && activeDrag.letterIdx === letterIdx && activeDrag.shardIdx === undefined;
      letter.targetX = (letterIdx - 2) * 1.6 * letterScale;

      if (isTriggered) {
        const targetPos = new THREE.Vector3(letter.targetX, 0, 0);
        letter.position.lerp(targetPos, 0.08);
        letter.rotation.x = THREE.MathUtils.lerp(letter.rotation.x, 0, 0.08);
        letter.rotation.y = THREE.MathUtils.lerp(letter.rotation.y, 0, 0.08);
        letter.rotation.z = THREE.MathUtils.lerp(letter.rotation.z, 0, 0.08);
        if (letter.position.distanceTo(targetPos) > 0.02 || Math.abs(letter.rotation.z) > 0.02) allAssembled = false;
        if (letter.isBroken) {
          letter.shards.forEach((shard) => {
            const worldTargetPos = targetPos.clone().add(shard.localTargetPosition);
            shard.position.lerp(worldTargetPos, 0.08);
            shard.rotation.x = THREE.MathUtils.lerp(shard.rotation.x, 0, 0.08);
            shard.rotation.y = THREE.MathUtils.lerp(shard.rotation.y, 0, 0.08);
            shard.rotation.z = THREE.MathUtils.lerp(shard.rotation.z, 0, 0.08);
            if (shard.position.distanceTo(worldTargetPos) > 0.02) allAssembled = false;
          });
        }
      } else {
        if (!letter.isBroken) {
          if (!isDraggingLetter) {
            letter.velocity.y += -9.8 * dt;
            letter.velocity.multiplyScalar(0.985);
            letter.position.addScaledVector(letter.velocity, dt);
            letter.rotation.x += letter.angularVelocity.x * dt;
            letter.rotation.y += letter.angularVelocity.y * dt;
            letter.rotation.z += letter.angularVelocity.z * dt;
            if (letter.position.y < floorY) {
              letter.position.y = floorY;
              const impact = Math.abs(letter.velocity.y);
              letter.velocity.y = -letter.velocity.y * 0.45;
              letter.velocity.x *= 0.8;
              letter.angularVelocity.multiplyScalar(0.5);
              if (letter.wasThrown && impact > 4.5) shatterLetter(letterIdx, letter.velocity);
              letter.wasThrown = false;
            }
            if (letter.position.x < -wallX) { letter.position.x = -wallX; letter.velocity.x = -letter.velocity.x * 0.45; }
            else if (letter.position.x > wallX) { letter.position.x = wallX; letter.velocity.x = -letter.velocity.x * 0.45; }
            if (letter.position.y > ceilingY) { letter.position.y = ceilingY; letter.velocity.y = -letter.velocity.y * 0.45; }
          }
        } else {
          letter.shards.forEach((shard, shardIdx) => {
            const isDraggingShard = activeDrag && activeDrag.letterIdx === letterIdx && activeDrag.shardIdx === shardIdx;
            if (!isDraggingShard) {
              shard.velocity.y += -9.8 * dt;
              shard.velocity.multiplyScalar(0.985);
              shard.position.addScaledVector(shard.velocity, dt);
              shard.rotation.x += shard.angularVelocity.x * dt;
              shard.rotation.y += shard.angularVelocity.y * dt;
              shard.rotation.z += shard.angularVelocity.z * dt;
              if (shard.position.y < floorY) { shard.position.y = floorY; shard.velocity.y = -shard.velocity.y * 0.45; shard.velocity.x *= 0.75; }
            }
          });
        }
      }
      if (!letter.isBroken) { groupMesh.position.copy(letter.position); groupMesh.rotation.copy(letter.rotation); }
      else {
        groupMesh.position.set(0, 0, 0); groupMesh.rotation.set(0, 0, 0);
        letter.shards.forEach((shard, shardIdx) => {
          const mesh = groupMesh.children[shardIdx] as THREE.Mesh;
          if (mesh) { mesh.position.copy(shard.position); mesh.rotation.copy(shard.rotation); }
        });
      }
    });

    if (isTriggered && allAssembled) {
      letters.forEach((letter, letterIdx) => {
        letter.isBroken = false;
        letter.position.set(letter.targetX, 0, 0);
        letter.rotation.set(0, 0, 0);
        letter.velocity.set(0, 0, 0);
        letter.angularVelocity.set(0, 0, 0);
        letter.shards.forEach(s => s.isLocked = true);
        setBrokenState(prev => ({ ...prev, [letterIdx]: false }));
      });
      onAssembled();
    }
  });

  return (
    <group>
      <ambientLight intensity={0.8} />
      <directionalLight position={[5, 10, 5]} intensity={1.5} />
      <pointLight ref={mouseLightRef} color="#e0f2fe" intensity={3.5} distance={6.0} decay={1.5} />
      <pointLight position={[-6, -6, 4]} color="#38bdf8" intensity={1.0} />
      {lettersRef.current.map((letter, letterIdx) => {
        if (!spawnedState[letterIdx]) return null;
        return (
          <group key={letterIdx} ref={(el) => { letterGroupsRef.current[letterIdx] = el; }}>
            {!brokenState[letterIdx] ? (
              <mesh key="intact" geometry={letter.intactGeometry} onPointerDown={(e) => { e.stopPropagation(); handleDragStart(e, letterIdx); }}>
                <meshStandardMaterial color="#ffffff" roughness={0.25} metalness={0.05} emissive="#ffffff" emissiveIntensity={0.08} />
              </mesh>
            ) : (
              letter.shards.map((shard, shardIdx) => (
                <mesh key={shard.id} name={shard.id} onPointerDown={(e) => { e.stopPropagation(); handleDragStart(e, letterIdx, shardIdx); }}>
                  <extrudeGeometry args={[shard.shape, EXTRUDE_SETTINGS]} />
                  <meshStandardMaterial color="#ffffff" roughness={0.25} metalness={0.05} emissive="#ffffff" emissiveIntensity={0.08} side={THREE.DoubleSide} />
                </mesh>
              ))
            )}
          </group>
        );
      })}
    </group>
  );
};

export default function Loader({ onComplete }: { onComplete: () => void }) {
  const [progress, setProgress] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isTriggered, setIsTriggered] = useState(false);
  const [isAssembled, setIsAssembled] = useState(false);
  const [sweepPercent, setSweepPercent] = useState(0);

  const activeDragRef = useRef<any>(null);
  const sweepRef = useRef({ value: 0 });

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const obj = { val: 0 };
    const progressTween = gsap.to(obj, {
      val: 100,
      duration: 5.0,
      ease: 'power1.out',
      onUpdate: () => setProgress(Math.floor(obj.val)),
      onComplete: () => setIsLoaded(true)
    });
    return () => { progressTween.kill(); document.body.style.overflow = ''; };
  }, []);

  useEffect(() => {
    if (isAssembled) {
      const tl = gsap.timeline({ onComplete: () => { document.body.style.overflow = ''; onComplete(); } });
      tl.to(sweepRef.current, { value: 100, duration: 1.6, ease: 'power3.inOut', onUpdate: () => setSweepPercent(sweepRef.current.value) });
    }
  }, [isAssembled, onComplete]);

  const handlePointerUp = () => { activeDragRef.current = null; };

  return (
    <>
      <div id="loader-bar" style={{ position: 'fixed', top: `${sweepPercent}%`, left: '50%', transform: 'translate(-50%, -50%)', height: '3px', background: 'linear-gradient(90deg, #3b82f6, #38bdf8, #3b82f6)', boxShadow: '0 0 15px rgba(56, 189, 248, 0.9), 0 0 5px rgba(37, 99, 235, 0.5)', zIndex: 10000, width: isLoaded ? '100vw' : `${progress}vw`, transition: isLoaded ? 'width 0.8s cubic-bezier(0.25, 1, 0.5, 1)' : 'none', pointerEvents: 'none' }} />
      <div id="loader-container" style={{ position: 'fixed', inset: 0, backgroundColor: '#0a0a0c', zIndex: 9999, clipPath: `inset(${sweepPercent}% 0% 0% 0%)`, overflow: 'hidden', pointerEvents: isAssembled ? 'none' : 'auto' }}>
        <div style={{ position: 'absolute', inset: 0, width: '100vw', height: '100vh' }}>
          <Canvas camera={{ position: [0, 0, 8], fov: 45 }} onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp} style={{ width: '100%', height: '100%' }}>
            <PhysicsLoaderScene isLoaded={isLoaded} isTriggered={isTriggered} onAssembled={() => setIsAssembled(true)} activeDragRef={activeDragRef} />
          </Canvas>
        </div>
        <div style={{ position: 'absolute', bottom: '8vh', left: '50%', transform: 'translateX(-50%)', zIndex: 10001, pointerEvents: 'none', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          {!isLoaded ? (
            <div style={{ color: 'rgba(255, 255, 255, 0.45)', fontFamily: 'sans-serif', fontSize: '0.75rem', letterSpacing: '0.3em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '1rem', background: 'rgba(255, 255, 255, 0.02)', padding: '0.6rem 1.2rem', borderRadius: '999px', border: '1px solid rgba(255, 255, 255, 0.05)', backdropFilter: 'blur(4px)' }}>
              <span style={{ display: 'inline-block', width: '6px', height: '6px', backgroundColor: '#38bdf8', borderRadius: '50%' }} />
              <span>System Initializing &bull; {progress}%</span>
            </div>
          ) : (
            !isTriggered && (
              <button onClick={() => setIsTriggered(true)} style={{ pointerEvents: 'auto', cursor: 'pointer', color: '#ffffff', fontFamily: 'sans-serif', fontSize: '0.8rem', fontWeight: 600, letterSpacing: '0.25em', textTransform: 'uppercase', background: 'rgba(56, 189, 248, 0.12)', padding: '0.9rem 2.0rem', borderRadius: '999px', border: '1px solid rgba(56, 189, 248, 0.5)', boxShadow: '0 0 20px rgba(56, 189, 248, 0.25)', backdropFilter: 'blur(10px)', transition: 'all 0.3s cubic-bezier(0.25, 1, 0.5, 1)' }} onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(56, 189, 248, 0.25)'; e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.9)'; e.currentTarget.style.boxShadow = '0 0 25px rgba(56, 189, 248, 0.45)'; e.currentTarget.style.transform = 'scale(1.05)'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(56, 189, 248, 0.12)'; e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.5)'; e.currentTarget.style.boxShadow = '0 0 20px rgba(56, 189, 248, 0.25)'; e.currentTarget.style.transform = 'scale(1)'; }}>
                Assemble & Enter
              </button>
            )
          )}
        </div>
      </div>
    </>
  );
}
