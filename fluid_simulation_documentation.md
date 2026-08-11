# Arvex GPU Fluid Simulation Architecture

This document provides a complete technical breakdown of the current WebGL fluid simulation used in the Arvex website footer. The physics engine is a pure GPU-based Smooth Particle Hydrodynamics (SPH) solver running at 60 FPS for 4,096 particles. It utilizes the **Double Density Relaxation** algorithm (Simon Clavet et al., 2005) combined with kinematic boundary constraints.

## Included Files
1. `src/components/particles/gpu/shaders.ts` - The core mathematical physics engine (GLSL shaders).
2. `src/components/particles/gpu/GPUShapeMorpher.tsx` - The React Three Fiber wrapper that manages the GPU textures, uniforms, and rendering.
3. `src/components/FluidDevMenu.tsx` - A development UI overlay that communicates with the `GPUShapeMorpher` via custom window events.

---

## 1. The Physics Engine (`shaders.ts`)

The physics engine is split into three WebGL computation shaders that ping-pong textures representing particle states.

### A. Position Integration (`computePositionShader`)
This shader handles standard Euler integration.

```glsl
export const computePositionShader = `
uniform float u_dt;

void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    
    vec4 tmpPos = texture2D(texturePosition, uv);
    vec4 tmpVel = texture2D(textureVelocity, uv);

    vec3 pos = tmpPos.xyz;
    vec3 vel = tmpVel.xyz;
    
    // Euler integration
    pos += vel * u_dt;

    gl_FragColor = vec4(pos, 1.0);
}
`;
```

### B. Double Density Pass (`computeDensityShader`)
This pass calculates the fluid density. It iterates over every other particle in the grid ($O(N^2)$). It computes two densities simultaneously: standard `density` and a highly localized `nearDensity` that acts as a strong short-range anti-overlap shield.

```glsl
export const computeDensityShader = `
uniform float u_isFluid;
uniform float u_colDist;
uniform float u_floorY;

void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    vec2 pos = texture2D(texturePosition, uv).xy;

    if (u_isFluid < 0.5) {
        gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0);
        return; // Skip fluid physics if not idle
    }

    float h = u_colDist;
    if (h <= 0.0001) h = 0.2;
    float hSq = h * h;
    
    float density = 0.0;
    float nearDensity = 0.0;
    
    float resX = resolution.x;
    float resY = resolution.y;

    // Double Density Relaxation Pass (Clavet 2005)
    for (float y = 0.5; y < 128.0; y++) {
        if (y >= resY) break;
        for (float x = 0.5; x < 128.0; x++) {
            if (x >= resX) break;

            vec2 uv2 = vec2(x, y) / resolution.xy;
            vec2 p2 = texture2D(texturePosition, uv2).xy;
            
            vec2 diff = pos - p2;
            float rSq = dot(diff, diff);

            if (rSq < hSq) {
                float r = sqrt(rSq);
                float q = 1.0 - (r / h);
                density += q * q; // Standard density
                nearDensity += q * q * q; // Near-density for strict anti-overlap
            }
        }
    }

    // Store both values in the RG channels
    gl_FragColor = vec4(density, nearDensity, 0.0, 1.0);
}
`;
```

### C. Velocity & Force Pass (`computeVelocityShader`)
This shader calculates pressures, resolves forces, applies mouse interactions, and enforces hard boundary velocity restitution.

**Core SPH Mathematics:**
- **Clamped Pressure:** `max(density2 - restDensity, 0.0)` prevents negative pressure, completely eliminating surface tension clumping ("jittery balls" effect).
- **Symmetric Pressure:** `sharedP * q + sharedNearP * q * q` applies equal and opposite repelling forces.
- **Deterministic Anti-Overlap:** If particles have the exact same coordinates, they repel using `normalize(uv - uv2)`, guaranteeing opposite push directions and satisfying Newton's 3rd Law.
- **2.5D Depth Relaxation:** Adds a tiny Z-offset `(rand.g - 0.5) * 5.0` to allow particles to slip past each other in 3D, preventing 2D crystal jamming.

```glsl
export const computeVelocityShader = `
uniform float u_dt;
uniform vec3 u_mouse;
uniform float u_scatterProgress;
uniform float u_morphProgress;
uniform float u_time;
uniform float u_floorY;
uniform float u_isFluid;
uniform float u_colDist;
uniform float u_viscosity;
uniform float u_maxAcc;
uniform float u_gravity;
uniform float u_floorForce;
uniform float u_containerWidth;
uniform float u_stiffness;
uniform float u_taitExponent; // Repurposed as Near Stiffness Ratio

uniform sampler2D u_targetShape;
uniform sampler2D u_targetShape2;
uniform sampler2D u_randoms; 

