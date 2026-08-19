"use client";

import { useEffect, useRef } from "react";

// WebGL2 GLSL Shaders
const baseVertexShader = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
uniform vec2 texelSize;

void main() {
    vUv = aPosition * 0.5 + 0.5;
    vL = vUv - vec2(texelSize.x, 0.0);
    vR = vUv + vec2(texelSize.x, 0.0);
    vT = vUv + vec2(0.0, texelSize.y);
    vB = vUv - vec2(0.0, texelSize.y);
    gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const splatShader = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uTarget;
uniform vec2 aspect;
uniform vec2 point0;
uniform vec2 point1;
uniform vec3 color0;
uniform vec3 color1;
uniform float radius;

void main() {
    vec2 p0 = point0;
    vec2 p1 = point1;
    vec2 pa = (vUv - p0);
    vec2 ba = (p1 - p0);
    pa.x *= aspect.x;
    ba.x *= aspect.x;
    
    float l2 = dot(ba, ba);
    float h = l2 > 1e-7 ? clamp(dot(pa, ba) / l2, 0.0, 1.0) : 0.0;
    vec2 d = pa - ba * h;
    float d2 = dot(d, d);
    
    float splat = exp(-d2 / radius);
    splat *= smoothstep(radius * 4.0, radius * 0.25, d2);
    
    vec3 c = mix(color0, color1, h);
    vec3 base = texture(uTarget, vUv).xyz;
    fragColor = vec4(base + splat * c, 1.0);
}
`;

const advectShader = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 texelSize;
uniform float dt;
uniform float dissipation;

void main() {
    vec2 coord = vUv - dt * texture(uVelocity, vUv).xy * texelSize;
    
    // 5-tap Gaussian diffusion advection: eliminates sharp shock fronts and creates silky smooth smoke
    vec4 c = texture(uSource, coord) * 0.40;
    c += texture(uSource, coord + vec2(texelSize.x, 0.0)) * 0.15;
    c += texture(uSource, coord - vec2(texelSize.x, 0.0)) * 0.15;
    c += texture(uSource, coord + vec2(0.0, texelSize.y)) * 0.15;
    c += texture(uSource, coord - vec2(0.0, texelSize.y)) * 0.15;
    
    // Boundary absorption: smoothly fade fluid that reaches simulation grid boundaries
    vec2 distToEdge = min(coord, 1.0 - coord);
    float edgeDamping = smoothstep(0.0, 0.04, min(distToEdge.x, distToEdge.y));
    fragColor = dissipation * edgeDamping * c;
}
`;

const divergenceShader = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;
uniform sampler2D uVelocity;

void main() {
    float L = texture(uVelocity, vL).x;
    float R = texture(uVelocity, vR).x;
    float T = texture(uVelocity, vT).y;
    float B = texture(uVelocity, vB).y;
    float div = 0.5 * (R - L + T - B);
    fragColor = vec4(div, 0.0, 0.0, 1.0);
}
`;

const pressureShader = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;
uniform sampler2D uPressure;
uniform sampler2D uDivergence;

void main() {
    float L = texture(uPressure, vL).x;
    float R = texture(uPressure, vR).x;
    float T = texture(uPressure, vT).y;
    float B = texture(uPressure, vB).y;
    float div = texture(uDivergence, vUv).x;
    float pressure = 0.25 * (L + R + B + T - div);
    fragColor = vec4(pressure, 0.0, 0.0, 1.0);
}
`;

const gradientSubtractShader = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;
uniform sampler2D uPressure;
uniform sampler2D uVelocity;

void main() {
    float L = texture(uPressure, vL).x;
    float R = texture(uPressure, vR).x;
    float T = texture(uPressure, vT).y;
    float B = texture(uPressure, vB).y;
    vec2 velocity = texture(uVelocity, vUv).xy;
    velocity -= 0.5 * vec2(R - L, T - B);
    fragColor = vec4(velocity, 0.0, 1.0);
}
`;

const renderShader = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uDensity;
uniform vec2 texelSize;
uniform float opacity;
uniform float uRainbow; // Represents darkProgress (0.0 in light theme, 1.0 in dark theme)
uniform float uTime;

void main() {
    vec3 color = texture(uDensity, vUv).rgb;
    float alpha = max(color.r, max(color.g, color.b));
    if (alpha < 0.0001) {
        fragColor = vec4(0.0);
        return;
    }
    
    // Normalize color hue to ensure 100% pure luminous color with zero dirty gray shadows
    vec3 normalizedColor = color / alpha;
    
    // Smooth, continuous power falloff without any threshold step or cutoffs
    float finalAlpha = pow(clamp(alpha * 1.6, 0.0, 1.0), 1.5) * opacity;
    
    // Smooth boundary vignette: feathers fluid to exact 0 near all screen edges
    vec2 edgeDist = min(vUv, 1.0 - vUv);
    float edgeFade = smoothstep(0.0, 0.05, edgeDist.x) * smoothstep(0.0, 0.05, edgeDist.y);
    finalAlpha *= edgeFade;
    
    // Full vibrant saturation
    vec3 lightModeColor = normalizedColor;
    vec3 finalColor = mix(lightModeColor, normalizedColor * 1.25, uRainbow);
    
    float dummy = texelSize.x * uTime * 0.00001;
    fragColor = vec4(finalColor, finalAlpha + dummy);
}
`;

function getCuratedColor(t: number, darkProgress: number): [number, number, number] {
  // Rich, vibrant, ultra-chromatic rainbow spectrum
  const colors = [
    [0.00, 0.88, 1.00], // Electric Cyan
    [0.20, 0.45, 1.00], // Vivid Azure Blue
    [0.58, 0.18, 1.00], // Neon Purple / Violet
    [1.00, 0.12, 0.72], // Hot Pink / Magenta
    [1.00, 0.28, 0.22], // Radiant Coral / Red
    [1.00, 0.78, 0.05], // Vivid Gold / Yellow
    [0.05, 0.95, 0.55], // Emerald Green
  ];

  const idx = t * colors.length;
  const i = Math.floor(idx) % colors.length;
  const nextI = (i + 1) % colors.length;
  const frac = idx - Math.floor(idx);

  // Smooth cubic interpolation between adjacent colors
  const smoothFrac = frac * frac * (3.0 - 2.0 * frac);
  const r = colors[i][0] * (1.0 - smoothFrac) + colors[nextI][0] * smoothFrac;
  const g = colors[i][1] * (1.0 - smoothFrac) + colors[nextI][1] * smoothFrac;
  const b = colors[i][2] * (1.0 - smoothFrac) + colors[nextI][2] * smoothFrac;

  // In light theme, keep colors highly saturated and punchy
  const multiplier = 0.90 + 0.25 * darkProgress;
  return [r * multiplier, g * multiplier, b * multiplier];
}

interface FluidSimulationProps {
  opacity?: number;
  dissipation?: number;
  velocityDissipation?: number;
  pressureIterations?: number;
  splatRadius?: number;
  inkColorRGB?: [number, number, number]; // RGB normalized [0-1]
}

export default function FluidSimulation({
  opacity = 0.85,
  dissipation = 0.94,
  velocityDissipation = 0.965,
  pressureIterations = 20,
  splatRadius = 0.0015,
  inkColorRGB = [0.07, 0.07, 0.09], // Very subtle dark slate/black
}: FluidSimulationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      depth: false,
      stencil: false,
      antialias: false,
      premultipliedAlpha: false,
    });

    if (!gl) {
      console.warn("WebGL2 not supported. Fluid simulation will not run.");
      return;
    }

    // Helper functions for WebGL setup
    const createShader = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error("Shader compile error:", gl.getShaderInfoLog(shader));
      }
      return shader;
    };

    const createProgram = (vsSource: string, fsSource: string) => {
      const vs = createShader(gl.VERTEX_SHADER, vsSource);
      const fs = createShader(gl.FRAGMENT_SHADER, fsSource);
      const program = gl.createProgram()!;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error("Program link error:", gl.getProgramInfoLog(program));
      }
      return { program, vs, fs };
    };

    // Compile programs
    const splatProgram = createProgram(baseVertexShader, splatShader);
    const advectProgram = createProgram(baseVertexShader, advectShader);
    const divergenceProgram = createProgram(baseVertexShader, divergenceShader);
    const pressureProgram = createProgram(baseVertexShader, pressureShader);
    const gradSubtractProgram = createProgram(baseVertexShader, gradientSubtractShader);
    const renderProgram = createProgram(baseVertexShader, renderShader);

    // Setup fullscreen quad geometry
    const vertices = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
    const quadVao = gl.createVertexArray()!;
    gl.bindVertexArray(quadVao);
    const quadVbo = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // Support check for floating point textures
    let internalFormat: number = gl.RGBA16F;
    let format: number = gl.RGBA;
    let type: number = gl.HALF_FLOAT;

    if (!gl.getExtension("EXT_color_buffer_float")) {
      internalFormat = gl.RGBA;
      format = gl.RGBA;
      type = gl.UNSIGNED_BYTE;
    }

    // Grid sizes
    let simWidth = 128;
    let simHeight = 128;

    interface FBO {
      texture: WebGLTexture;
      fbo: WebGLFramebuffer;
      width: number;
      height: number;
    }

    const createFBO = (w: number, h: number): FBO => {
      gl.activeTexture(gl.TEXTURE0);
      const texture = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);

      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      return { texture, fbo, width: w, height: h };
    };

    const createDoubleFBO = (w: number, h: number) => {
      let fbo1 = createFBO(w, h);
      let fbo2 = createFBO(w, h);
      return {
        get read() { return fbo1; },
        get write() { return fbo2; },
        swap() {
          const temp = fbo1;
          fbo1 = fbo2;
          fbo2 = temp;
        },
        destroy() {
          gl.deleteTexture(fbo1.texture);
          gl.deleteTexture(fbo2.texture);
          gl.deleteFramebuffer(fbo1.fbo);
          gl.deleteFramebuffer(fbo2.fbo);
        }
      };
    };

    let density: ReturnType<typeof createDoubleFBO> | null = null;
    let velocity: ReturnType<typeof createDoubleFBO> | null = null;
    let pressure: ReturnType<typeof createDoubleFBO> | null = null;
    let divergence: FBO | null = null;

    const resize = () => {
      const displayWidth = window.innerWidth;
      const displayHeight = window.innerHeight;

      if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
        canvas.width = displayWidth;
        canvas.height = displayHeight;
      }

      // Re-create FBOs with correct aspect ratio
      if (density) density.destroy();
      if (velocity) velocity.destroy();
      if (pressure) pressure.destroy();
      if (divergence) {
        gl.deleteTexture(divergence.texture);
        gl.deleteFramebuffer(divergence.fbo);
      }

      simWidth = 256;
      simHeight = Math.round(simWidth * (displayHeight / displayWidth));

      density = createDoubleFBO(simWidth, simHeight);
      velocity = createDoubleFBO(simWidth, simHeight);
      pressure = createDoubleFBO(simWidth, simHeight);
      divergence = createFBO(simWidth, simHeight);
    };

    window.addEventListener("resize", resize);
    resize();

    // Mouse Tracking State
    let lastX = 0.5;
    let lastY = 0.5;
    let firstMove = true;
    interface SplatItem {
      x0: number; y0: number; x1: number; y1: number;
      dx0: number; dy0: number; dx1: number; dy1: number;
      r0: number; g0: number; b0: number;
      r1: number; g1: number; b1: number;
    }
    const splatQueue: SplatItem[] = [];

    const isInPhoneSection = () => {
      const appsEl = typeof document !== "undefined" ? document.getElementById("apps") : null;
      if (appsEl) {
        const rect = appsEl.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.75 && rect.bottom > window.innerHeight * 0.25) {
          return true;
        }
      }
      return false;
    };

    const isInTeamSection = () => {
      const teamEl = typeof document !== "undefined" ? document.getElementById("team") : null;
      if (teamEl) {
        const rect = teamEl.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.75 && rect.bottom > window.innerHeight * 0.25) {
          return true;
        }
      }
      return false;
    };

    let lastWheelTime = 0;

    const handleMouseMove = (e: MouseEvent) => {
      const x = e.clientX / window.innerWidth;
      const y = 1.0 - e.clientY / window.innerHeight; // Invert for WebGL coordinates

      if (firstMove) {
        lastX = x;
        lastY = y;
        firstMove = false;
        return;
      }

      const p0x = lastX;
      const p0y = lastY;
      const p1x = x;
      const p1y = y;

      // Always synchronize live mouse coordinates
      lastX = x;
      lastY = y;

      // Completely disable fluid in the Phone section
      if (isInPhoneSection()) {
        return;
      }

      const dx = p1x - p0x;
      const dy = p1y - p0y;

      // Only queue splats if there is actual movement
      if (Math.abs(dx) > 0.00005 || Math.abs(dy) > 0.00005) {
        const timeVal = performance.now() * 0.00035;
        const hue0 = (timeVal + p0x * 0.35 + p0y * 0.35) % 1.0;
        const hue1 = (timeVal + p1x * 0.35 + p1y * 0.35) % 1.0;
        const rgb0 = isMatrixMode ? [0.06, 0.95, 0.45] : getCuratedColor(hue0, darkProgress);
        const rgb1 = isMatrixMode ? [0.06, 0.95, 0.45] : getCuratedColor(hue1, darkProgress);

        const densityIntensity = 0.55;

        splatQueue.push({
          x0: p0x, y0: p0y, x1: p1x, y1: p1y,
          dx0: dx * 36.0, dy0: dy * 36.0, dx1: dx * 36.0, dy1: dy * 36.0,
          r0: rgb0[0] * densityIntensity, g0: rgb0[1] * densityIntensity, b0: rgb0[2] * densityIntensity,
          r1: rgb1[0] * densityIntensity, g1: rgb1[1] * densityIntensity, b1: rgb1[2] * densityIntensity,
        });

        if (splatQueue.length > 50) {
          splatQueue.shift();
        }
      }
    };

    window.addEventListener("mousemove", handleMouseMove);

    // ─── SCROLL SPEED & DIRECTION FLUID EMANATION ────────────────────────────
    let lastScrollY = typeof window !== "undefined" ? window.scrollY : 0;
    let lastScrollTime = performance.now();

    const triggerScrollFluid = (deltaY: number, clientX?: number, clientY?: number) => {
      if (Math.abs(deltaY) < 1.0) return;

      const scrollYPos = typeof window !== "undefined" ? window.scrollY : 0;
      const maxScroll =
        typeof document !== "undefined"
          ? Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
          : 10000;

      // Do not trigger when at the top and trying to scroll up, or at the bottom and trying to scroll down
      if (scrollYPos <= 4 && deltaY < 0) return;
      if (scrollYPos >= maxScroll - 4 && deltaY > 0) return;

      // Disable scroll fluid effect in Phone Section or Team Section
      if (isInPhoneSection() || isInTeamSection()) {
        return;
      }

      activeTicks = 90; // Keep simulation active for smooth dissipation

      const speed = Math.min(Math.abs(deltaY) / 45.0, 2.5);
      const direction = Math.sign(deltaY); // +1 scrolling down, -1 scrolling up

      // Anchor exclusively at the real mouse cursor location
      const mousePosX = clientX !== undefined ? clientX / window.innerWidth : lastX;
      const mousePosY = clientY !== undefined ? 1.0 - clientY / window.innerHeight : lastY;

      // Dynamic chromatic rainbow color cycling with scroll depth
      const scrollHue = (performance.now() * 0.0005 + scrollYPos * 0.0012) % 1.0;

      // Smooth vertical surge velocity aligned with the scroll
      const verticalVelocity = direction * Math.min(Math.abs(deltaY) * 0.45, 45.0);

      // Emits fluid exclusively from the mouse cursor tip
      const count = Math.min(Math.max(2, Math.ceil(speed * 2.2)), 4);
      for (let k = 0; k < count; k++) {
        const lateralSpread = (Math.random() - 0.5) * 0.012;
        const ySpread = (Math.random() - 0.5) * 0.008;

        const hueK = (scrollHue + k * 0.08) % 1.0;
        const rgbK = isMatrixMode ? [0.06, 0.95, 0.45] : getCuratedColor(hueK, darkProgress);
        const densityK = (0.42 * speed) / count;
        const posX = Math.max(0.02, Math.min(0.98, mousePosX + lateralSpread));
        const posY = Math.max(0.02, Math.min(0.98, mousePosY + ySpread));
        const velX = (Math.random() - 0.5) * 12.0 * speed;
        const velY = verticalVelocity * (0.85 + Math.random() * 0.3);

        splatQueue.push({
          x0: posX, y0: posY, x1: posX, y1: posY,
          dx0: velX, dy0: velY, dx1: velX, dy1: velY,
          r0: rgbK[0] * densityK, g0: rgbK[1] * densityK, b0: rgbK[2] * densityK,
          r1: rgbK[0] * densityK, g1: rgbK[1] * densityK, b1: rgbK[2] * densityK,
        });
      }

      while (splatQueue.length > 50) {
        splatQueue.shift();
      }
    };

    const handleWheel = (e: WheelEvent) => {
      lastWheelTime = performance.now();
      triggerScrollFluid(e.deltaY, e.clientX, e.clientY);
    };

    const handleScroll = () => {
      // Prevent duplicate triggering when wheel events already handled this gesture
      if (performance.now() - lastWheelTime < 60) return;

      const currentScrollY = window.scrollY;
      const now = performance.now();
      const dt = Math.max(now - lastScrollTime, 8);
      const deltaY = currentScrollY - lastScrollY;

      // Calculate scroll velocity (px per frame)
      const velocity = (deltaY / dt) * 16.6;
      lastScrollY = currentScrollY;
      lastScrollTime = now;

      triggerScrollFluid(velocity, lastX * window.innerWidth, (1.0 - lastY) * window.innerHeight);
    };

    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });

    // ─── MOBILE TOUCH FLUID INTERACTION ──────────────────────────────────────
    const touchMap = new Map<number, { x: number; y: number }>();

    const handleTouchStart = (e: TouchEvent) => {
      activeTicks = 90;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        const x = t.clientX / window.innerWidth;
        const y = 1.0 - t.clientY / window.innerHeight;
        touchMap.set(t.identifier, { x, y });
        lastX = x;
        lastY = y;

        if (!isInPhoneSection()) {
          const timeVal = performance.now() * 0.00035;
          const hue = (timeVal + x * 0.35 + y * 0.35) % 1.0;
          const rgb = isMatrixMode ? [0.06, 0.95, 0.45] : getCuratedColor(hue, darkProgress);
          const densityIntensity = 0.45;

          splatQueue.push({
            x0: x, y0: y, x1: x, y1: y,
            dx0: (Math.random() - 0.5) * 8.0, dy0: (Math.random() - 0.5) * 8.0,
            dx1: (Math.random() - 0.5) * 8.0, dy1: (Math.random() - 0.5) * 8.0,
            r0: rgb[0] * densityIntensity, g0: rgb[1] * densityIntensity, b0: rgb[2] * densityIntensity,
            r1: rgb[0] * densityIntensity, g1: rgb[1] * densityIntensity, b1: rgb[2] * densityIntensity,
          });
        }
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      activeTicks = 90;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        const x = t.clientX / window.innerWidth;
        const y = 1.0 - t.clientY / window.innerHeight;
        const prev = touchMap.get(t.identifier);

        lastX = x;
        lastY = y;

        if (prev) {
          const dx = x - prev.x;
          const dy = y - prev.y;

          if (!isInPhoneSection() && (Math.abs(dx) > 0.00005 || Math.abs(dy) > 0.00005)) {
            const timeVal = performance.now() * 0.00035;
            const hue0 = (timeVal + prev.x * 0.35 + prev.y * 0.35) % 1.0;
            const hue1 = (timeVal + x * 0.35 + y * 0.35) % 1.0;
            const rgb0 = isMatrixMode ? [0.06, 0.95, 0.45] : getCuratedColor(hue0, darkProgress);
            const rgb1 = isMatrixMode ? [0.06, 0.95, 0.45] : getCuratedColor(hue1, darkProgress);
            const densityIntensity = 0.55;

            splatQueue.push({
              x0: prev.x, y0: prev.y, x1: x, y1: y,
              dx0: dx * 40.0, dy0: dy * 40.0, dx1: dx * 40.0, dy1: dy * 40.0,
              r0: rgb0[0] * densityIntensity, g0: rgb0[1] * densityIntensity, b0: rgb0[2] * densityIntensity,
              r1: rgb1[0] * densityIntensity, g1: rgb1[1] * densityIntensity, b1: rgb1[2] * densityIntensity,
            });

            if (splatQueue.length > 50) {
              splatQueue.shift();
            }
          }
        }
        touchMap.set(t.identifier, { x, y });
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        touchMap.delete(e.changedTouches[i].identifier);
      }
    };

    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    window.addEventListener("touchcancel", handleTouchEnd, { passive: true });

    // Listen to scroll transition progress to dark mode
    let darkProgress = 0;
    const handleDarkProgress = (e: Event) => {
      darkProgress = (e as CustomEvent).detail;
    };
    window.addEventListener("dark-progress", handleDarkProgress);

    let isMatrixMode = false;
    const handleMatrixMode = (e: Event) => {
      isMatrixMode = (e as CustomEvent).detail;
    };
    window.addEventListener("matrix-mode", handleMatrixMode);

    // Render loop
    let lastTime = performance.now();
    let animationFrameId = 0;
    let activeTicks = 120; // Start active for initial 120 frames

    const handleSplatActivity = () => {
      activeTicks = 90; // Keep fluid active for 90 frames after movement
    };
    window.addEventListener("mousemove", handleSplatActivity);

    const render = () => {
      if (!density || !velocity || !pressure || !divergence) return;

      const now = performance.now();
      let dt = (now - lastTime) / 1000;
      dt = Math.min(dt, 0.033); // Clamp dt to max 30fps equivalence to avoid instability
      lastTime = now;

      if (splatQueue.length > 0) {
        activeTicks = 90;
      }

      if (activeTicks <= 0) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }
      activeTicks--;

      // 1. Process queued interactive splats
      if (splatQueue.length > 0) {
        gl.viewport(0, 0, simWidth, simHeight);

        // Splat density & velocity for all items in the queue
        splatQueue.forEach((splat) => {
          // Velocity splat
          gl.useProgram(splatProgram.program);
          gl.bindFramebuffer(gl.FRAMEBUFFER, velocity!.write.fbo);
          gl.uniform1i(gl.getUniformLocation(splatProgram.program, "uTarget"), 0);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, velocity!.read.texture);
          gl.uniform2f(gl.getUniformLocation(splatProgram.program, "aspect"), canvas.width / canvas.height, 1.0);
          gl.uniform2f(gl.getUniformLocation(splatProgram.program, "point0"), splat.x0, splat.y0);
          gl.uniform2f(gl.getUniformLocation(splatProgram.program, "point1"), splat.x1, splat.y1);
          gl.uniform3f(gl.getUniformLocation(splatProgram.program, "color0"), splat.dx0, splat.dy0, 0.0);
          gl.uniform3f(gl.getUniformLocation(splatProgram.program, "color1"), splat.dx1, splat.dy1, 0.0);
          gl.uniform1f(gl.getUniformLocation(splatProgram.program, "radius"), splatRadius);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
          velocity!.swap();

          // Density splat
          gl.bindFramebuffer(gl.FRAMEBUFFER, density!.write.fbo);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, density!.read.texture);
          gl.uniform3f(gl.getUniformLocation(splatProgram.program, "color0"), splat.r0, splat.g0, splat.b0);
          gl.uniform3f(gl.getUniformLocation(splatProgram.program, "color1"), splat.r1, splat.g1, splat.b1);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
          density!.swap();
        });

        // Clear the queue
        splatQueue.length = 0;
      }

      // 2. Advect velocity field through itself
      gl.viewport(0, 0, simWidth, simHeight);
      gl.useProgram(advectProgram.program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, velocity.write.fbo);
      gl.uniform1i(gl.getUniformLocation(advectProgram.program, "uVelocity"), 0);
      gl.uniform1i(gl.getUniformLocation(advectProgram.program, "uSource"), 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read.texture);
      gl.uniform2f(gl.getUniformLocation(advectProgram.program, "texelSize"), 1.0 / simWidth, 1.0 / simHeight);
      gl.uniform1f(gl.getUniformLocation(advectProgram.program, "dt"), dt);
      gl.uniform1f(gl.getUniformLocation(advectProgram.program, "dissipation"), velocityDissipation);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      velocity.swap();

      // 3. Advect density field through the velocity field
      gl.bindFramebuffer(gl.FRAMEBUFFER, density.write.fbo);
      gl.uniform1i(gl.getUniformLocation(advectProgram.program, "uVelocity"), 0);
      gl.uniform1i(gl.getUniformLocation(advectProgram.program, "uSource"), 1);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read.texture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, density.read.texture);
      gl.uniform1f(gl.getUniformLocation(advectProgram.program, "dissipation"), dissipation);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      density.swap();

      // 4. Compute velocity divergence field
      gl.useProgram(divergenceProgram.program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, divergence.fbo);
      gl.uniform1i(gl.getUniformLocation(divergenceProgram.program, "uVelocity"), 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read.texture);
      gl.uniform2f(gl.getUniformLocation(divergenceProgram.program, "texelSize"), 1.0 / simWidth, 1.0 / simHeight);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // 5. Solve pressure field using Jacobi iterations
      gl.useProgram(pressureProgram.program);
      gl.uniform2f(gl.getUniformLocation(pressureProgram.program, "texelSize"), 1.0 / simWidth, 1.0 / simHeight);
      gl.uniform1i(gl.getUniformLocation(pressureProgram.program, "uDivergence"), 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, divergence.texture);

      // Clear pressure target to start fresh solve
      gl.bindFramebuffer(gl.FRAMEBUFFER, pressure.read.fbo);
      gl.clear(gl.COLOR_BUFFER_BIT);

      for (let i = 0; i < pressureIterations; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, pressure.write.fbo);
        gl.uniform1i(gl.getUniformLocation(pressureProgram.program, "uPressure"), 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, pressure.read.texture);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        pressure.swap();
      }

      // 6. Subtract pressure gradient from velocity to make it divergence-free
      gl.useProgram(gradSubtractProgram.program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, velocity.write.fbo);
      gl.uniform1i(gl.getUniformLocation(gradSubtractProgram.program, "uPressure"), 0);
      gl.uniform1i(gl.getUniformLocation(gradSubtractProgram.program, "uVelocity"), 1);
      gl.uniform2f(gl.getUniformLocation(gradSubtractProgram.program, "texelSize"), 1.0 / simWidth, 1.0 / simHeight);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pressure.read.texture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read.texture);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      velocity.swap();

      // 7. Render final colorized density to screen
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clearColor(0.0, 0.0, 0.0, 0.0); // Transparent canvas background
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(renderProgram.program);
      gl.uniform1i(gl.getUniformLocation(renderProgram.program, "uDensity"), 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, density.read.texture);
      gl.uniform2f(gl.getUniformLocation(renderProgram.program, "texelSize"), 1.0 / simWidth, 1.0 / simHeight);
      
      // Calculate opacity and update uniforms. Smoothly scale opacity to 0.35 in rainbow mode.
      const finalOpacity = opacity + (0.35 - opacity) * darkProgress;
      gl.uniform1f(gl.getUniformLocation(renderProgram.program, "opacity"), finalOpacity);
      gl.uniform1f(gl.getUniformLocation(renderProgram.program, "uRainbow"), darkProgress);
      gl.uniform1f(gl.getUniformLocation(renderProgram.program, "uTime"), now / 1000.0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    // Clean up all resources on unmount
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mousemove", handleSplatActivity);
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("touchcancel", handleTouchEnd);
      window.removeEventListener("dark-progress", handleDarkProgress);
      window.removeEventListener("matrix-mode", handleMatrixMode);
      cancelAnimationFrame(animationFrameId);

      // Clean up buffers & textures
      gl.deleteBuffer(quadVbo);
      gl.deleteVertexArray(quadVao);

      if (density) density.destroy();
      if (velocity) velocity.destroy();
      if (pressure) pressure.destroy();
      if (divergence) {
        gl.deleteTexture(divergence.texture);
        gl.deleteFramebuffer(divergence.fbo);
      }

      // Delete programs & shaders
      const cleanupProgram = (p: { program: WebGLProgram; vs: WebGLShader; fs: WebGLShader }) => {
        gl.deleteProgram(p.program);
        gl.deleteShader(p.vs);
        gl.deleteShader(p.fs);
      };
      cleanupProgram(splatProgram);
      cleanupProgram(advectProgram);
      cleanupProgram(divergenceProgram);
      cleanupProgram(pressureProgram);
      cleanupProgram(gradSubtractProgram);
      cleanupProgram(renderProgram);
    };
  }, [opacity, dissipation, velocityDissipation, pressureIterations, splatRadius, inkColorRGB]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        display: "block",
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        mixBlendMode: "normal", // standard alpha blending allows colors and white specular highlights to render
      }}
    />
  );
}

export { GPUFluidSimulator } from "./GPUFluidSimulator_old";

