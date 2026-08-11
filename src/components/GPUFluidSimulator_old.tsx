"use client";

import { useEffect, useRef } from "react";

const computeVertexShaderSource = `#version 300 es
in vec2 a_position;
void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const densityFragmentShaderSource = `#version 300 es
precision highp float;

uniform sampler2D u_positions;
uniform sampler2D u_velocities;
uniform int u_texSize;
uniform float u_colDist;

layout(location = 0) out vec4 outPos;
layout(location = 1) out vec4 outVel;

void main() {
    ivec2 texCoord = ivec2(gl_FragCoord.xy);
    vec2 pos = texelFetch(u_positions, texCoord, 0).xy;
    vec2 vel = texelFetch(u_velocities, texCoord, 0).xy;
    
    float h = u_colDist;
    float hSq = h * h;
    
    float density = 0.0;
    float nearDensity = 0.0;
    
    for(int y = 0; y < u_texSize; y++) {
        for(int x = 0; x < u_texSize; x++) {
            vec2 neighborPos = texelFetch(u_positions, ivec2(x, y), 0).xy;
            vec2 diff = pos - neighborPos;
            float rSq = dot(diff, diff);
            
            if(rSq < hSq) {
                float r = sqrt(rSq);
                float q = 1.0 - r/h;
                density += q * q; 
                nearDensity += q * q * q;
            }
        }
    }
    
    // Store calculated densities into Z and W
    outPos = vec4(pos, density, nearDensity);
    outVel = vec4(vel, 0.0, 1.0);
}
`;

const forceFragmentShaderSource = `#version 300 es
precision highp float;

uniform sampler2D u_positions; // z: density, w: nearDensity
uniform sampler2D u_velocities;
uniform float u_dt;
uniform vec2 u_mouse;
uniform int u_texSize;
uniform float u_colDist;
uniform float u_floorY;
uniform float u_limitX;

layout(location = 0) out vec4 outPos;
layout(location = 1) out vec4 outVel;

void main() {
    ivec2 texCoord = ivec2(gl_FragCoord.xy);
    
    vec4 posData = texelFetch(u_positions, texCoord, 0);
    vec2 pos = posData.xy;
    float density = posData.z;
    float nearDensity = posData.w;
    
    vec2 vel = texelFetch(u_velocities, texCoord, 0).xy;
    
    float h = u_colDist;
    float hSq = h * h;
    
    // SPH Physics constants - tuned to feel like cohesive fluid while maintaining stability
    float restDensity = 5.0; 
    float stiffness = 800.0; 
    float nearStiffness = 2500.0;
    
    // Compute pressure based on density, clamp to avoid extreme clumping/explosions
    float pressure = clamp(stiffness * (density - restDensity), -1000.0, 4000.0);
    float nearPressure = clamp(nearStiffness * nearDensity, 0.0, 10000.0);
    
    vec2 force = vec2(0.0, -980.0); // Gravity
    
    // Mouse Repulsion
    vec2 mDiff = pos - u_mouse;
    float mDistSq = dot(mDiff, mDiff);
    if(mDistSq < 10000.0 && mDistSq > 0.1) {
        float mDist = sqrt(mDistSq);
        force += (mDiff / mDist) * (100.0 - mDist) * 35.0;
    }
    
    for(int y = 0; y < u_texSize; y++) {
        for(int x = 0; x < u_texSize; x++) {
            if(x == texCoord.x && y == texCoord.y) continue;
            
            vec4 neighborPosData = texelFetch(u_positions, ivec2(x, y), 0);
            vec2 neighborPos = neighborPosData.xy;
            float neighborDensity = neighborPosData.z;
            float neighborNearDensity = neighborPosData.w;
            
            vec2 diff = pos - neighborPos;
            float rSq = dot(diff, diff);
            
            if(rSq < hSq && rSq > 0.0001) {
                float r = sqrt(rSq);
                float q = 1.0 - r/h;
                
                vec2 norm = diff / r;
                
                float neighborPressure = stiffness * (neighborDensity - restDensity);
                float neighborNearPressure = nearStiffness * neighborNearDensity;
                
                // Share the pressure symmetrically between particles
                float sharedPressure = (pressure + neighborPressure) * 0.5;
                float sharedNearPressure = (nearPressure + neighborNearPressure) * 0.5;
                
                float pressureForce = sharedPressure * q + sharedNearPressure * q * q;
                
                force += norm * pressureForce;
                
                // Artificial Viscosity
                vec2 neighborVel = texelFetch(u_velocities, ivec2(x, y), 0).xy;
                vec2 velDiff = neighborVel - vel;
                force += velDiff * q * 25.0; // Dampens relative velocity
            }
        }
    }
    
    // Integrate (Symplectic Euler)
    vec2 newVel = vel + force * u_dt;
    vec2 newPos = pos + newVel * u_dt;
    
    // Hard Boundaries
    if(newPos.y < u_floorY) {
        newPos.y = u_floorY + (u_floorY - newPos.y) * 0.5; // Firmer bounce to prevent compression
        newVel.y *= -0.3;
        newVel.x *= 0.75; // Floor friction
    }
    if(newPos.x < -u_limitX) {
        newPos.x = -u_limitX;
        newVel.x *= -0.3;
    }
    if(newPos.x > u_limitX) {
        newPos.x = u_limitX;
        newVel.x *= -0.3;
    }
    
    // Velocity limiter to prevent extreme explosions
    float speed = length(newVel);
    if(speed > 1200.0) {
        newVel = (newVel / speed) * 1200.0;
    }
    
    outPos = vec4(newPos, 0.0, 1.0);
    outVel = vec4(newVel, 0.0, 1.0);
}
`;

const renderVertexShaderSource = `#version 300 es
precision highp float;

