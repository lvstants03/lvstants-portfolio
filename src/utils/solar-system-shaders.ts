import * as THREE from "three";

const GLSL_NOISE_3D = /* glsl */ `
float hash31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float vnoise3d(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);

  float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

  float nx00 = mix(n000, n100, u.x);
  float nx10 = mix(n010, n110, u.x);
  float nx01 = mix(n001, n101, u.x);
  float nx11 = mix(n011, n111, u.x);

  float nxy0 = mix(nx00, nx10, u.y);
  float nxy1 = mix(nx01, nx11, u.y);

  return mix(nxy0, nxy1, u.z);
}

float fbm3d(vec3 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amp * vnoise3d(p);
    p = p * 2.07 + vec3(13.1, 7.7, 5.3);
    amp *= 0.5;
  }
  return value;
}
`;

/**
 * 1. Animated 3D GLSL Solar Photosphere with supergranulation, sunspots, and Eddington limb darkening.
 */
export function createSunPhotosphereMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vLocalPos = normalize(position);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      ${GLSL_NOISE_3D}

      void main() {
        vec3 p = normalize(vLocalPos);
        float t = uTime * 0.14;

        // Domain-warped 3D convection plasma (zero seams, zero polar pinching)
        vec3 q = vec3(
          fbm3d(p * 3.1 + vec3(t, -t * 0.6, t * 0.3)),
          fbm3d(p * 3.1 + vec3(-t * 0.5, t * 0.8, 4.2)),
          fbm3d(p * 3.1 + vec3(2.7, -t * 0.4, -t * 0.7))
        );

        float granules = fbm3d(p * 6.5 + q * 2.1 + vec3(0.0, t * 0.5, 0.0));
        float fineCells = vnoise3d(p * 18.0 + q * 2.6 - vec3(t * 0.9));
        float spotField = fbm3d(p * 2.7 + vec3(5.2, 1.8, -t * 0.15));

        float plasma = clamp(granules * 0.72 + fineCells * 0.28, 0.0, 1.0);

        // Warm Observatory Solar Palette (Champagne Gold -> Incandescent Ivory -> Deep Copper)
        vec3 cSpot = vec3(0.24, 0.09, 0.02);
        vec3 cAmber = vec3(0.71, 0.33, 0.05);
        vec3 cGold = vec3(0.90, 0.72, 0.36);
        vec3 cHot = vec3(1.00, 0.97, 0.88);

        vec3 col = mix(cAmber, cGold, smoothstep(0.24, 0.62, plasma));
        col = mix(col, cHot, smoothstep(0.62, 0.88, plasma));

        // Sparse magnetic sunspots near active latitudes
        float latBand = 1.0 - smoothstep(0.12, 0.68, abs(p.y));
        float sunspot = smoothstep(0.74, 0.84, spotField) * latBand;
        col = mix(col, cSpot, sunspot * 0.75);

        // Physical Eddington limb darkening + subtle chromosphere edge rim
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float NdotV = clamp(dot(N, V), 0.0, 1.0);
        float limb = pow(max(NdotV, 0.0001), 0.55);
        vec3 limbEdge = vec3(0.58, 0.20, 0.05);
        col = mix(limbEdge, col, limb);

        float fresnel = pow(max(1.0 - NdotV, 0.0001), 3.4);
        col += vec3(0.98, 0.80, 0.42) * fresnel * 0.62;

        gl_FragColor = vec4(col * 1.12, 1.0);
      }
    `,
    toneMapped: true,
  });
}

/**
 * 2. BackSide Volumetric Fresnel Chromosphere Plasma Rim around the Sun.
 */
export function createSunChromosphereMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vLocalPos = normalize(position);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      ${GLSL_NOISE_3D}

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        // BackSide shell occluded inside SUN_RADIUS: |dot(N, V)| -> 0 at outer silhouette,
        // peaking near the photosphere limb and tapering smoothly to 0 at the outer mesh cutoff.
        float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float shell = pow(max(clamp(ndv * 2.15, 0.0, 1.0), 0.0001), 2.4);

        float flare = fbm3d(normalize(vLocalPos) * 5.2 + vec3(uTime * 0.22, -uTime * 0.16, uTime * 0.11));
        vec3 col = mix(vec3(0.85, 0.42, 0.08), vec3(1.0, 0.92, 0.68), smoothstep(0.32, 0.78, flare));
        float alpha = shell * (0.48 + 0.52 * flare) * 0.85;

        gl_FragColor = vec4(col, alpha);
      }
    `,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * 3. Camera-facing Dual-Exponential Solar Corona Billboard with Polar Streamers.
 */
