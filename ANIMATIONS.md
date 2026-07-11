# Arvex Website Animation Structure

This document outlines the architecture, scroll-synchronization logic, and mathematical physics used in the premium 3D particle animation system for the Arvex website.

---

## 1. Core Architecture Overview
The animation system is built using **React Three Fiber (R3F)** and **GSAP (ScrollTrigger)**. It morphs a single buffer of points (particles) through four distinct structural layouts:

```mermaid
graph TD
    A[ARVEX Logo Text] -- Scroll Pin (sProgress) --> B[Dispersed Cloud]
    B -- Scroll Slide (worksProgress < 0.4) --> C[Horizontal Line]
    C -- Scroll Slide (worksProgress >= 0.4) --> D[Card Frame Outlines]
```

All particles are drawn from a single `<points>` object in [Canvas3D.tsx](file:///Users/ibrahimhome/Documents/Programming/arvex-website/src/components/Canvas3D.tsx) to ensure high-performance GPU batching.

---

## 2. Structural States (Target Coordinate Arrays)
Each particle index `i` maps to a corresponding 3D target coordinate in each layout state:
1. **`targetPositionsArvex`**: Sampled from a 2D canvas context using the font `Inter Custom` to represent the logo letters.
2. **`targetPositionsDispersed`**: A horizontal cloud generated on the right side off-screen (`x: 6.0` to `10.0`).
3. **`targetPositionsLine`**: A tight horizontal line spanning across the viewport (`x: -4.0` to `4.0`) positioned at `cardCenterY3D`.
4. **`targetPositionsExpertise`**: The outlines of the horizontal portfolio cards, with particles distributed equally along the perimeter of the rectangles.

---

## 3. Orderly Morphing: Horizontal X-Sorting
To prevent particles from crossing paths randomly (which creates a chaotic "explosion" or visual noise), all coordinate arrays are **sorted horizontally** during initialization:
```typescript
ptsArvex.sort((a, b) => a.x - b.x);
ptsExpertise.sort((a, b) => a.x - b.x);
ptsDispersed.sort((a, b) => a.x - b.x);
ptsLine.sort((a, b) => a.x - b.x);
```
**Why this matters**: Since array indexes are consistently aligned from left-to-right across all states, particle `i` stays in its respective horizontal segment throughout the transition. E.g., particles forming the left side of the "A" will morph smoothly to outline the leftmost card (Card 0).

---

## 4. Scroll Synchronization & Staggered Sweep
The transitions are driven by scroll-linked variables calculated in the `useFrame` loop:
- **`sProgress`**: Smoothly lerped scroll progress matching the Hero component's pin range.
- **`worksProgress`**: Horizontal scroll progress past the Hero pin range.

To achieve a premium, organic "wave dissolve" effect, each particle calculates a staggered progress factor based on its relative horizontal order:
```typescript
const progressShift = (i / particleCount) * 0.35; // 35% delay range
const sp = Math.min(1.0, Math.max(0.0, (sProgress - progressShift) / (1.0 - 0.35)));
```
This causes the transition wave to sweep beautifully from left to right across the viewport as the user scrolls.

---

## 5. Curved Trajectory Paths (Sine Deflection)
When particles dissolve out of the **ARVEX** logo (Range 1), they follow elegant curved paths similar to flowing wind lines:
- **Mathematical Curves**: A custom deflection angle and amplitude is assigned to each particle at initialization.
  - Left-side particles sweep outward to the left and up/down.
  - Right-side particles sweep outward to the right and up/down.
  - Middle particles sweep vertically.
- **3D Depth Offset**: Half of the particles curve closer to the camera (`+z`) and half curve away (`-z`) to add spatial depth.
- **Sine Wave Equation**: The deflection is scaled by `sin(Math.PI * progress)`, ensuring it peaks in the middle of the transition and lands perfectly at `0` offset on the destination line.

```typescript
const curveFactor = Math.sin(Math.PI * sp);
const offsetX = curveAmplitudes[i] * Math.cos(curveAngles[i]) * curveFactor;
const offsetY = curveAmplitudes[i] * Math.sin(curveAngles[i]) * curveFactor;
const offsetZ = curveAmplitudes[i] * 0.45 * curveFactor;

tx = lerp(txArvex, txDispersed, sp) + offsetX;
ty = lerp(tyArvex, tyDispersed, sp) + offsetY;
tz = lerp(tzArvex, tzDispersed, sp) + (i % 2 === 0 ? offsetZ : -offsetZ);
```

---

## 6. Physics Simulation & Anti-Explosion Controls
Particle movement is simulated frame-by-frame using a spring force model:
1. **Spring Force**: Acceleration is calculated as `ax = (tx - x) * springConst`.
2. **Velocity Clamping**: To prevent dots from exploding outward at high velocities when scrolling rapidly, speed is capped:
   ```typescript
   const maxVel = 0.15; // Max units a particle can travel per frame
   if (velSq > maxVel * maxVel) {
     const vel = Math.sqrt(velSq);
     velocitiesX[i] = (velocitiesX[i] / vel) * maxVel;
     // ... same for Y and Z
   }
   ```
3. **Physics Sleeping**: Once a particle settles near its target and mouse interaction is outside its radius, physics calculations are bypassed for performance, keeping only a soft idle noise running.

---

## 7. HTML/3D Coordinate Synchronization
To make the DOM-based portfolio card containers in [Sections.tsx](file:///Users/ibrahimhome/Documents/Programming/arvex-website/src/components/Sections.tsx) overlay perfectly with the 3D particle card frames:
- Vertical position is synchronized using `cardCenterY3D` (Three.js units) and `cardCenterYVh` (CSS `vh` units):
  $$\text{cardCenterYVh} = \text{cardCenterY3D} \times \text{vhMultiplier}$$
- The DOM card outlines use absolute positioning centered at:
  ```css
  top: calc(50% - cardCenterYVh);
  left: 50%;
  transform: translate(-50%, -50%);
  ```
- This mathematical link allows the designers to change the layout (e.g. `CARD_CENTER_Y_3D = -0.9` to shift everything up) in [site.ts](file:///Users/ibrahimhome/Documents/Programming/arvex-website/src/config/site.ts), and the HTML cards and 3D particles will shift together automatically.

---

## 8. Mobile Apps Transition & 3D Phone Projection
As the user scrolls past the works section into the **Apps** section, the layout shifts to a dark mode aesthetic:
- **Liquid simulation**: The mouse trail transforms into a vibrant rainbow-fluid flow.
- **3D Phone Entrance**: 
  - A procedural 3D mobile phone (`Phone3D` in `Canvas3D.tsx`) enters from off-screen left (`x: -8.0`) and completes a complex Y/X/Z axis rotation sweep during the first 40% of the Apps section scroll.
  - The model uses `Drei` `Html` component projection to render fully interactive, web-based mobile app mockups nested inside the 3D mobile frame.
- **APPS Watermark**: The watermark scales up and slides right to make room for the mobile viewport.

---

## 9. Interactive Algorithms Physics Loop
The **Algorithms** section implements a real-time physics sandbox and scroll-tied sequences:
- **Particle Clearing**: The section dispatches a `"particles-hidden"` event. The particle system captures this and sets `material.opacity = 0` to clear the viewport of background dots.
- **2D Physics Simulation**: Runs inside a real-time `requestAnimationFrame` loop. 5 blocks fall from above the viewport on mount and bounce off the floor (`window.innerHeight - 100`) and side walls.
- **Mouse Grab & Fling**: Users can pick up blocks with a click-drag. The system calculates instantaneous mouse velocity, and fllinging a block imparts realistic momentum and rotation on release.
- **Snapping Slots**: 3 placeholders snap blocks dropped within 60px of their centers. Dropping a block onto an occupied slot pops the old block out with upward velocity.
- **Run Sequences**: Triggering the green play button sequentially pulses the three slotted blocks.
  - **SORT block**: alphabetizes the "ALGORITHMS" header.
  - **ENCRYPT block**: rotates the letters with a ROT13 cipher.
  - **REVERSE block**: reverses the letters of the heading.
  - **LIGHTS block**: runs last, scrambling the heading into "ARVEX" while sliding out the white background to reveal a pitch-black void.

---

## 10. Marvel Logo Masking & Services List
Immediately following the lights-off sequence:
- **Marvel Text Effect**:
  - The heading `ARVEX` uses `-webkit-background-clip: text` and `color: transparent` to mask its background.
  - A GSAP scroll timeline rapidly swaps 12 colorful abstract gradients and tech patterns on the text's background, simulating a fast-running flipbook film strip.
  - At 58% scroll progress, the text swaps to solid white with an outer glow.
- **Services Section**:
  - The ARVEX text zooms out and slides up to transition into a vertical services list separated by thin lines.
  - Hovering over a service expands its border lines, highlights the text in white, and scales up a floating code shell displaying interactive config options.
  - **Watermark Reveal**: A faint background `ARVEX` logo fades up to `0.85` opacity with a glowing text-shadow as the user scrolls out of the services.
