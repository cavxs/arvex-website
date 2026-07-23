"use client";
import React, { useEffect, useRef } from "react";

interface ScreenShaderOverlayProps {
  zoomProgress: number;
  matrixProgress: number;
}

const VERTEX_SHADER_SOURCE = `
  attribute vec2 position;
  varying vec2 vUv;
  void main() {
    vUv = (position + 1.0) * 0.5;
    // Flip Y to match standard WebGL UV coordinates
    vUv.y = 1.0 - vUv.y;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER_SOURCE = `
  precision highp float;
  varying vec2 vUv;

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform float u_zoomProgress;
  uniform float u_matrixProgress;

  // Pseudo-random hash generator
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  // Procedural SDF for binary digit 0
  float sdfZero(vec2 p) {
    vec2 d = abs(p - vec2(0.5));
    float outerBox = max(d.x - 0.32, d.y - 0.40);
    float innerBox = max(d.x - 0.16, d.y - 0.24);
    return max(outerBox, -innerBox);
  }

  // Procedural SDF for binary digit 1
  float sdfOne(vec2 p) {
    vec2 d = abs(p - vec2(0.5));
    float stem = max(d.x - 0.16, d.y - 0.40);
    return stem;
  }

  void main() {
    vec2 st = gl_FragCoord.xy / u_resolution.xy;
    vec4 finalColor = vec4(0.0, 0.0, 0.0, 0.0);

    // Subpixels & camera plunge ONLY activate when u_zoomProgress >= 0.40
    // (AFTER the 3D phone screen glass has zoomed in all the way to fill 100% of the viewport!)
    if (u_zoomProgress >= 0.40) {
      // Fade in the subpixel grid from 0.40 to 0.50
      float subpixelFadeIn = clamp((u_zoomProgress - 0.40) / 0.10, 0.0, 1.0);

      // Deep camera plunge: Start zooming ONLY AFTER they are fully visible (0.50 to 1.0)
      float pFactor = clamp((u_zoomProgress - 0.50) / 0.50, 0.0, 1.0);
      // Optical Exponential Curve: perceptually linear zooming speed, mirrors real physics
      float cameraZoom = exp(pFactor * 7.09);

      // Centered camera zoom UV
      vec2 zoomedUv = (vUv - vec2(0.5)) / cameraZoom + vec2(0.5);

      // Fine, dense subpixel grid across viewport as a whole (140 x 80 subpixel clusters)
      vec2 gridPos = zoomedUv * vec2(140.0, 80.0);
      vec2 gridCell = fract(gridPos);

      // Subpixel RGB Channel columns (Red, Green, Blue subpixels)
      vec3 rgb = vec3(0.0);
      if (gridCell.x >= 0.08 && gridCell.x < 0.30) {
        rgb.r = 0.95; // Red subpixel stripe
      } else if (gridCell.x >= 0.38 && gridCell.x < 0.60) {
        rgb.g = 0.95; // Green subpixel stripe
      } else if (gridCell.x >= 0.68 && gridCell.x < 0.90) {
        rgb.b = 0.95; // Blue subpixel stripe
      }

      // Vertical and horizontal gap lines separating subpixels
      float gapY = step(0.10, gridCell.y) * step(gridCell.y, 0.90);
      vec3 subpixelRgb = rgb * gapY;

      finalColor = vec4(mix(vec3(0.0), subpixelRgb, subpixelFadeIn), 1.0);
    }

    gl_FragColor = finalColor;
  }
`;

export const ScreenShaderOverlay: React.FC<ScreenShaderOverlayProps> = ({
  zoomProgress,
  matrixProgress,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(performance.now());

  // Uniform locations cache
  const uniformsRef = useRef<{
    resolution: WebGLUniformLocation | null;
    time: WebGLUniformLocation | null;
    zoomProgress: WebGLUniformLocation | null;
    matrixProgress: WebGLUniformLocation | null;
  }>({
    resolution: null,
    time: null,
    zoomProgress: null,
    matrixProgress: null,
  });

  const zoomRef = useRef(zoomProgress);
  const matrixRef = useRef(matrixProgress);

  useEffect(() => {
    zoomRef.current = zoomProgress;
    matrixRef.current = matrixProgress;
  }, [zoomProgress, matrixProgress]);

  useEffect(() => {
    const handleShaderProgress = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) {
        if (typeof detail.zoom === "number") zoomRef.current = detail.zoom;
        if (typeof detail.matrix === "number") matrixRef.current = detail.matrix;
      }
    };

    const handleScroll = () => {
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      const vh = window.innerHeight;
      if (scrollY >= docHeight - vh - 800) {
        zoomRef.current = 0;
        matrixRef.current = 0;
      }
    };

    window.addEventListener("shader-progress", handleShaderProgress);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("shader-progress", handleShaderProgress);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
    if (!gl) return;
    glRef.current = gl;

    // Helper: Compile Shader
    const createShader = (glCtx: WebGLRenderingContext, type: number, source: string) => {
      const shader = glCtx.createShader(type);
      if (!shader) return null;
      glCtx.shaderSource(shader, source);
      glCtx.compileShader(shader);
      if (!glCtx.getShaderParameter(shader, glCtx.COMPILE_STATUS)) {
        console.error("Shader compile error:", glCtx.getShaderInfoLog(shader));
        glCtx.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vertShader = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
    const fragShader = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);
    if (!vertShader || !fragShader) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertShader);
    gl.attachShader(program, fragShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("Program link error:", gl.getProgramInfoLog(program));
      return;
    }

    programRef.current = program;
    gl.useProgram(program);

    // Full screen quad buffer
    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const positionLoc = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

    // Cache Uniforms
    uniformsRef.current = {
      resolution: gl.getUniformLocation(program, "u_resolution"),
      time: gl.getUniformLocation(program, "u_time"),
      zoomProgress: gl.getUniformLocation(program, "u_zoomProgress"),
      matrixProgress: gl.getUniformLocation(program, "u_matrixProgress"),
    };

    const resize = () => {
      if (!canvas || !gl) return;
      const displayWidth = canvas.clientWidth;
      const displayHeight = canvas.clientHeight;
      if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
        canvas.width = displayWidth;
        canvas.height = displayHeight;
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
    };

    const render = () => {
      if (!gl || !programRef.current) return;

      if (zoomRef.current < 0.01 && matrixRef.current < 0.01) {
        canvas.style.display = "none";
        animFrameRef.current = requestAnimationFrame(render);
        return;
      }
      canvas.style.display = "block";

      resize();

      const currentTime = (performance.now() - startTimeRef.current) / 1000;

      gl.useProgram(programRef.current);
      gl.uniform2f(uniformsRef.current.resolution, canvas.width, canvas.height);
      gl.uniform1f(uniformsRef.current.time, currentTime);
      gl.uniform1f(uniformsRef.current.zoomProgress, zoomRef.current);
      gl.uniform1f(uniformsRef.current.matrixProgress, matrixRef.current);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (programRef.current && gl) gl.deleteProgram(programRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 6,
      }}
    />
  );
};

export default ScreenShaderOverlay;
