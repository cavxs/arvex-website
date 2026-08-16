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

  void main() {
    // Linear fade-in factor (0.40 to 0.50)
    float subpixelFadeIn = clamp((u_zoomProgress - 0.40) * 10.0, 0.0, 1.0);

    // Deep camera plunge (0.50 to 1.0)
    float pFactor = clamp((u_zoomProgress - 0.50) * 2.0, 0.0, 1.0);
    float cameraZoom = exp(pFactor * 7.09);

    // Centered camera zoom UV
    vec2 zoomedUv = (vUv - vec2(0.5)) / cameraZoom + vec2(0.5);

    // Dense subpixel grid across viewport (140 x 80 subpixel clusters)
    vec2 gridPos = zoomedUv * vec2(140.0, 80.0);
    vec2 gridCell = fract(gridPos);

    // Branchless subpixel RGB Channel stripes for zero GPU pipeline stalls
    float rStripe = step(0.08, gridCell.x) * step(gridCell.x, 0.30);
    float gStripe = step(0.38, gridCell.x) * step(gridCell.x, 0.60);
    float bStripe = step(0.68, gridCell.x) * step(gridCell.x, 0.90);
    vec3 subpixelRgb = vec3(rStripe, gStripe, bStripe) * 0.95;

    // Vertical gap mask separating subpixels
    float gapY = step(0.10, gridCell.y) * step(gridCell.y, 0.90);
    vec3 finalRgb = subpixelRgb * gapY * subpixelFadeIn;

    gl_FragColor = vec4(finalRgb, subpixelFadeIn > 0.001 ? 1.0 : 0.0);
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
        if (typeof detail.matrix === "number")
          matrixRef.current = detail.matrix;
      }
    };

    const handleScroll = () => {
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      const vh = window.innerHeight;
      if (scrollY <= 50 || scrollY >= docHeight - vh - 800) {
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

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      powerPreference: "high-performance",
    });
    if (!gl) return;
    glRef.current = gl;

    // Helper: Compile Shader
    const createShader = (
      glCtx: WebGLRenderingContext,
      type: number,
      source: string,
    ) => {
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
    const fragShader = createShader(
      gl,
      gl.FRAGMENT_SHADER,
      FRAGMENT_SHADER_SOURCE,
    );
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

    // Full screen quad buffer (Flyweight Quad Geometry)
    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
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

    const updateCanvasSize = () => {
      if (!canvas || !gl) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    window.addEventListener("resize", updateCanvasSize);
    updateCanvasSize();

    const render = () => {
      if (!gl || !programRef.current) return;

      if (zoomRef.current < 0.01 && matrixRef.current < 0.01) {
        if (canvas.style.display !== "none") canvas.style.display = "none";
        animFrameRef.current = requestAnimationFrame(render);
        return;
      }

      if (canvas.style.display !== "block") canvas.style.display = "block";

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
      window.removeEventListener("resize", updateCanvasSize);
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