uniform sampler2D u_positions;
uniform sampler2D u_velocities;
uniform vec2 u_resolution;
uniform float u_particleSize;
uniform int u_texSize;

out vec2 v_vel;
out float v_speed;

void main() {
    int id = gl_VertexID;
    int x = id % u_texSize;
    int y = id / u_texSize;
    
    vec2 texCoord = (vec2(x, y) + 0.5) / float(u_texSize);
    vec4 posData = texture(u_positions, texCoord);
    vec4 velData = texture(u_velocities, texCoord);
    
    vec2 worldPos = posData.xy;
    vec2 clipSpace = (worldPos / (u_resolution * 0.5));
    
    gl_Position = vec4(clipSpace, 0.0, 1.0);
    gl_PointSize = u_particleSize;
    
    v_vel = velData.xy;
    v_speed = length(velData.xy);
}
`;

const renderFragmentShaderSource = `#version 300 es
precision highp float;

in vec2 v_vel;
in float v_speed;
uniform vec4 u_particleColor;

out vec4 fragColor;

void main() {
    vec2 circCoord = gl_PointCoord - vec2(0.5);
    float distSq = dot(circCoord, circCoord);
    if (distSq > 0.25) discard;
    
    float alpha = smoothstep(0.5, 0.05, sqrt(distSq));
    vec3 baseColor = u_particleColor.rgb;
    vec3 highSpeedGlow = mix(baseColor, vec3(0.2, 0.95, 0.6), clamp(v_speed / 500.0, 0.0, 1.0));
    
    fragColor = vec4(highSpeedGlow, alpha * u_particleColor.a);
}
`;

interface GPUFluidSimulatorProps {
  particleColor?: [number, number, number, number];
  particleSize?: number;
  colDist?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function GPUFluidSimulator({
  particleColor = [0.13, 0.77, 0.37, 0.95],
  particleSize = 10,
  colDist = 14.0,
  className = "",
  style = {},
}: GPUFluidSimulatorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -9999, y: -9999 });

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
      console.warn("WebGL2 required for GPUFluidSimulator");
      return;
    }

    gl.getExtension("EXT_color_buffer_float");

    const texSize = 64; // 64x64 = 4096 particles

    const createShader = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error("Shader compilation failed:", gl.getShaderInfoLog(shader));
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
        console.error("Program linking failed:", gl.getProgramInfoLog(program));
      }
      return program;
    };

    // We now compile two compute programs for our 2-pass True SPH
    const densityProgram = createProgram(computeVertexShaderSource, densityFragmentShaderSource);
    const forceProgram = createProgram(computeVertexShaderSource, forceFragmentShaderSource);
    
    const renderProgram = createProgram(renderVertexShaderSource, renderFragmentShaderSource);

    const quadVBO = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVBO);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const createDataTexture = (data: Float32Array) => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, texSize, texSize, 0, gl.RGBA, gl.FLOAT, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    };

    const createFBO = (posTex: WebGLTexture, velTex: WebGLTexture) => {
      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, posTex, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, velTex, 0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      return fbo;
    };

    let displayWidth = canvas.clientWidth || window.innerWidth;
    let displayHeight = canvas.clientHeight || window.innerHeight;

    const initialPos = new Float32Array(texSize * texSize * 4);
    const initialVel = new Float32Array(texSize * texSize * 4);
    for (let i = 0; i < texSize * texSize; i++) {
      initialPos[i * 4] = (Math.random() - 0.5) * (displayWidth * 0.7);
      initialPos[i * 4 + 1] = Math.random() * (displayHeight * 0.4) + displayHeight * 0.05;
      initialPos[i * 4 + 2] = 0.0;
      initialPos[i * 4 + 3] = 1.0;

      initialVel[i * 4] = (Math.random() - 0.5) * 40.0;
      initialVel[i * 4 + 1] = (Math.random() - 0.5) * 40.0;
      initialVel[i * 4 + 2] = 0.0;
      initialVel[i * 4 + 3] = 0.0;
    }

    let stateA = {
      pos: createDataTexture(initialPos),
      vel: createDataTexture(initialVel),
      fbo: null as WebGLFramebuffer | null,
    };
    let stateB = {
      pos: createDataTexture(initialPos),
      vel: createDataTexture(initialVel),
      fbo: null as WebGLFramebuffer | null,
    };

    stateA.fbo = createFBO(stateA.pos, stateA.vel);
    stateB.fbo = createFBO(stateB.pos, stateB.vel);

    // Uniform Locations for Density Program
    const dPosLoc = gl.getUniformLocation(densityProgram, "u_positions");
    const dVelLoc = gl.getUniformLocation(densityProgram, "u_velocities");
    const dTexSizeLoc = gl.getUniformLocation(densityProgram, "u_texSize");
    const dColDistLoc = gl.getUniformLocation(densityProgram, "u_colDist");
    const dAPosLoc = gl.getAttribLocation(densityProgram, "a_position");

    // Uniform Locations for Force Program
    const fPosLoc = gl.getUniformLocation(forceProgram, "u_positions");
    const fVelLoc = gl.getUniformLocation(forceProgram, "u_velocities");
    const fDtLoc = gl.getUniformLocation(forceProgram, "u_dt");
    const fMouseLoc = gl.getUniformLocation(forceProgram, "u_mouse");
    const fTexSizeLoc = gl.getUniformLocation(forceProgram, "u_texSize");
    const fColDistLoc = gl.getUniformLocation(forceProgram, "u_colDist");
    const fFloorYLoc = gl.getUniformLocation(forceProgram, "u_floorY");
    const fLimitXLoc = gl.getUniformLocation(forceProgram, "u_limitX");
    const fAPosLoc = gl.getAttribLocation(forceProgram, "a_position");

    // Uniform Locations for Render Program
    const rPosLoc = gl.getUniformLocation(renderProgram, "u_positions");
    const rVelLoc = gl.getUniformLocation(renderProgram, "u_velocities");
    const rResLoc = gl.getUniformLocation(renderProgram, "u_resolution");
    const rSizeLoc = gl.getUniformLocation(renderProgram, "u_particleSize");
    const rTexSizeLoc = gl.getUniformLocation(renderProgram, "u_texSize");
    const rColorLoc = gl.getUniformLocation(renderProgram, "u_particleColor");

    let animId: number;

    const handleResize = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth || window.innerWidth;
      const height = canvas.clientHeight || window.innerHeight;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    const handleMouseMove = (e: MouseEvent) => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const mx = e.clientX - rect.left - w / 2;
      const my = -(e.clientY - rect.top - h / 2);
      mouseRef.current = { x: mx, y: my };
    };

    const handleMouseLeave = () => {
      mouseRef.current = { x: -9999, y: -9999 };
    };

    window.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseleave", handleMouseLeave);

    const handleTriggerDrop = (e: Event) => {
      const customEvent = e as CustomEvent;
      const points = customEvent.detail?.points; // Array of {x, y, z}
      
      const displayWidth = canvas.clientWidth || window.innerWidth;
      const displayHeight = canvas.clientHeight || window.innerHeight;

      const resetPos = new Float32Array(texSize * texSize * 4);
      const resetVel = new Float32Array(texSize * texSize * 4);
      
      const scale = displayWidth / 11.0; 
      
      for (let i = 0; i < texSize * texSize; i++) {
        if (points && points.length > 0) {
          const pt = points[i % points.length];
          resetPos[i * 4] = pt.x * scale;
          resetPos[i * 4 + 1] = pt.y * scale + displayHeight * 0.15; 
          resetPos[i * 4 + 2] = 0.0;
          resetPos[i * 4 + 3] = 1.0;
        } else {
          resetPos[i * 4] = (Math.random() - 0.5) * (displayWidth * 0.4);
          resetPos[i * 4 + 1] = Math.random() * (displayHeight * 0.4) + displayHeight * 0.5;
          resetPos[i * 4 + 2] = 0.0;
          resetPos[i * 4 + 3] = 1.0;
        }

        resetVel[i * 4] = (Math.random() - 0.5) * 40.0;
        resetVel[i * 4 + 1] = (Math.random() - 0.5) * 40.0 - 200.0; 
        resetVel[i * 4 + 2] = 0.0;
        resetVel[i * 4 + 3] = 0.0;
      }
      
      gl.bindTexture(gl.TEXTURE_2D, stateA.pos);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, texSize, texSize, 0, gl.RGBA, gl.FLOAT, resetPos);
      
      gl.bindTexture(gl.TEXTURE_2D, stateA.vel);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, texSize, texSize, 0, gl.RGBA, gl.FLOAT, resetVel);
    };
    window.addEventListener("trigger-fluid-drop", handleTriggerDrop);

    const simulatePhysics = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth || window.innerWidth;
      const height = canvas.clientHeight || window.innerHeight;

      // For true SPH with heavy calculations, 4 iterations is perfect for smooth dynamics
      const iterations = 4;
      const dt = (1.0 / 60.0) / iterations;

      for (let i = 0; i < iterations; i++) {
        // --- Pass 1: Calculate Density ---
        gl.useProgram(densityProgram);
        gl.bindFramebuffer(gl.FRAMEBUFFER, stateB.fbo); // Write to stateB

        gl.uniform1i(dTexSizeLoc, texSize);
        gl.uniform1f(dColDistLoc, colDist);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, stateA.pos); // Read from stateA
        gl.uniform1i(dPosLoc, 0);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, stateA.vel);
        gl.uniform1i(dVelLoc, 1);

        gl.bindBuffer(gl.ARRAY_BUFFER, quadVBO);
        gl.enableVertexAttribArray(dAPosLoc);
        gl.vertexAttribPointer(dAPosLoc, 2, gl.FLOAT, false, 0, 0);
        gl.viewport(0, 0, texSize, texSize);

        gl.drawArrays(gl.TRIANGLES, 0, 6);

        // --- Pass 2: Calculate Forces & Integrate ---
        gl.useProgram(forceProgram);
        gl.bindFramebuffer(gl.FRAMEBUFFER, stateA.fbo); // Write back to stateA

        gl.uniform1f(fDtLoc, dt);
        gl.uniform2f(fMouseLoc, mouseRef.current.x, mouseRef.current.y);
        gl.uniform1i(fTexSizeLoc, texSize);
        gl.uniform1f(fColDistLoc, colDist);
        gl.uniform1f(fFloorYLoc, -height * 0.45);
        gl.uniform1f(fLimitXLoc, width * 0.48);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, stateB.pos); // Read from stateB (now containing density in z/w)
        gl.uniform1i(fPosLoc, 0);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, stateB.vel); 
        gl.uniform1i(fVelLoc, 1);

        gl.bindBuffer(gl.ARRAY_BUFFER, quadVBO);
        gl.enableVertexAttribArray(fAPosLoc);
        gl.vertexAttribPointer(fAPosLoc, 2, gl.FLOAT, false, 0, 0);
        gl.viewport(0, 0, texSize, texSize);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }

      // --- Pass 3: Render ---
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(renderProgram);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, stateA.pos);
      gl.uniform1i(rPosLoc, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, stateA.vel);
      gl.uniform1i(rVelLoc, 1);

      gl.uniform2f(rResLoc, width, height);
      gl.uniform1f(rSizeLoc, particleSize * dpr);
      gl.uniform1i(rTexSizeLoc, texSize);
      gl.uniform4f(rColorLoc, particleColor[0], particleColor[1], particleColor[2], particleColor[3]);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.drawArrays(gl.POINTS, 0, texSize * texSize);

      animId = requestAnimationFrame(simulatePhysics);
    };

    simulatePhysics();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("trigger-fluid-drop", handleTriggerDrop);
      document.removeEventListener("mouseleave", handleMouseLeave);
      gl.deleteBuffer(quadVBO);
      gl.deleteProgram(densityProgram);
      gl.deleteProgram(forceProgram);
      gl.deleteProgram(renderProgram);
      if (stateA.pos) gl.deleteTexture(stateA.pos);
      if (stateA.vel) gl.deleteTexture(stateA.vel);
      if (stateB.pos) gl.deleteTexture(stateB.pos);
      if (stateB.vel) gl.deleteTexture(stateB.vel);
      if (stateA.fbo) gl.deleteFramebuffer(stateA.fbo);
      if (stateB.fbo) gl.deleteFramebuffer(stateB.fbo);
    };
  }, [particleColor, particleSize, colDist]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        ...style,
      }}
    />
  );
}

export default GPUFluidSimulator;
