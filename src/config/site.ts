export interface WorkItem {
  id: string;
  number: string;
  category: string;
  title: string;
  description: string;
  canvasText: string;
}

export const BRAND_NAME = "ARV3X";

// Three.js Scene Parameters
const CAMERA_Z = 7.2;
const CAMERA_FOV = 45;
const CARD_WIDTH_3D = 3.6;
const CARD_HEIGHT_3D = 2.0;
const CARD_SPACING_3D = 4.5;
const CARD_CENTER_Y_3D = -0.4; // Shifted slightly down from 0 to sit lower on the viewport and clear the WEBSITE text

// Helper to calculate exact CSS dimensions in vh to align perfectly with Three.js 3D units.
// Visible Height = 2 * tan(FOV/2 in rad) * CAMERA_Z
const calculateVhMultiplier = (fov: number, cameraZ: number): number => {
  const fovRad = (fov / 2) * (Math.PI / 180);
  const visibleHeight3D = 2 * Math.tan(fovRad) * cameraZ;
  return 100 / visibleHeight3D;
};

const vhMultiplier = calculateVhMultiplier(CAMERA_FOV, CAMERA_Z);


export const SITE_CONFIG = {
  brandName: BRAND_NAME,
  
  hero: {
    baseWords: [
      "app",
      "tech",
      "identity",
      "brand",
      "interface",
      "experience",
      "future",
      "product",
      "design",
      "platform",
      "system",
      "vibe",
      "idea",
      "vision",
      "agency",
      "solution",
      "software",
      "impact",
      "concept",
      "creation",
    ],
    finalWord: "WEBSITE",
    pinDurationPercent: 150, // scroll distance = 1.5 * vh on desktop
    mobilePinDurationPercent: 100, // scroll distance = 1.0 * vh on mobile for snappy reel spin
    spinDurationRatio: 0.65, // ratio of total timeline spent spinning words
  },

  works: {
    scrollDurationPercent: 550, // Pinned scroll distance for vertical stacked cards on desktop (5.5 * vh)
    mobileScrollDurationPercent: 240, // Pinned scroll distance for vertical stacked cards on mobile (2.4 * vh)
    slideOutStart: 0.82,         // When the dark slider & transition to apps begins (ratio of timeline)
    slideOutDuration: 0.32,     // Duration of dark theme slider transition
    items: [
      {
        id: "aether",
        number: "01",
        category: "Creative Studio",
        title: "AETHER",
        description:
          "A high-end, immersive WebGL portfolio built for modern creative studios, featuring fluid mouse trails, canvas-based image transitions, and interactive typography.",
        canvasText: "AETHER AGENCY SITE",
      },
      {
        id: "neural",
        number: "02",
        category: "AI Platform",
        title: "NEURAL",
        description:
          "An AI search platform dashboard utilizing 3D physics-based particle nodes to visualize data clusters and real-time semantic relationships in the browser.",
        canvasText: "NEURAL CORE SITE",
      },
      {
        id: "vortex",
        number: "03",
        category: "3D E-Commerce",
        title: "VORTEX",
        description:
          "A customizable 3D e-commerce shop powered by Three.js and custom shaders, enabling users to interactively configure product textures, materials, and shapes in real-time.",
        canvasText: "VORTEX 3D SITE",
      },
    ] as WorkItem[],
  },

  apps: {
    scrollDurationPercent: 1800, // Total pinned scroll distance for 3D Phone & Apps on Desktop (18 * vh)
    mobileScrollDurationPercent: 220, // Total pinned scroll distance for 3D Phone & Apps on Mobile (2.2 * vh) for snappy, effortless app switching
    
    // Entrance timing for the "Next Gen Apps" text container as dark panel slides in
    textEntranceStart: 0.65,     // Trigger point in darkProgress [0.0 -> 1.0] when text starts fading in
    textEntranceDuration: 0.32,  // Duration of text fade & slide in

    // Timeline breakdown for each app on the phone on Desktop (scroll progress 0.0 -> 1.0)
    appRanges: [
      {
        id: "aether",
        name: "WAYVORA",
        desc: "AI travel companion & intelligent flight planner",
        start: 0.10,
        end: 0.28,
      },
      {
        id: "neural",
        name: "EXAMÍNATE",
        desc: "Gamified STEM mastery & interactive curricula",
        start: 0.28,
        end: 0.46,
      },
      {
        id: "vortex",
        name: "REBOOKD",
        desc: "Automated service reminders & repeat client retention",
        start: 0.46,
        end: 0.64,
      },
      {
        id: "explore",
        name: "INTERACTIVE MODE",
        desc: "Explore ARV3X OS freely before moving on",
        start: 0.64,
        end: 0.82,
      },
    ],

    // Mobile-optimized timeline breakdown for the 3 featured apps (scroll progress 0.0 -> 1.0)
    mobileAppRanges: [
      {
        id: "aether",
        name: "WAYVORA",
        desc: "AI travel companion & intelligent flight planner",
        start: 0.00,
        end: 0.26,
      },
      {
        id: "neural",
        name: "EXAMÍNATE",
        desc: "Gamified STEM mastery & interactive curricula",
        start: 0.26,
        end: 0.52,
      },
      {
        id: "vortex",
        name: "REBOOKD",
        desc: "Automated service reminders & repeat client retention",
        start: 0.52,
        end: 0.78,
      },
    ],

    // Phone Zoom Phase (zooms into the screen to transition into Matrix Algorithms)
    zoomStart: 0.82,             // Desktop scroll progress threshold when the phone starts zooming in
    zoomDuration: 0.18,          // Desktop duration of zoom in progress units (0.82 -> 1.0)
    mobileZoomStart: 0.78,       // Mobile scroll progress threshold when phone zoom begins
    mobileZoomDuration: 0.22,    // Mobile duration of zoom into Matrix Algorithms (0.78 -> 1.0)
  },

  three: {
    cameraZ: CAMERA_Z,
    cameraFov: CAMERA_FOV,
    cardWidth3D: CARD_WIDTH_3D,
    cardHeight3D: CARD_HEIGHT_3D,
    cardSpacing3D: CARD_SPACING_3D,
    cardCenterY3D: CARD_CENTER_Y_3D,
    
    // Dynamic vh sizing to synchronize HTML/CSS layouts with Three.js camera/positioning
    cardWidthVh: CARD_WIDTH_3D * vhMultiplier,
    cardHeightVh: CARD_HEIGHT_3D * vhMultiplier,
    cardCenterYVh: CARD_CENTER_Y_3D * vhMultiplier,

    // Particle logo defaults
    position: [0, 1.0, 0] as [number, number, number],
    scaleMultiplier: 1.6,
    densitySpacing: 1.5,
    particleSize: 0.06,
    particleColor: "#0a0a0c",

    // Organic idle wave animation parameters
    idleSpeed: 1.5,
    idleAmplitude: 0.04,

    // Mouse repulsion parameters
    mouseRadius: 0.6,
    mouseForce: 0.3,

    // Particle physics parameters
    springBase: 0.01,
    springGrowth: 0.05,
    damping: 0.82,
  },

  algorithms: {
    scrollDurationPercent: 1100, // Total pinned scroll distance for Algorithms on desktop (11 * vh)
    mobileScrollDurationPercent: 880, // Generous pinned scroll distance for Algorithms on mobile (8.8 * vh) to give all 4 stages clear visibility and reading time

    // Stage transition thresholds (progress 0.0 -> 1.0)
    stages: [
      {
        index: 0,
        id: "intro",
        title: "ALGORITHMS",
        scrollText: "SCROLL",
        start: 0.00,
        end: 0.22,
      },
      {
        index: 1,
        id: "scheduling",
        title: "EMPLOYEE SCHEDULING",
        start: 0.22,
        end: 0.48,
      },
      {
        index: 2,
        id: "flights",
        title: "FLIGHT & TRIP PLANNING",
        start: 0.48,
        end: 0.74,
      },
      {
        index: 3,
        id: "market",
        title: "MARKET ANALYZER",
        start: 0.74,
        end: 1.00,
      },
    ],

    fadeDuration: 0.04,          // How fast HUD elements and text titles crossfade between stages
    exitProgress: 0.88,          // When the Matrix binary canvas begins smoothly exiting into the Team section
  },

  team: {
    scrollDurationPercent: 600, // Total pinned scroll distance for Team carousel on desktop (6 * vh)
    mobileScrollDurationPercent: 300, // Snappy pinned scroll distance for Team carousel on mobile (3 * vh)
    enterPortion: 0.12,
    exitPortion: 0.12,
  },

  footer: {
    fluidDispersionThreshold: 0.25, // Scroll progress (0.0 to 1.0) into footer when particles disperse into fluid floor
  },
};