export function createSunCoronaMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r >= 1.0) discard;

        float angle = atan(p.y, p.x);
        float streamers =
          0.76 +
          0.14 * sin(angle * 6.0 + uTime * 0.18) +
          0.07 * sin(angle * 13.0 - uTime * 0.27) +
          0.05 * cos(angle * 19.0 + uTime * 0.12);

        // Dual-exponential radial falloff tapering cleanly to 0 before quad edge
        float edgeFade = 1.0 - smoothstep(0.42, 1.0, r);
        float innerGlow = exp(-r * 4.4) * 0.78;
        float outerVeil = exp(-r * 1.95) * 0.34 * streamers;
        float glow = (innerGlow + outerVeil) * edgeFade * uIntensity;

        vec3 coreCol = vec3(1.00, 0.95, 0.78);
        vec3 outerCol = vec3(0.90, 0.72, 0.36);
        vec3 col = mix(outerCol, coreCol, 1.0 - smoothstep(0.08, 0.55, r));

        gl_FragColor = vec4(col * glow, clamp(glow, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * 4. Shared Sun-Aware Rayleigh Fresnel Atmospheric Scattering Shell.
 */
export function createAtmosphereMaterial(options: {
  dayColor: string;
  terminatorColor: string;
  power?: number;
  intensity?: number;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunPos: { value: new THREE.Vector3(0, 0, 0) },
      uDayColor: { value: new THREE.Color(options.dayColor) },
      uTerminatorColor: { value: new THREE.Color(options.terminatorColor) },
      uPower: { value: options.power ?? 3.0 },
      uIntensity: { value: options.intensity ?? 0.8 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunPos;
      uniform vec3 uDayColor;
      uniform vec3 uTerminatorColor;
      uniform float uPower;
      uniform float uIntensity;

      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunPos - vWorldPos);

        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(max(1.0 - ndotv, 0.0001), uPower);

        float ndotl = dot(N, L);
        float sunLit = smoothstep(-0.34, 0.46, ndotl);
        float terminator = exp(-pow(ndotl * 3.1, 2.0));

        vec3 col = mix(uDayColor, uTerminatorColor, terminator * 0.48);
        float alpha = fresnel * mix(0.14, 0.90, sunLit) * uIntensity;

        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * 5. Procedural Saturnian Ring Material with C/B/A/F Bands, Cassini Division, Encke Gap,
 *    and Exact Real-Time Analytical Ray-Sphere Planet Shadow.
 */
export function createPlanetaryRingMaterial(options: {
  innerRadius: number;
  outerRadius: number;
  planetRadius: number;
  accentColor?: string;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uInnerRadius: { value: options.innerRadius },
      uOuterRadius: { value: options.outerRadius },
      uPlanetRadius: { value: options.planetRadius },
      uPlanetCenter: { value: new THREE.Vector3(0, 0, 0) },
      uSunPos: { value: new THREE.Vector3(0, 0, 0) },
      uAccentColor: { value: new THREE.Color(options.accentColor ?? "#6EE7B7") },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uInnerRadius;
      uniform float uOuterRadius;
      uniform float uPlanetRadius;
      uniform vec3 uPlanetCenter;
      uniform vec3 uSunPos;
      uniform vec3 uAccentColor;

      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      void main() {
        float r = length(vLocalPos.xy);
        float t = (r - uInnerRadius) / max(uOuterRadius - uInnerRadius, 0.0001);
        if (t < 0.0 || t > 1.0) discard;

        // Multi-scale procedural ringlet structure
        float ringlets =
          0.54 +
          0.22 * sin(t * 92.0) +
          0.14 * sin(t * 210.0 + 1.3) +
          0.10 * cos(t * 360.0);

        float angle = atan(vLocalPos.y, vLocalPos.x);
        float microShimmer = 0.94 + 0.06 * sin(angle * 12.0 + t * 48.0);

        // Ring zones: C-ring (0..0.18), B-ring (0.18..0.56), Cassini Division (0.56..0.635),
        // A-ring (0.635..0.92) with Encke Gap (0.825..0.848), thin F-ring (0.955..0.982)
        float cRing = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.16, 0.19, t)) * 0.24;
        float bRing = smoothstep(0.17, 0.21, t) * (1.0 - smoothstep(0.545, 0.565, t)) * 0.86;
        float aRing = smoothstep(0.625, 0.65, t) * (1.0 - smoothstep(0.905, 0.93, t)) * 0.64;
        float fRing = smoothstep(0.952, 0.964, t) * (1.0 - smoothstep(0.974, 0.988, t)) * 0.42;

        // Cassini Division & Encke Gap carving
        float cassini = 1.0 - 0.94 * smoothstep(0.555, 0.57, t) * (1.0 - smoothstep(0.62, 0.638, t));
        float encke = 1.0 - 0.92 * smoothstep(0.82, 0.828, t) * (1.0 - smoothstep(0.844, 0.852, t));

        float density = (cRing + bRing + aRing + fRing) * cassini * encke * clamp(ringlets, 0.25, 1.0) * microShimmer;
        if (density < 0.015) discard;

        // Color bands: Champagne Gold ice/dust + subtle Emerald/Jade gas-giant resonance
        vec3 goldBand = vec3(0.91, 0.78, 0.48);
        vec3 ivoryIce = vec3(0.95, 0.92, 0.84);
        vec3 jadeMist = mix(vec3(0.45, 0.76, 0.66), uAccentColor, 0.45);
        float bandMix = 0.5 + 0.5 * sin(t * 28.0 + 0.6);
        vec3 ringColor = mix(goldBand, jadeMist, bandMix * 0.36);
        ringColor = mix(ringColor, ivoryIce, smoothstep(0.24, 0.48, t) * (1.0 - smoothstep(0.48, 0.56, t)) * 0.32);

        // Exact analytical ray-sphere shadow cast by parent planet onto its ring plane
        vec3 L = normalize(uSunPos - vWorldPos);
        vec3 oc = vWorldPos - uPlanetCenter;
        float proj = dot(oc, L);
        float shadow = 1.0;
        if (proj < 0.0) {
          float distSqToAxis = max(dot(oc, oc) - proj * proj, 0.0);
          float distToAxis = sqrt(distSqToAxis);
          shadow = smoothstep(uPlanetRadius * 0.95, uPlanetRadius * 1.045, distToAxis);
        }

        // Subtle phase scattering so sun-facing particles gleam warmly
        vec3 V = normalize(cameraPosition - vWorldPos);
        float forwardScatter = pow(max(dot(-L, V), 0.0001), 3.0) * 0.25;
        float litFactor = mix(0.075, 1.0 + forwardScatter, shadow);

        gl_FragColor = vec4(ringColor * litFactor, clamp(density * 0.92, 0.0, 0.94));
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

/**
 * 6. Circular Airy-Disk Twinkling Starfield Shader (eliminates square WebGL points).
 */
export function createStarfieldMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;

      uniform float uTime;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vColor = color;
        vTwinkle = 0.78 + 0.22 * sin(uTime * 1.35 + aPhase);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (260.0 / max(-mvPosition.z, 1.0)), 1.2, 7.5);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p);
        if (d > 0.5) discard;

        // Crisp circular Airy-disk star core + faint halo
        float core = exp(-d * d * 28.0);
        float halo = exp(-d * d * 7.0) * 0.42;
        float alpha = clamp((core + halo) * vTwinkle, 0.0, 1.0);

        gl_FragColor = vec4(vColor * (1.0 + core * 0.5), alpha);
      }
    `,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * 7. Patch MeshStandardMaterial so emissiveMap city lights glow strictly on the night hemisphere
 *    relative to uNightSunPos. Verified against Three.js 0.188.0 standard shader chunks.
 */
export function applyNightLightsShader(
  material: THREE.MeshStandardMaterial,
  sunPos: THREE.Vector3 = new THREE.Vector3(0, 0, 0)
): { uNightSunPos: { value: THREE.Vector3 } } {
  const uniforms = {
    uNightSunPos: { value: sunPos.clone() },
  };
  material.userData.nightLightsUniforms = uniforms;
  material.customProgramCacheKey = () => "solar-night-lights-v1";

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNightSunPos = uniforms.uNightSunPos;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vNightWorldPos;
        varying vec3 vNightWorldNormal;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec4 nightWp = modelMatrix * vec4( transformed, 1.0 );
        vNightWorldPos = nightWp.xyz;
        vNightWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform vec3 uNightSunPos;
        varying vec3 vNightWorldPos;
        varying vec3 vNightWorldNormal;`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        vec3 nightSunDir = normalize( uNightSunPos - vNightWorldPos );
        float nightNdotL = dot( normalize( vNightWorldNormal ), nightSunDir );
        float nightMask = 1.0 - smoothstep( -0.22, 0.16, nightNdotL );
        totalEmissiveRadiance *= nightMask;`
      );
  };

  material.needsUpdate = true;
  return uniforms;
}
