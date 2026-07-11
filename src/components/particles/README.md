# 3D Particle Shape Morpher Library

A premium, high-performance, and reusable React Three Fiber particle simulation library. It allows you to morph between arbitrary shapes (canvas-sampled text, geometric card outlines, box/sphere coordinates, and custom SVG paths) with organic physics, mouse hover repulsion, and idle waving.

Designed for maximum customizability and ease of use, so developers (and AI assistants) can add, edit, and animate particle shapes without touch-modifying complex simulation loops.

---

## Folder Structure

```bash
src/components/particles/
├── README.md            # You are here! Complete usage manual
├── types.ts             # TS interfaces for configurations and segments
├── generators.ts        # Pure functions to sample text, frames, SVGs, and math shapes
└── ShapeMorpher.tsx     # Reusable Three.js points renderer with physics simulation
```

---

## Core Concept: Coordinated Shape Points

To morph between shapes smoothly:
1. Every shape must have the **exact same number of points**.
2. Coordinates must be **sorted** (e.g. horizontally by X coordinate) so particles transition along direct paths without crossing over.

The `generateAndAlignShapes` helper handles this automatically:
- You specify a `primaryShapeKey`.
- It samples the primary shape to determine the base particle count.
- It generates and aligns all other shapes to match that count (padding with duplicates or trimming as necessary).
- It sorts all shapes horizontally for clean transition pathing.

---

## API Documentation

### `<ShapeMorpher />` Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `shapes` | `Record<string, Point3D[]>` | *Required* | Named coordinates for all shapes (pre-aligned). |
| `primaryShapeKey` | `string` | First key | The shape to calculate curve angles/amplitudes from. |
| `activeSegment` | `TimelineSegment` | `undefined` | Segment configuration for scroll or timeline morphing. |
| `activeShape` | `string` | `undefined` | Dynamic state morph target. Triggers automatic GSAP animation when updated. |
| `targetPositions` | `Float32Array` | `undefined` | Raw target coordinate buffer. Overrides activeSegment and activeShape. |
| `loading` | `boolean` | `false` | Delays entry animation until `false`. |
| `entryDuration` | `number` | `3.5` | Duration in seconds of the entry dispersion transition. |
| `morphDuration` | `number` | `1.5` | Duration in seconds of state-based transitions. |
| `particleSize` | `number` | `0.06` | Size of each particle in 3D units. |
| `particleColor` | `string` | `"#0a0a0c"` | Color of the particles. |
| `particleOpacity` | `number` | `0.95` | Material opacity. |
| `idleSpeed` | `number` | `1.5` | Speed of the idle noise waves. |
| `idleAmplitude` | `number` | `0.04` | Height/amplitude of the idle noise waves. |
| `mouseRadius` | `number` | `0.6` | Radius around the cursor to apply repulsion force. |
| `mouseForce` | `number` | `0.3` | Strength of the mouse repulsion force. |
| `springBase` | `number` | `0.01` | Baseline spring speed. |
| `springGrowth` | `number` | `0.05` | Entry spring growth rate. |
| `damping` | `number` | `0.82` | Velocity friction coefficient (0.0 to 1.0). |
| `textureMap` | `THREE.Texture` | Smooth Circle | Custom texture map for the particles. |

### Shape Configurations (`ParticleShapeConfig`)

```typescript
type ParticleShapeConfig =
  | { type: "text"; text: string; fontSize?: string; font?: string; spacing: number; scale: number; canvasWidth?: number; canvasHeight?: number }
  | { type: "frames"; cardWidth: number; cardHeight: number; spacingX: number; numCards: number; centerY: number }
  | { type: "random-line"; rangeX: [number, number]; rangeY: [number, number]; rangeZ: [number, number] }
  | { type: "random-box"; sizeX: number; sizeY: number; sizeZ: number; centerX?: number; centerY?: number; centerZ?: number }
  | { type: "sphere"; radius: number; centerX?: number; centerY?: number; centerZ?: number }
  | { type: "svg"; svgPath: string; scale?: number; offsetX?: number; offsetY?: number }
  | { type: "custom"; generator: (count: number) => Point3D[] };
```

---

## Complete Integration Examples

### Example 1: Scrolling/Timeline Sequence (Landing Page Style)

Here is how you configure a timeline transition moving between `arvex` -> `dispersed` -> `line` -> `frames`:

