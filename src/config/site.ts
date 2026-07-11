export interface WorkItem {
  id: string;
  number: string;
  category: string;
  title: string;
  description: string;
  canvasText: string;
}

export const BRAND_NAME = "ARVEX";

// Three.js Scene Parameters
const CAMERA_Z = 7.2;
const CAMERA_FOV = 45;
const CARD_WIDTH_3D = 3.6;
const CARD_HEIGHT_3D = 2.0;
const CARD_SPACING_3D = 4.5;
const CARD_CENTER_Y_3D = -0.9; // Shifted slightly down from 0 to sit lower on the viewport and clear the WEBSITE text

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
      "technology",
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
      "innovation",
      "concept",
      "creation",
    ],
    finalWord: "WEBSITE",
    pinDurationPercent: 150, // scroll distance = 1.5 * vh
    spinDurationRatio: 0.65, // ratio of total timeline spent spinning words
  },

  works: {
    scrollDurationPercent: 450, // scroll distance = 4.5 * vh
    items: [
      {
        id: "aether",
        number: "01",
        category: "Creative Studio",
        title: "AETHER AGENCY",
        description: "A high-end, immersive WebGL portfolio built for modern creative studios, featuring fluid mouse trails, canvas-based image transitions, and interactive typography.",
        canvasText: "AETHER AGENCY SITE",
      },
      {
        id: "neural",
        number: "02",
        category: "AI Platform",
        title: "NEURAL CORE",
        description: "An AI search platform dashboard utilizing 3D physics-based particle nodes to visualize data clusters and real-time semantic relationships in the browser.",
        canvasText: "NEURAL CORE SITE",
      },
      {
        id: "vortex",
        number: "03",
        category: "3D E-Commerce",
        title: "VORTEX 3D",
        description: "A customizable 3D e-commerce shop powered by Three.js and custom shaders, enabling users to interactively configure product textures, materials, and shapes in real-time.",
        canvasText: "VORTEX 3D SITE",
      },
    ] as WorkItem[],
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
    scrollDurationPercent: 400, // scroll distance = 4.0 * vh
    blocks: [
      { id: "lights", label: "LIGHTS", icon: "💡", slotIndex: 2 },
      { id: "sort", label: "SORT", icon: "⇅", slotIndex: 0 },
      { id: "encrypt", label: "ENCRYPT", icon: "🔒", slotIndex: 1 },
      { id: "reverse", label: "REVERSE", icon: "⇄", slotIndex: -1 },
      { id: "parse", label: "PARSE", icon: "{ }", slotIndex: -1 },
    ],
  },
};
