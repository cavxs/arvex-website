// Particle Shaders (Lagrangian)

export const computePositionShader = `
uniform float u_dt;

void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    vec4 tmpPos = texture2D(texturePosition, uv);
    vec4 tmpVel = texture2D(textureVelocity, uv);

    vec3 pos = tmpPos.xyz;
    vec3 vel = tmpVel.xyz;
    
    pos += vel * u_dt;

    gl_FragColor = vec4(pos, 1.0);
}
`;

export const computeVelocityShader = `
uniform float u_dt;
uniform vec3 u_mouse;
uniform float u_scatterProgress;
uniform float u_morphProgress;
uniform float u_time;
uniform float u_floorY;
uniform float u_isFluid;
uniform float u_containerWidth;
uniform float u_picSpring;
uniform float u_gravity;
uniform float u_mouseRadius;
uniform float u_mouseForce;
uniform float u_maxSpeed;
uniform float u_springDamping;
uniform float u_breakdownAxis;

uniform sampler2D u_targetShape;
uniform sampler2D u_targetShape2;
uniform sampler2D u_randoms;
uniform sampler2D u_gridVelocity; // The solved fluid grid

void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    vec4 tmpPos = texture2D(texturePosition, uv);
    vec4 tmpVel = texture2D(textureVelocity, uv);
    vec4 rand = texture2D(u_randoms, uv);

    vec3 pos = tmpPos.xyz;
    vec3 vel = tmpVel.xyz;
    vec3 shape1Pos = texture2D(u_targetShape, uv).xyz;
    vec3 shape2Pos = texture2D(u_targetShape2, uv).xyz;
    
    // Directional Progressive Breakdown:
    // Left-to-Right (X axis for Hero -> Works) vs Top-to-Bottom (Y axis for Contact -> Face)
    float xNormalized = clamp((shape1Pos.x + 4.0) / 8.0, 0.0, 1.0);
    float yNormalized = clamp((0.8 - shape1Pos.y) / 1.6, 0.0, 1.0);
    float axisNormalized = mix(xNormalized, yNormalized, u_breakdownAxis);

    // Immediate progressive release without any threshold deadzone
    float localProgress = smoothstep(axisNormalized * 0.7 - 0.02, axisNormalized * 0.7 + 0.32, u_morphProgress);
    float crumbleFront = 1.0 - abs(localProgress * 2.0 - 1.0);
    
    vec3 burstOffset = mix(
        vec3((rand.r - 0.5) * 4.0, (rand.g - 0.2) * 4.0, (rand.b - 0.5) * 4.0) * crumbleFront,
        vec3((rand.r - 0.5) * 0.5, rand.g * 0.6, (rand.b - 0.5) * 0.5) * crumbleFront,
        u_breakdownAxis
    );
    
    vec3 targetPos = mix(shape1Pos, shape2Pos, localProgress) + burstOffset;

    // SWIRLING STARDUST STREAM (Gentle organic stream without explosive dispersion)
    float theta = rand.g * 6.2831853; // Azimuth 0 to 2PI
    float phi = (rand.b - 0.5) * 2.0; // Elevation
    float streamIntensity = u_scatterProgress;
    
    // Smooth, gentle stardust stream flowing upward towards face
    float streamTime = u_time * 1.5 + rand.r * 6.28;
    vec3 stardustSwirl = vec3(
        sin(theta + streamTime * 0.6) * (0.3 + rand.b * 0.4) * streamIntensity,
        (cos(streamTime * 0.8 + phi) * 0.25 + 0.35) * (0.4 + rand.r * 0.5) * streamIntensity,
        cos(theta + streamTime * 0.6) * (0.3 + rand.g * 0.4) * streamIntensity
    );
    
    vec3 scatterOffset = stardustSwirl;
    
    float phase = u_time * 1.5 + rand.b;
    vec3 waveOffset = mix(vec3(sin(phase)*0.015, sin(phase+1.5)*0.012, sin(phase+3.0)*0.02), vec3(0.0), u_isFluid);
    
    vec3 finalTarget = targetPos + scatterOffset + waveOffset;
    float currentDamping = u_springDamping > 0.0 ? u_springDamping : 8.5;
    vec3 morphForces = (finalTarget - pos) * 52.0 + (-vel * currentDamping); 

    // MOUSE
    vec2 mDiff2D = pos.xy - u_mouse.xy;
    float mDistSq = dot(mDiff2D, mDiff2D);
    vec3 mouseForce = vec3(0.0);
    
    // Mix between gentle shape mouse interactions and aggressive fluid mouse interactions
    float currentRadius = mix(0.45, u_mouseRadius, u_isFluid);
    float currentForce = mix(1.0, u_mouseForce, u_isFluid);
    
    if (mDistSq < (currentRadius * currentRadius) && mDistSq > 0.0001) {
        float mDist = sqrt(mDistSq);
        float forceVal = ((currentRadius - mDist) / currentRadius);
        mouseForce = vec3((mDiff2D / mDist) * forceVal * 180.0 * currentForce, (rand.r - 0.5) * 2.0 * forceVal * 80.0 * currentForce);
    }
    
    morphForces += mouseForce;

    // FLUID FORCES (PIC/FLIP blend)
    vec3 fluidForces = vec3(0.0);
    if (u_isFluid > 0.5) {
        // Map world pos (-containerWidth to +containerWidth) to Grid UV (0.0 to 1.0)
        vec2 gridUv = vec2(
            (pos.x / (u_containerWidth * 2.0)) + 0.5,
            (pos.y - u_floorY) / (u_containerWidth * 2.0)
        );
        
        vec2 gridVel = vec2(0.0);
        if (gridUv.x >= 0.0 && gridUv.x <= 1.0 && gridUv.y >= 0.0 && gridUv.y <= 1.0) {
            gridVel = texture2D(u_gridVelocity, gridUv).xy;
        }

        // Apply grid velocity + Gravity
        // In PIC, particles strictly follow the grid
        vec2 picForce = (gridVel - vel.xy) * u_picSpring; // Spring towards grid vel
        fluidForces.xy = picForce;
        fluidForces.y -= u_gravity; // Gravity
        fluidForces += mouseForce * 2.0;
        
        // Z-axis relaxation
        fluidForces.z = -pos.z * 400.0 - vel.z * 30.0 + (rand.g - 0.5) * 5.0;

        // Boundaries
        if (pos.y < u_floorY) {
            fluidForces.y += (u_floorY - pos.y) * 5000.0; 
            fluidForces.x -= vel.x * 25.0;
        }
        if (pos.x < -u_containerWidth) {
            fluidForces.x += (-u_containerWidth - pos.x) * 5000.0;
        } else if (pos.x > u_containerWidth) {
            fluidForces.x += (u_containerWidth - pos.x) * 5000.0;
        }
    }

    vec3 force = mix(morphForces, fluidForces, u_isFluid);
    vel += force * u_dt;
    
    float maxSpeed = mix(14.0, u_maxSpeed, u_isFluid);
    float speed = length(vel);
    if (speed > maxSpeed) {
        vel = (vel / speed) * maxSpeed;
    }

    gl_FragColor = vec4(vel, 1.0);
}
`;

