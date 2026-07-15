# How the Algorithms Section Works

The **Algorithms** section is a high-fidelity interactive component that serves as a bridge between the **Apps** section and the **Services** section. It transitions the landing site's aesthetics from light mode back to dark mode using custom-made scroll mechanics, physics, and text-scrambling.

---

## 1. Visual Progression and Transitions

The section goes through five key scroll phases managed by GreenSock (GSAP) and `ScrollTrigger`:

1. **PHASE 1: Black → White Transition (Scroll 0% → 15%)**
   * As the user enters the section, the white window overlay (`#white-bg-window`) slides back into place (`x: 0`).
   * The 3D particles from the background Canvas are faded out by dispatching the `particles-hidden` event.
   * The dark theme is removed, rendering the website in light theme mode.

2. **PHASE 2: Automatic Entrance Presentation (Played on Section Pin/Active)**
   * When the section pins at the top of the viewport (`ScrollTrigger` active state), a separate, unscrubbed GSAP timeline plays automatically at normal speed:
     * A text scramble animation automatically reveals `"ALGORITHMS"` on the shared watermark heading (`headingRef`) over a prolonged duration of `1.6s` in bold, solid **dark black** color (`opacity: 1`, `color: "#000000"`).
     * At `0.1s` into the timeline, the **Description Copy Block** fades in (`opacity: 1`, `y: 0`) and the active CPU blocks are dropped from the sky simultaneously.
   * Users do not need to scroll through the middle of the section to trigger the presentation; it triggers automatically as soon as they arrive.

3. **PHASE 3: Physics Sandbox & Interaction**
   * Once dropped, the CPU blocks bounce and slide on the floor, allowing the user to interact, drag, and fling them around with the mouse.

4. **PHASE 4: Snapping Override (Scroll 70%)**
   * When scrolling past 70% of the section, an automatic layout arrangement pulls the active blocks into three slot outlines at the bottom of the screen.
   * Rather than instantly jumping, the CPU chips glide and rotate smoothly into place using exponential interpolation (lerp).

5. **PHASE 5: Sequence Trigger (Scroll 85% → 100%)**
   * Passing 85% scroll distance triggers a sequential playback sequence (simulating a play button click).
   * The slot functions execute from left to right:
     * **Slot 1 (SORT):** Inverts or sorts the letters of the heading.
     * **Slot 2 (ENCRYPT):** Rot13-encrypts the heading.
     * **Slot 3 (Lights Off):** Triggers a flickering sequence that shuts down the lights, slides away the white background window, and restores `dark-theme` globally.
     * **Lights Out Behavior:** When the lights are fully off:
       * The CPU blocks, slots container, description text, circuit wire, and play button are hidden (`opacity: 0`, `pointerEvents: "none"`).
       * The heading watermark `"ALGORITHMS"` scrambles to `"ARVEX"` and lights up brightly (`opacity: 0.95` with a strong neon-white CSS text-glow).
       * A glowing **Scroll Down Indicator** (`[ scroll to continue ]` with a bouncing arrow) fades in at the bottom of the screen to guide the user to continue scrolling.

---

## 2. Shared Watermark System ("Scroll Pin" Illusion)

