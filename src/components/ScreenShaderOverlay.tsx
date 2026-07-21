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

    // ─── 1. OLED SUBPIXEL GRID LAYER ───
    if (u_zoomProgress > 0.05 && u_zoomProgress < 0.85) {
      float pixelOpacity = 0.0;
      if (u_zoomProgress <= 0.35) {
        pixelOpacity = (u_zoomProgress - 0.05) / 0.30;
      } else if (u_zoomProgress <= 0.55) {
        pixelOpacity = 1.0;
      } else {
        pixelOpacity = 1.0 - (u_zoomProgress - 0.55) / 0.30;
      }
      pixelOpacity = clamp(pixelOpacity, 0.0, 1.0);

      if (pixelOpacity > 0.001) {
        float zoomFactor = clamp((u_zoomProgress - 0.10) / 0.65, 0.0, 1.0);
        float scaleMultiplier = 1.0 + 24.0 * pow(zoomFactor, 2.0);

        // Subpixel grid cell frequency
        vec2 subUv = (vUv - 0.5) / scaleMultiplier + 0.5;
        vec2 gridCell = fract(subUv * 60.0 * scaleMultiplier);

        // RGB Channel columns
        vec3 rgb = vec3(0.0);
        if (gridCell.x < 0.30) {
          rgb.r = 0.95; // Red subpixel
        } else if (gridCell.x >= 0.35 && gridCell.x < 0.65) {
          rgb.g = 0.95; // Green subpixel
        } else if (gridCell.x >= 0.70 && gridCell.x < 0.95) {
          rgb.b = 0.95; // Blue subpixel
        }

        // Vertical and horizontal gap lines
        float gapX = step(0.05, gridCell.x) * step(gridCell.x, 0.95);
        float gapY = step(0.08, gridCell.y) * step(gridCell.y, 0.92);
        float pattern = gapX * gapY;

        finalColor = vec4(rgb * pattern, pixelOpacity * 0.9);
      }
    }

    // ─── 2. BINARY 0101 MATRIX SCRAMBLE LAYER ───
    float effMatrixP = max(
      u_matrixProgress,
      u_zoomProgress > 0.15 ? clamp((u_zoomProgress - 0.15) / 0.70, 0.0, 1.0) : 0.0
    );
    if (effMatrixP > 0.01) {
      vec2 matrixUv = vUv * vec2(28.0, 48.0);
      vec2 cellId = floor(matrixUv);
      vec2 cellUv = fract(matrixUv);

      // Random scramble timing per cell
      float randomSeed = hash(cellId);
      float charChoice = step(0.5, hash(cellId + floor(u_time * 8.0 + randomSeed * 100.0)));

      // Calculate character distance
      float charDist = (charChoice > 0.5) ? sdfOne(cellUv) : sdfZero(cellUv);
      float charAlpha = clamp(1.0 - charDist * 25.0, 0.0, 1.0);

      // Glowing green matrix tone
      vec3 matrixColor = mix(vec3(0.06, 0.85, 0.55), vec3(0.85, 1.0, 0.92), charChoice);
      float matrixOpacity = effMatrixP * charAlpha * 0.95;

      finalColor = mix(finalColor, vec4(matrixColor, matrixOpacity), matrixOpacity);
    }

    // ─── 3. DEEP ZOOM BLACKOUT FADE ───
    if (u_zoomProgress > 0.80) {
      float blackoutOpacity = clamp((u_zoomProgress - 0.80) / 0.20, 0.0, 1.0);
      finalColor = mix(finalColor, vec4(0.0, 0.0, 0.0, 1.0), blackoutOpacity);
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

    window.addEventListener("shader-progress", handleShaderProgress);
    return () => {
      window.removeEventListener("shader-progress", handleShaderProgress);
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
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 98,
      }}
    />
  );
};

export default ScreenShaderOverlay;