void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    vec4 tmpPos = texture2D(texturePosition, uv);
    vec4 tmpVel = texture2D(textureVelocity, uv);
    vec4 rand = texture2D(u_randoms, uv);
    vec3 pos = tmpPos.xyz;
    vec3 vel = tmpVel.xyz;
    vec3 targetPos = mix(texture2D(u_targetShape, uv).xyz, texture2D(u_targetShape2, uv).xyz, u_morphProgress);

    // 1. MORPHING & SPRINGS (Fallback when not fluid)
    float scatterDist = rand.r * 5.0 * u_scatterProgress;
    vec3 scatterOffset = vec3(
        cos(rand.g) * scatterDist,
        sin(rand.g) * scatterDist,
        (mod(rand.b * 1000.0, 2.0) == 0.0 ? 1.0 : -1.0) * (rand.r * 2.0 * u_scatterProgress)
    );
    float phase = u_time * 1.5 + rand.b;
    vec3 waveOffset = mix(vec3(sin(phase)*0.015, sin(phase+1.5)*0.012, sin(phase+3.0)*0.02), vec3(0.0), u_isFluid);
    vec3 finalTarget = targetPos + scatterOffset + waveOffset;
    vec3 morphForces = (finalTarget - pos) * 45.0 + (-vel * 8.0); 

    // Mouse Repulsion
    vec2 mDiff2D = pos.xy - u_mouse.xy;
    float mDistSq = dot(mDiff2D, mDiff2D);
    vec3 mouseForce = vec3(0.0);
    float repulsionRadius = 0.45;
    if (mDistSq < (repulsionRadius * repulsionRadius) && mDistSq > 0.0001) {
        float mDist = sqrt(mDistSq);
        float forceVal = ((repulsionRadius - mDist) / repulsionRadius);
        mouseForce = vec3((mDiff2D / mDist) * forceVal * 180.0, (rand.r - 0.5) * 2.0 * forceVal * 80.0);
    }
    morphForces += mouseForce;

    // 2. TRUE SPH FLUID PHYSICS
    vec3 fluidForces = vec3(0.0);
    if (u_isFluid > 0.0) {
        vec4 denData = texture2D(textureDensity, uv);
        float density = denData.r;
        float nearDensity = denData.g;

        float h = u_colDist;
        if (h <= 0.0001) h = 0.2;
        float hSq = h * h;
        
        float restDensity = 5.0; 
        float k = u_stiffness * 50.0; 
        float kNear = k * u_taitExponent; 
        
        float pressure = k * max(density - restDensity, 0.0); // Clamped to prevent clumping
        float nearPressure = kNear * nearDensity;
        
        vec2 fPressure = vec2(0.0);
        vec2 fViscosity = vec2(0.0);
        int collisionCount = 0;

        float resX = resolution.x;
        float resY = resolution.y;

        for (float y = 0.5; y < 128.0; y++) {
            if (y >= resY) break;
            for (float x = 0.5; x < 128.0; x++) {
                if (x >= resX) break;

                vec2 uv2 = vec2(x, y) / resolution.xy;
                if (abs(uv.x - uv2.x) < 0.001 && abs(uv.y - uv2.y) < 0.001) continue;

                vec2 p2Data = texture2D(texturePosition, uv2).xy;
                vec2 dVec = pos.xy - p2Data;
                float rSq = dot(dVec, dVec);

                if (rSq < hSq) {
                    if (rSq > 1e-7) { 
                        float r = sqrt(rSq);
                        float q = 1.0 - (r / h);
                        vec2 dir = dVec / r;

                        vec4 denData2 = texture2D(textureDensity, uv2);
                        float pressure2 = k * max(denData2.r - restDensity, 0.0);
                        float nearPressure2 = kNear * denData2.g;

                        float sharedP = (pressure + pressure2) * 0.5;
                        float sharedNearP = (nearPressure + nearPressure2) * 0.5;

                        fPressure += dir * (sharedP * q + sharedNearP * q * q);
                        fViscosity += (texture2D(textureVelocity, uv2).xy - vel.xy) * (u_viscosity * 20.0) * q;
                        collisionCount++;
                    } else {
                        // Deterministic anti-overlap
                        fPressure += normalize(uv - uv2) * (kNear * 0.5);
                        collisionCount++;
                    }
                }
            }
        }

        vec2 acc = fPressure + fViscosity;
        float aMag = length(acc);
        if (aMag > u_maxAcc) acc = (acc / aMag) * u_maxAcc;

        acc.y -= u_gravity;
        acc += mouseForce.xy * 2.0;
        fluidForces.xy = acc;
        
        // 2.5D Depth Relaxation
        fluidForces.z = -pos.z * 400.0 - vel.z * 30.0 + (rand.g - 0.5) * 5.0;

        // Boundaries & Collisions (Penalty Springs for specific dampening)
        if (pos.y < u_floorY) {
            fluidForces.y += (u_floorY - pos.y) * u_floorForce; 
            fluidForces.x -= vel.x * 25.0;
            if (vel.y < 0.0) fluidForces.y -= vel.y * (u_floorForce * 0.015);
        }

        float screenHalfWidth = u_containerWidth;
        if (pos.x < -screenHalfWidth) {
            fluidForces.x += (-screenHalfWidth - pos.x) * u_floorForce;
            fluidForces.y -= vel.y * 5.0;
        } else if (pos.x > screenHalfWidth) {
            fluidForces.x += (screenHalfWidth - pos.x) * u_floorForce;
            fluidForces.y -= vel.y * 5.0;
        }
        
        if (collisionCount > 4 && pos.y < u_floorY + h * 3.0) fluidForces.xy -= vel.xy * 8.0;
    }

    vec3 force = mix(morphForces, fluidForces, u_isFluid);
    vel += force * u_dt;
    
    float maxSpeed = mix(14.0, 9.0, u_isFluid);
    float speed = length(vel);
    if (speed > maxSpeed) vel = (vel / speed) * maxSpeed;

    gl_FragColor = vec4(vel, 1.0);
}
`;
```

