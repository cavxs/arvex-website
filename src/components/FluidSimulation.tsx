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
uniform vec2 point;
uniform vec3 color;
uniform float radius;

void main() {
    vec2 p = vUv - point;
    p.x *= aspect.x;
    p.y *= aspect.y;
    float splat = exp(-dot(p, p) / radius);
    vec3 base = texture(uTarget, vUv).xyz;
    fragColor = vec4(base + splat * color, 1.0);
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
    fragColor = dissipation * texture(uSource, coord);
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
uniform float uRainbow;
uniform float uTime;

void main() {
    float D = texture(uDensity, vUv).r;
    
    // Sample neighboring pixels to compute gradient
    float L = texture(uDensity, vUv - vec2(texelSize.x, 0.0)).r;
    float R = texture(uDensity, vUv + vec2(texelSize.x, 0.0)).r;
    float T = texture(uDensity, vUv + vec2(0.0, texelSize.y)).r;
    float B = texture(uDensity, vUv - vec2(0.0, texelSize.y)).r;
    
    // Compute 2D gradient
    vec2 grad = vec2(R - L, T - B) * 0.5;
    
    // Reconstruct 3D normal vector from 2D gradient
    float heightScale = 3.5;
    vec3 normal = normalize(vec3(-grad * heightScale, 0.12));
    
    // Simple 3D lighting calculations
    vec3 lightDir = normalize(vec3(0.3, 0.5, 1.0)); // Light from top-right-front
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 halfDir = normalize(lightDir + viewDir);
    
    float spec = pow(max(dot(normal, halfDir), 0.0), 48.0) * 0.85; // Sharp glint
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 4.0); // Rim reflectivity
    
    // Pearlescent chromatic edge fringes (soft peach/orange & sky blue)
    vec3 orangeColor = vec3(0.96, 0.55, 0.38);
    vec3 blueColor = vec3(0.38, 0.65, 0.96);
    vec3 pearlescentColor = mix(orangeColor, blueColor, normal.x * 0.5 + 0.5);
    
    // Cool rainbow color based on UV coordinates and time
    float hue = vUv.x * 0.6 + vUv.y * 0.3 + uTime * 0.15;
    vec3 rainbowColor = 0.5 + 0.5 * cos(2.0 * 3.14159 * (hue + vec3(0.0, 0.33, 0.67)));
    
    // Interpolate base color from normal pearlescent to rainbow
    vec3 baseColor = mix(pearlescentColor, rainbowColor, uRainbow);
    
    // Dark edge boundary lines (Lusion's dark borders)
    float edge = length(grad) * 22.0;
    edge = clamp(edge, 0.0, 1.0);
    vec3 edgeColor = vec3(0.06, 0.06, 0.08); // Slate black
    
    // Combine visual components, fading dark edge color slightly in rainbow mode to keep it bright
    vec3 finalColor = mix(baseColor, edgeColor * (1.0 - uRainbow * 0.8), edge * 0.8);
    finalColor += vec3(spec); // Add white specular glint
    
    // Glass opacity structure: high on edges/fresnel/spec, clear in center
    float alpha = clamp(D * 1.5, 0.0, 1.0) * (0.02 + fresnel * 0.55 + edge * 0.25 + spec * 0.7);
    alpha *= opacity;
    
    fragColor = vec4(finalColor, alpha);
}
`;

interface FluidSimulationProps {
  opacity?: number;
  dissipation?: number;
  velocityDissipation?: number;
  pressureIterations?: number;
  splatRadius?: number;
  inkColorRGB?: [number, number, number]; // RGB normalized [0-1]
}

export default function FluidSimulation({
  opacity = 0.18,
  dissipation = 0.98,
  velocityDissipation = 0.98,
  pressureIterations = 16,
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

      simWidth = 128;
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
    const splatQueue: Array<{ x: number; y: number; dx: number; dy: number }> = [];

    const handleMouseMove = (e: MouseEvent) => {
      const x = e.clientX / window.innerWidth;
      const y = 1.0 - e.clientY / window.innerHeight; // Invert for WebGL coordinates

      if (firstMove) {
        lastX = x;
        lastY = y;
        firstMove = false;
        return;
      }

      const dx = x - lastX;
      const dy = y - lastY;

      // Only queue splats if there is actual movement
      if (Math.abs(dx) > 0.0001 || Math.abs(dy) > 0.0001) {
        // Interpolate points between last and current to prevent dotted gap artifacts on quick swipes
        const distance = Math.hypot(dx, dy);
        const steps = Math.min(10, Math.ceil(distance / 0.015));

        for (let i = 0; i < steps; i++) {
          const t = i / steps;
          splatQueue.push({
            x: lastX + dx * t,
            y: lastY + dy * t,
            dx: dx * 160.0, // Scale velocity to be physically responsive
            dy: dy * 160.0,
          });
        }
      }

      lastX = x;
      lastY = y;
    };

    window.addEventListener("mousemove", handleMouseMove);

    // Listen to scroll transition progress to dark mode
    let darkProgress = 0;
    const handleDarkProgress = (e: Event) => {
      darkProgress = (e as CustomEvent).detail;
    };
    window.addEventListener("dark-progress", handleDarkProgress);

    // Render loop
    let lastTime = performance.now();
    let animationFrameId = 0;

    const render = () => {
      if (!density || !velocity || !pressure || !divergence) return;

      const now = performance.now();
      let dt = (now - lastTime) / 1000;
      dt = Math.min(dt, 0.033); // Clamp dt to max 30fps equivalence to avoid instability
      lastTime = now;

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
          gl.uniform2f(gl.getUniformLocation(splatProgram.program, "point"), splat.x, splat.y);
          gl.uniform3f(gl.getUniformLocation(splatProgram.program, "color"), splat.dx, splat.dy, 0.0);
          gl.uniform1f(gl.getUniformLocation(splatProgram.program, "radius"), splatRadius);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
          velocity!.swap();

          // Density splat
          gl.bindFramebuffer(gl.FRAMEBUFFER, density!.write.fbo);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, density!.read.texture);
          // For density, we splat white [1.0, 0, 0] since we only need density magnitude in the R channel
          gl.uniform3f(gl.getUniformLocation(splatProgram.program, "color"), 1.0, 0.0, 0.0);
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
      window.removeEventListener("dark-progress", handleDarkProgress);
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