```tsx
import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import ShapeMorpher from "@/components/particles/ShapeMorpher";
import { generateAndAlignShapes } from "@/components/particles/generators";
import { SITE_CONFIG } from "@/config/site";

export default function MyScene({ loading, scrollProgress, worksProgress }) {
  const groupRef = useRef<THREE.Group>(null);

  // 1. Generate and align the shapes
  const alignedShapes = useMemo(() => {
    return generateAndAlignShapes({
      arvex: {
        type: "text",
        text: "ARVEX",
        fontSize: "120px",
        spacing: 1.5,
        scale: 0.015
      },
      dispersed: {
        type: "random-box",
        sizeX: 4.0,
        sizeY: 0.4,
        sizeZ: 0.3,
        centerX: 8.0, // offscreen right
        centerY: -0.9,
      },
      line: {
        type: "random-line",
        rangeX: [-4.0, 4.0],
        rangeY: [-1.1, -0.7],
        rangeZ: [-0.15, 0.15]
      },
      frames: {
        type: "frames",
        cardWidth: 3.6,
        cardHeight: 2.0,
        spacingX: 4.5,
        numCards: 3,
        centerY: -0.9,
      }
    }, "arvex");
  }, []);

  // 2. Determine segment scroll ranges
  const activeSegment = useMemo(() => {
    if (scrollProgress < 0.99) {
      return {
        from: "arvex",
        to: "dispersed",
        progress: scrollProgress,
        applyCurves: true // Applies elegant landing curve sweeps
      };
    } else if (worksProgress < 0.4) {
      return {
        from: "dispersed",
        to: "line",
        progress: worksProgress / 0.4
      };
    } else {
      return {
        from: "line",
        to: "frames",
        progress: (worksProgress - 0.4) / 0.6
      };
    }
  }, [scrollProgress, worksProgress]);

  return (
    <Canvas>
      <ambientLight intensity={1.0} />
      <ShapeMorpher
        ref={groupRef}
        shapes={alignedShapes}
        primaryShapeKey="arvex"
        activeSegment={activeSegment}
        loading={loading}
      />
    </Canvas>
  );
}
```

---

### Example 2: Interactive State-Based Morphing (With SVGs and Spheres)

To morph to a shape dynamically on state change, simply update the `activeShape` prop. The library handles the smooth cross-morph animations internally.

```tsx
import { useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import ShapeMorpher from "@/components/particles/ShapeMorpher";
import { generateAndAlignShapes } from "@/components/particles/generators";

const SVG_LOGO_PATH = "M 10 80 Q 95 10 180 80 T 350 80"; // A sample wave curve path

export default function InteractiveDemo() {
  const [currentShape, setCurrentShape] = useState<"logo" | "sphere" | "svg">("logo");

  // 1. Generate aligned shapes
  const alignedShapes = useMemo(() => {
    return generateAndAlignShapes({
      logo: {
        type: "text",
        text: "ARVEX",
        spacing: 2.0,
        scale: 0.02
      },
      sphere: {
        type: "sphere",
        radius: 1.5,
        centerY: 0
      },
      svg: {
        type: "svg",
        svgPath: SVG_LOGO_PATH,
        scale: 0.01,
        offsetX: -150, // offset coordinates to center the SVG
        offsetY: 45
      }
    }, "logo");
  }, []);

  return (
    <div>
      {/* UI Controls */}
      <div style={{ position: "absolute", zIndex: 10, display: "flex", gap: "1rem", padding: "1rem" }}>
        <button onClick={() => setCurrentShape("logo")}>Text Logo</button>
        <button onClick={() => setCurrentShape("sphere")}>3D Sphere</button>
        <button onClick={() => setCurrentShape("svg")}>SVG Path</button>
      </div>

      <Canvas style={{ width: "100vw", height: "100vh" }}>
        <ambientLight intensity={1.0} />
        <ShapeMorpher
          shapes={alignedShapes}
          primaryShapeKey="logo"
          activeShape={currentShape}
          particleColor="#3b82f6" // Vibrant electric blue
          particleSize={0.08}
        />
      </Canvas>
    </div>
  );
}
```

---

## Tips for AI Developers Adding New Shapes

1. **Keep coordinate spaces comparable**:
   - The camera zoom and positioning determines what is visible in Three.js.
   - Text shapes sampled at `scale=0.015` yield points in standard web coordinates scaled down to roughly range between `[-4.5, 4.5]`.
   - When adding an SVG path, ensure its bounding box is centered around `(0, 0)` using `offsetX` and `offsetY`, and scaled down (e.g. `scale=0.01` or `scale=0.02`) to match this viewport width of `~9.0` units.
2. **Padding and Sorting**:
   - Always run your shape configuration through `generateAndAlignShapes` along with your primary shape. Do not feed unaligned raw points directly.
3. **Optimizing Particle Count**:
   - If performance drops on mobile devices, increase the `spacing` parameter in your `text` shape configurations. A `spacing` of `2.0` generates roughly half the particles of `1.0` while maintaining crisp text legibility.