---

## 2. Integration and State Management (`GPUShapeMorpher.tsx`)

This component wraps the shaders using `THREE.GPUComputationRenderer`. 

### Initialization
It sets up `4096` particles in a `64x64` texture grid (`texWidth`). It creates random values for jittering offsets and assigns target positions directly from external properties.

```typescript
// gpu_setup inside useEffect
const totalCount = width * width; // 4096
const gpu = new GPUComputationRenderer(width, width, gl);

const dtPosition = gpu.createTexture();
const dtVelocity = gpu.createTexture();
const dtDensity = gpu.createTexture();
const dtRandoms = gpu.createTexture();

// Initialize random persistent offsets and angles for depth relaxation and deterministic math
for (let i = 0; i < posArray.length; i += 4) {
    // ...
    randArray[i + 0] = amplitude; 
    randArray[i + 1] = angle; 
    randArray[i + 2] = Math.random() * Math.PI * 2; 
}
```

### Passing Uniforms dynamically
It actively listens to a global custom event `update-fluid-params` broadcast by `FluidDevMenu.tsx`. When received, it instantly updates the uniforms on the GPU computation variables.

```typescript
// Listening for updates
const handleUpdateParams = (e: Event) => {
    const detail = (e as CustomEvent).detail;
    // ... updates stiffness, viscosity, gravity, u_floorY, u_containerWidth, u_colDist, u_floorForce
};
window.addEventListener("update-fluid-params", handleUpdateParams);
```

### Animation Loop
Inside `useFrame`, it computes mouse interactions (translating HTML coordinates into 3D world space), passes the Delta Time (`dt`) locked to a `0.033` max ceiling to prevent spiral death, and triggers exactly ONE step per frame (substeps have been removed for stability).

```typescript
useFrame((state, delta) => {
    const dt = Math.min(delta, 0.033); 
    velocityVar.material.uniforms["u_dt"].value = dt;
    positionVar.material.uniforms["u_dt"].value = dt;
    
    // Convert and push Mouse Position...
    
    gpuCompute.compute(); // Step physics engine
    
    // Push computed positions to vertex shader material
    if (materialRef.current) {
      materialRef.current.uniforms["texturePosition"].value = gpuCompute.getCurrentRenderTarget(positionVar).texture;
    }
});
```

---

## 3. Vertex Shader Rendering (Point Cloud)
Once positions are calculated by `computePositionShader`, the result is mapped directly to a `THREE.Points` geometry via `particleVertexShader`. Particles act as flat UI circles with colors overlaid based on distance.

```glsl
export const particleVertexShader = `
uniform sampler2D texturePosition;
uniform float u_particleSize;
uniform vec3 u_color;
uniform float u_scatterProgress;
uniform float u_opacity;
varying vec3 vColor;
varying float vOpacity;

void main() {
    vec2 uv = uv; 
    vec4 posInfo = texture2D(texturePosition, uv);
    vec3 p = posInfo.xyz;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = u_particleSize * (10.0 / -mvPosition.z) * (1.0 + u_scatterProgress * 0.5);
    gl_Position = projectionMatrix * mvPosition;
    vColor = u_color;
    vOpacity = u_opacity;
}
`;

export const particleFragmentShader = `
varying vec3 vColor;
varying float vOpacity;
void main() {
    vec2 cxy = 2.0 * gl_PointCoord - 1.0;
    float r = dot(cxy, cxy);
    if (r > 1.0) discard; // Creates perfectly circular points
    
    float alpha = vOpacity * (1.0 - pow(r, 4.0)); // Soft edges
    gl_FragColor = vec4(vColor, alpha);
}
`;
```