To prevent duplicate `"ARVEX"` watermarks and ensure a seamless scroll transition:
* A single, shared watermark element (`bgAlgoArvexRef`) is declared with `position: "fixed"` outside of the scroll containers in [page.tsx](file:///Users/ibrahimhome/Documents/Programming/arvex-website/src/app/page.tsx).
* This reference is passed as the `headingRef` prop to both the [Algorithms.tsx](file:///Users/ibrahimhome/Documents/Programming/arvex-website/src/components/Algorithms.tsx) and [Services.tsx](file:///Users/ibrahimhome/Documents/Programming/arvex-website/src/components/Services.tsx) components.
* During the **Algorithms** section, this single element scrambles to `"ARVEX"` and lights up glowing white under dark mode.
* When the user scrolls down into the **Services** section, the shared element stays fixed in place, and the Services timeline immediately applies the flipbook gradient animation to it.
* **Scroll Boundary State Handshakes:** To prevent style bleeding or layout conflicts when scrolling back and forth:
  * **`onEnter` / `onEnterBack`:** When scrolling into the Services section from either direction, it forces the text to `"ARVEX"`, sets `opacity: 1`, clears the glowing `textShadow` from the lights-off sequence, and dynamically raises the element's `zIndex` to `3`. This allows the text to display on top of the black background of the Services section.
  * **`onLeaveBack`:** When scrolling backward out of Services back into Algorithms, it kills any active Services tweens, clears all background-clipping/color/opacity/scale/y styles, resets the text content back to `"ALGORITHMS"`, and restores the `zIndex` to `1` (ensuring the draggable CPU blocks stay in front of the text watermark inside Algorithms).
  * This guarantees that when the user scrolls back up into Algorithms or Apps, the watermark reverts cleanly to the control of those sections, preventing the text from remaining stuck in a transparent gradient-clipping state.

---

## 3. High-Fidelity CPU Microchip Blocks & Wired Circuits

To make the block entities look like physical hardware units:
* **Gold Contact Pin Borders:** Each block renders 16 gold contact pins (`#d4af37`) protruding from its four outer edges, mimicking PGA/LGA microchip sockets.
* **Integrated Heat Spreader (IHS):** The center of the chip features a dark metallic lid (`#1e1e2f` to `#0c0c12`) with a subtle 3D inner inset shadow.
* **Laser-Engraved Text:** Miniature monospace text printing `"ARVEX CORE"` is printed on the lid to simulate chip markings.
* **Lucide SVG Icons:** Text emojis are replaced by high-end SVG vector icons imported from `lucide-react`:
  * **SORT:** `ArrowUpDown` (Ice Blue)
  * **ENCRYPT:** `Lock` (Ice Blue)
  * **REVERSE:** `RefreshCw` (Ice Blue)
  * **PARSE:** `Code` (Ice Blue)
  * **Lights Off:** `Lightbulb` (Gold Glow)
* **Numeric Placeholders:** The 3 snap slots are labeled with clear background placeholders (`1`, `2`, `3`) printed inside the outlines at `opacity: 0.15` to guide block ordering.
* **Connected Circuit Wire & Electricity Pulse:** A custom SVG circuit wire path is drawn relative to slot boundaries, starting off-screen on the left (`x = -200`), plugging into the left edge of Slot 1, connecting the right of Slot 1 to the left of Slot 2, the right of Slot 2 to the left of Slot 3, and exiting off-screen to the right.
  * **Electricity Label:** A small high-tech label reading `electricity comes from here →` is drawn right above the left incoming wire, turning glowing blue when sequence is running.
  * When play/run is executing, a secondary glowing blue stroke path activates using CSS keyframes (`strokeDasharray: "80, 400"`, `strokeDashoffset: 480` to `-480`), shooting an electric pulse along the circuit.

---

## 4. Interactive 2D Elastic Physics & Smooth Snapping

To make the block interactions feel organic and reactive, the component implements a lightweight, high-performance 2D physics solver running in a `requestAnimationFrame` loop:

* **Circle-Circle Collisions:** The 100x100px square blocks are treated as circles of radius 50px for robust rotation and collision resolution.
* **Elastic Response:** When two blocks overlap, the physics loop calculates the collision normal and relative velocity to resolve the impact. They bounce off each other using a restitution coefficient of `0.5`, transferring momentum realistically.
* **Boundary Collision:** Blocks bounce off the left, right, and top of the container, as well as the floor, using friction coefficients to simulate sliding.
* **Kinetic Mouse Drag & Rotation Lock:** If a block is dragged by the user, it is treated as a static mass.
  * When grabbed (`handleMouseDown`) and dragged (`handleMouseMove`), its rotation `state.rot` and angular speed `state.vrot` are set to `0` to keep the chip flat under the mouse.
  * Releasing the block snaps it smoothly to a slot without any sudden rotation jumps or spins.
  * If released in mid-air, it starts falling straight and naturally spins only after colliding with other blocks or boundaries.
* **Angular Torque:** Off-center collisions apply dynamic torque to the blocks' angular velocity (`vrot`), causing them to spin when they impact one another.
* **Pass Stability:** The engine runs 3 collision resolution passes per frame to prevent blocks from sticking together or sinking through boundaries.
* **Smooth Lerp Snapping:** When a block is snapped (either by manual user release or auto-arranged on scroll), instead of instantly snapping to the target slot coordinates, it smoothly interpolates (`lerps` by `12%` remaining distance per frame) in both translation and rotation until it rests perfectly aligned.

---

## 5. Custom Cursor Ring Expansion & Play Button Gray-Out

* The browser's native cursor is hidden inline on the algorithms blocks and play button (`cursor: "none"`).
* The custom cursor detects when it is hovering over an algorithms block and smoothly expands from an `8px` solid dot to a `32px` hollow ring (`border: 1.5px solid currentColor`).
* **Play Button State Mapping:** When `RUN SEQUENCE` is executing, the play button changes to a **Pause** icon, disables click interactions, grays out (`backgroundColor: "#4b5563"`, `opacity: 0.6`), and removes shadows to indicate execution is in progress.

---

## 6. Backward Compatibility and Scroll Reversion

To ensure smooth backwards scrolling, the ScrollTrigger detects scroll direction and progress:

* If the user scrolls back up past the play trigger (`progress < 0.75`) or exits the section completely (`onLeaveBack`):
  1. The running timelines (run timeline and entrance timeline) are killed.
  2. Inline styles on the heading, description, white background, and block elements are cleared.
  3. The blocks are reset back to their starting position above the viewport to drop and fall again.
  4. The background slides back to the white light mode state.
  5. The heading reverts from `"ARVEX"` to `"ALGORITHMS"`.
  6. The 3D Canvas particles are unhidden.
  7. The scroll down indicator opacity is reset to `0`, and all hidden elements (blocks, slots, buttons, circuit wire) are restored to `opacity: 1` and `pointerEvents: "auto"`.
  8. The play button resets back to active green `RUN SEQUENCE` state.
  9. **Opacity Clears Bug Fix:** Heading and description elements are explicitly set to `opacity: 0` instead of using GSAP `clearProps: "opacity"`. This prevents GSAP from stripping the initial inline `style={{ opacity: 0 }}` rendered by React, which was causing the text to revert to `1` (fully visible) and show up globally over other sections of the website.