// -----------------------------------------
// Grid Shaders (Eulerian)
// -----------------------------------------

export const fullscreenVert = `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
}
`;

export const splatVert = `
uniform sampler2D tPositions;
uniform sampler2D tVelocities;
uniform float u_containerWidth;
uniform float u_floorY;
varying vec2 vVel;

void main() {
    // position.xy holds the particle texture UV coordinates
    vec4 pos = texture2D(tPositions, position.xy);
    vec4 vel = texture2D(tVelocities, position.xy);
    
    // Map to grid 0-1
    vec2 gridUv = vec2(
        (pos.x / (u_containerWidth * 2.0)) + 0.5,
        (pos.y - u_floorY) / (u_containerWidth * 2.0)
    );
    
    // Map to clip space -1 to 1
    vec2 clipPos = gridUv * 2.0 - 1.0;
    
    gl_Position = vec4(clipPos, 0.0, 1.0);
    gl_PointSize = 4.0;
    
    vVel = vel.xy;
}
`;

export const splatFrag = `
varying vec2 vVel;
void main() {
    vec2 cxy = 2.0 * gl_PointCoord - 1.0;
    float r = dot(cxy, cxy);
    if (r > 1.0) discard;
    
    float weight = 1.0 - r; // Smooth falloff
    
    // Output vx * weight, vy * weight, weight
    gl_FragColor = vec4(vVel * weight, weight, 1.0);
}
`;

export const normalizeFrag = `
uniform sampler2D tSplat;
varying vec2 vUv;
void main() {
    vec4 data = texture2D(tSplat, vUv);
    vec2 vel = vec2(0.0);
    if (data.b > 0.0001) {
        vel = data.xy / data.b; // Average velocity
    }
    gl_FragColor = vec4(vel, 0.0, 1.0);
}
`;

export const divergenceFrag = `
uniform sampler2D tVelocity;
uniform sampler2D tSplat;
uniform vec2 u_texelSize;
uniform float u_targetDensity;
uniform float u_pressureMultiplier;
varying vec2 vUv;
void main() {
    float L = texture2D(tVelocity, vUv - vec2(u_texelSize.x, 0.0)).x;
    float R = texture2D(tVelocity, vUv + vec2(u_texelSize.x, 0.0)).x;
    float B = texture2D(tVelocity, vUv - vec2(0.0, u_texelSize.y)).y;
    float T = texture2D(tVelocity, vUv + vec2(0.0, u_texelSize.y)).y;
    
    float div = 0.5 * (R - L + T - B);
    
    // Density constraint to push particles apart when they clump!
    float weight = texture2D(tSplat, vUv).b;
    if (weight > u_targetDensity) {
        div -= (weight - u_targetDensity) * u_pressureMultiplier;
    }
    
    gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
}
`;

export const jacobiFrag = `
uniform sampler2D tPressure;
uniform sampler2D tDivergence;
uniform vec2 u_texelSize;
varying vec2 vUv;
void main() {
    float L = texture2D(tPressure, vUv - vec2(u_texelSize.x, 0.0)).x;
    float R = texture2D(tPressure, vUv + vec2(u_texelSize.x, 0.0)).x;
    float B = texture2D(tPressure, vUv - vec2(0.0, u_texelSize.y)).x;
    float T = texture2D(tPressure, vUv + vec2(0.0, u_texelSize.y)).x;
    
    float div = texture2D(tDivergence, vUv).x;
    
    float p = (L + R + B + T - div) * 0.25;
    gl_FragColor = vec4(p, 0.0, 0.0, 1.0);
}
`;

export const subtractFrag = `
uniform sampler2D tVelocity;
uniform sampler2D tPressure;
uniform vec2 u_texelSize;
varying vec2 vUv;
void main() {
    float L = texture2D(tPressure, vUv - vec2(u_texelSize.x, 0.0)).x;
    float R = texture2D(tPressure, vUv + vec2(u_texelSize.x, 0.0)).x;
    float B = texture2D(tPressure, vUv - vec2(0.0, u_texelSize.y)).x;
    float T = texture2D(tPressure, vUv + vec2(0.0, u_texelSize.y)).x;
    
    vec2 vel = texture2D(tVelocity, vUv).xy;
    vel.x -= 0.5 * (R - L);
    vel.y -= 0.5 * (T - B);
    
    gl_FragColor = vec4(vel, 0.0, 1.0);
}
`;

// -----------------------------------------
// Rendering Shaders (Unchanged)
// -----------------------------------------

export const particleVertexShader = `
uniform sampler2D texturePosition;
uniform float u_particleSize;
uniform vec3 u_color;
uniform float u_scatterProgress;
uniform float u_opacity;
uniform float u_splitY;
uniform float u_darkProgress;

varying vec3 vColor;
varying float vAlpha;

void main() {
    vec4 texPos = texture2D(texturePosition, uv);
    vec3 pos = texPos.xyz;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    gl_PointSize = (u_particleSize * 800.0) / max(-mvPosition.z, 0.1);

    // Screen-space NDC Y (-1.0 at bottom of screen to +1.0 at top of screen)
    float ndcY = gl_Position.y / gl_Position.w;

    // Determine if particle is in a dark section (black background) or light section (white background):
    float isDarkSection = 0.0;
    if (u_splitY > -1.9) {
        // Footer is visible on screen: calculate per-particle screen cutoff relative to footer top
        isDarkSection = smoothstep(u_splitY - 0.02, u_splitY + 0.02, ndcY);
    } else {
        // Footer is offscreen: follow darkProgress (0.0 = white Hero, 1.0 = dark Hero/Works/Team)
        isDarkSection = u_darkProgress;
    }

    // In dark section = WHITE (#ffffff), In light section = BLACK (#0a0a0c)
    vec3 dynamicColor = mix(vec3(0.04, 0.04, 0.05), vec3(1.0, 1.0, 1.0), isDarkSection);

    vColor = mix(dynamicColor, vec3(0.1), u_scatterProgress);
    vAlpha = mix(u_opacity, 0.4 * u_opacity, u_scatterProgress);
}
`;

export const particleFragmentShader = `
varying vec3 vColor;
varying float vAlpha;

void main() {
    vec2 circCoord = gl_PointCoord - vec2(0.5);
    float distSq = dot(circCoord, circCoord);
    if (distSq > 0.25) discard;
    
    float alpha = smoothstep(0.5, 0.05, sqrt(distSq)) * vAlpha;
    gl_FragColor = vec4(vColor, alpha);
}
`;
