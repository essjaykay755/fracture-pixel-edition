// All GLSL 300 es shaders for FRACTURE's native WebGL 2 Multi-Pass Pipeline:
// 1. Procedural Parallax Sky, Mountains & Architectural Skyline (MRT)
// 2. Batched Pixel-Art Sprite & Tile MRT Shader (Diffuse + Emissive)
// 3. Occluder Seed Packer (RGBA8 lossless 320x180 coordinates)
// 4. Jump Flood Algorithm (JFA) 2D SDF Step Shader
// 5. Dynamic 2D Occluded Lighting, Pixel-Dithered Shadows, Light Shafts & Subtle Bloom
// 6. Signature FRACTURE WAVE + Echo Sight + Convergence + Title Split Compositor
// 7. Crisp Pixel-Perfect Present Shader

export const FULLSCREEN_VS = `#version 300 es
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// 1. Procedural Multi-Layer Parallax Sky, Mountains, Regional Silhouettes, Clouds & Lightning
export const SKY_FS = `#version 300 es
precision highp float;
in vec2 vUv;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oEmissive;

uniform vec2 uResolution;
uniform vec2 uCamPos;
uniform float uTime;
uniform int uReality;       // 0 = Verdant, 1 = Hollow
uniform int uRegion;        // 0=Obs, 1=Canopy, 2=Aqueduct, 3=City, 4=Core
uniform vec3 uSkyTop;
uniform vec3 uSkyMid;
uniform vec3 uSkyLow;
uniform vec3 uMtnFar;
uniform vec3 uMtnMid;
uniform vec3 uMtnNear;
uniform float uLightning;   // 0..1 flash intensity in Hollow

float hash1(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float noise1(float x) {
  float i = floor(x);
  float f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(hash1(i), hash1(i + 1.0), f);
}

float bayer4(vec2 p) {
  int x = int(mod(p.x, 4.0));
  int y = int(mod(p.y, 4.0));
  int idx = y * 4 + x;
  const float m[16] = float[16](
    0.0, 8.0, 2.0, 10.0,
    12.0, 4.0, 14.0, 6.0,
    3.0, 11.0, 1.0, 9.0,
    15.0, 7.0, 13.0, 5.0
  );
  return m[idx] / 16.0;
}

// Mountain ridge height in normalized screen Y (0 = bottom, 1 = top)
float mountainRidge(float x, float scale, float baseH, float amp, float seed) {
  float n = noise1(x * scale + seed) * 0.6
          + noise1(x * scale * 2.1 + seed * 1.7) * 0.28
          + noise1(x * scale * 4.5 + seed * 3.1) * 0.12;
  return baseH + (n - 0.5) * amp;
}

void main() {
  // Snap to logical 640x360 pixel grid
  vec2 pix = floor(vUv * uResolution);
  float yUp = pix.y / uResolution.y; // 0 = bottom, 1 = top in WebGL FBO!
  float xNorm = pix.x / uResolution.x;
  float b = bayer4(pix);

  // Quantized Bayer-dithered sky gradient (authentic pixel-art atmospheric sky!)
  float gradT = clamp(1.0 - yUp, 0.0, 1.0);
  float bandT = floor((gradT * 7.0) + (b - 0.5) * 0.75) / 7.0;
  vec3 sky = bandT < 0.5
    ? mix(uSkyTop, uSkyMid, bandT * 2.0)
    : mix(uSkyMid, uSkyLow, (bandT - 0.5) * 2.0);
  vec3 emis = vec3(0.0);

  // Celestial disk (warm sun in Verdant; fractured violet eclipse moon in Hollow)
  vec2 sunPos = vec2(0.52, 0.76);
  vec2 dSun = (vec2(xNorm, yUp) - sunPos) * vec2(uResolution.x / uResolution.y, 1.0);
  float sunR = length(dSun);
  if (uReality == 0) {
    if (sunR < 0.10) {
      sky = mix(sky, vec3(1.0, 0.96, 0.80), 0.85);
      emis += vec3(0.55, 0.45, 0.20);
    } else if (sunR < 0.24) {
      float halo = smoothstep(0.24, 0.10, sunR);
      if (halo > b * 0.85) sky = mix(sky, vec3(1.0, 0.91, 0.65), 0.28);
    }
    // Soft pixel-stepped warm clouds
    float cx = (pix.x + uCamPos.x * 0.04 + uTime * 3.0) * 0.014;
    float cBand = noise1(cx) * 0.55 + noise1(cx * 2.3 + 9.0) * 0.35;
    if (yUp > 0.56 && yUp < 0.78 && abs(yUp - (0.64 + cBand * 0.10)) < 0.032 * cBand) {
      sky = mix(sky, vec3(1.0, 0.96, 0.85), 0.45);
    }
  } else {
    // Fractured Hollow Eclipse & drifting storm cloud bands
    if (sunR < 0.085) {
      float crack = abs(dSun.x - sin(dSun.y * 42.0) * 0.015);
      if (crack < 0.010) {
        sky = vec3(0.75, 0.96, 1.0);
        emis += vec3(0.45, 0.85, 1.0);
      } else {
        sky = vec3(0.14, 0.11, 0.26);
      }
    } else if (sunR < 0.125) {
      float rim = smoothstep(0.125, 0.085, sunR);
      if (rim > b * 0.65) {
        sky = mix(sky, vec3(0.65, 0.38, 0.98), 0.65);
        emis += vec3(0.28, 0.14, 0.48) * rim;
      }
    }
    // Distant twinkling stars & dimensional fractures in high sky
    float starH = hash1(floor(pix.x * 0.5) * 131.7 + floor(pix.y * 0.5) * 53.1);
    if (yUp > 0.55 && starH > 0.9965) {
      float tw = 0.55 + 0.45 * sin(uTime * 3.0 + starH * 50.0);
      sky += vec3(0.55, 0.72, 1.0) * tw;
      emis += vec3(0.25, 0.40, 0.65) * tw;
    }
    // Forked cyan/violet storm lightning bolt during lightning pulse!
    if (uLightning > 0.05) {
      float boltCenter = 0.25 + 0.55 * hash1(floor(uTime * 0.4));
      float jag = (noise1(yUp * 18.0 + floor(uTime * 2.0) * 7.0) - 0.5) * 0.09;
      float dBolt = abs(xNorm - (boltCenter + jag));
      if (dBolt < 0.0045 && yUp > 0.28) {
        sky = mix(sky, vec3(0.82, 0.98, 1.0), uLightning);
        emis += vec3(0.55, 0.92, 1.0) * uLightning;
      } else {
        sky += vec3(0.18, 0.24, 0.40) * uLightning * 0.45;
      }
    }
  }

  // Layer 1: Distant Mountain Silhouettes (0.10x parallax)
  float wxFar = pix.x + uCamPos.x * 0.10;
  float hFar = mountainRidge(wxFar, 0.0065, 0.46, 0.24, 13.0);
  if (yUp < hFar) {
    sky = uMtnFar;
    if (yUp > hFar - 0.015) sky *= 1.10; // sunlit / storm-lit ridge rim!
  }

  // Layer 2: Midground Mountain & Regional Architectural Silhouettes (0.22x parallax)
  float wxMid = pix.x + uCamPos.x * 0.22;
  float hMid = mountainRidge(wxMid, 0.0095, 0.34, 0.19, 41.0);
  // Regional architectural skyline silhouettes carved into Layer 2!
  if (uRegion == 0) {
    // Distant Observatory Domes & Arches
    float cell = mod(wxMid, 160.0);
    float dome = (cell > 45.0 && cell < 105.0) ? (0.36 + sqrt(max(0.0, 1.0 - pow((cell - 75.0) / 30.0, 2.0))) * 0.14) : 0.0;
    if (uReality == 1 && cell > 68.0 && cell < 82.0) dome *= 0.72; // shattered dome in Hollow!
    hMid = max(hMid, dome);
  } else if (uRegion == 1) {
    // Colossal Canopy Tree Trunks rising into the mist
    float cell = mod(wxMid, 96.0);
    if (cell > 34.0 && cell < 56.0) hMid = max(hMid, 0.92);
  } else if (uRegion == 2) {
    // Distant Monumental Aqueduct Arcade Arches
    float cell = mod(wxMid, 64.0);
    float archTop = 0.50;
    if (uReality == 1 && mod(floor(wxMid / 64.0), 3.0) == 1.0) archTop = 0.34;
    if (yUp < archTop && yUp > 0.22) {
      float dx = (cell - 32.0) / 20.0;
      float dy = (yUp - 0.28) / 0.16;
      if (cell < 12.0 || cell > 52.0 || yUp > 0.43 || (dx * dx + dy * dy > 1.0 && yUp > 0.28)) {
        hMid = max(hMid, archTop);
      }
    }
  } else if (uRegion == 3) {
    // Soaring City of Echoes Spires & Glowing Windows!
    float colId = floor(wxMid / 44.0);
    float cell = mod(wxMid, 44.0);
    float spireH = 0.44 + hash1(colId * 17.3) * 0.34;
    if (uReality == 1 && hash1(colId * 29.1) > 0.55) spireH *= 0.65; // sheared towers in Hollow
    if (cell > 5.0 && cell < 36.0 && yUp < spireH) {
      sky = uMtnMid;
      // Glowing lancet windows in distant City towers!
      if (mod(cell, 10.0) > 3.0 && mod(cell, 10.0) < 7.0 && mod(pix.y, 16.0) > 4.0 && mod(pix.y, 16.0) < 12.0 && yUp < spireH - 0.06) {
        if (uReality == 0) {
          sky = vec3(0.98, 0.80, 0.42);
          emis += vec3(0.45, 0.32, 0.10);
        } else if (hash1(colId + floor(pix.y / 16.0)) > 0.65) {
          sky = vec3(0.55, 0.28, 0.88);
          emis += vec3(0.28, 0.12, 0.55);
        }
      }
      hMid = -1.0; // already shaded tower
    }
  } else if (uRegion == 4) {
    // Fracture Core colossal floating monolith rings in background
    vec2 center = vec2(0.5, 0.52);
    float ringD = length((vec2(xNorm, yUp) - center) * vec2(1.77, 1.0));
    if (abs(ringD - 0.36) < 0.025 || abs(ringD - 0.24) < 0.018) {
      sky = mix(uMtnMid, uReality == 0 ? vec3(0.85, 0.68, 0.32) : vec3(0.68, 0.28, 0.92), 0.55);
      emis += (uReality == 0 ? vec3(0.25, 0.18, 0.06) : vec3(0.32, 0.12, 0.45));
    }
  }

  if (hMid > 0.0 && yUp < hMid) {
    sky = uMtnMid;
  }

  // Layer 3: Near Forest / Ruin Horizon Silhouette (0.38x parallax)
  float wxNear = pix.x + uCamPos.x * 0.38;
  float hNear = mountainRidge(wxNear, 0.018, 0.20, 0.13, 91.0);
  if (yUp < hNear) {
    sky = uMtnNear;
  }

  // Subtle atmospheric mist at bottom abyss (golden mist in Verdant, violet abyss fog in Hollow)
  float mist = smoothstep(0.22, 0.0, yUp);
  vec3 mistCol = uReality == 0 ? vec3(0.36, 0.55, 0.48) : vec3(0.34, 0.22, 0.52);
  if (mist * 0.45 > b * 0.55) {
    sky = mix(sky, mistCol, 0.35);
  }

  oColor = vec4(sky, 1.0);
  oEmissive = vec4(emis, 1.0);
}
`;

// 2. Batched Sprite & Tile MRT Shader (Diffuse + Emissive)
export const SPRITE_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aUv;
layout(location = 2) in vec4 aColor;
layout(location = 3) in vec2 aFlags; // x = flashWhite (0..1), y = emissiveBoost

uniform vec2 uResolution;
uniform vec2 uCamOffset;

out vec2 vUv;
out vec4 vColor;
out vec2 vFlags;

void main() {
  // Snap camera offset cleanly so sprites lock to logical pixel grid
  vec2 p = aPos - floor(uCamOffset);
  vec2 ndc = (p / uResolution) * 2.0 - 1.0;
  ndc.y = -ndc.y; // Top-left origin (0,0) -> top of screen!
  gl_Position = vec4(ndc, 0.0, 1.0);
  vUv = aUv;
  vColor = aColor;
  vFlags = aFlags;
}
`;

export const SPRITE_MRT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in vec4 vColor;
in vec2 vFlags;

uniform sampler2D uDiffuseAtlas;
uniform sampler2D uEmissiveAtlas;

layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oEmissive;

void main() {
  vec4 diff = texture(uDiffuseAtlas, vUv);
  vec4 emis = texture(uEmissiveAtlas, vUv);
  float alpha = diff.a * vColor.a;
  if (alpha < 0.02 && emis.a * vColor.a < 0.02) discard;

  vec3 col = diff.rgb * vColor.rgb;
  col = mix(col, vec3(1.0, 0.98, 0.92), vFlags.x);
  vec3 eOut = emis.rgb * (emis.a * vColor.a) + col * (vFlags.y * alpha);

  oColor = vec4(col, alpha);
  oEmissive = vec4(eOut, max(alpha, emis.a * vColor.a));
}
`;

// 3. Occluder Seed Pass (writes exact pixel coordinate into RGBA8 at 320x180)
export const OCCLUDER_SEED_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in vec4 vColor;
in vec2 vFlags;
out vec4 oSeed;

void main() {
  // gl_FragCoord.xy is in [0.5 .. 319.5] x [0.5 .. 179.5]
  float x = floor(gl_FragCoord.x);
  float y = floor(gl_FragCoord.y);
  float xLo = mod(x, 256.0) / 255.0;
  float xHi = floor(x / 256.0) / 255.0;
  float yLo = y / 255.0;
  oSeed = vec4(xLo, xHi, yLo, 1.0);
}
`;

// 4. Jump Flood Algorithm (JFA) Step Pass on RGBA8 lossless seed map (320x180)
export const JFA_STEP_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oSeed;

uniform sampler2D uPrev;
uniform vec2 uTexSize; // (320.0, 180.0)
uniform float uStep;

vec2 decodeSeed(vec4 s) {
  float x = floor(s.r * 255.0 + 0.5) + floor(s.g * 255.0 + 0.5) * 256.0;
  float y = floor(s.b * 255.0 + 0.5);
  return vec2(x, y);
}

void main() {
  vec2 selfPos = floor(gl_FragCoord.xy);
  vec4 best = vec4(0.0);
  float bestDistSq = 1e12;

  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      vec2 sampleCoord = selfPos + vec2(float(dx), float(dy)) * uStep;
      if (sampleCoord.x < 0.0 || sampleCoord.y < 0.0 || sampleCoord.x >= uTexSize.x || sampleCoord.y >= uTexSize.y) continue;
      vec4 s = texture(uPrev, (sampleCoord + 0.5) / uTexSize);
      if (s.a > 0.5) {
        vec2 seedPos = decodeSeed(s);
        vec2 d = seedPos - selfPos;
        float d2 = dot(d, d);
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          best = s;
        }
      }
    }
  }
  oSeed = best;
}
`;

// 5. Dynamic 2D Occluded Lighting, Pixel-Dithered Shadows, Volumetric Light Shafts & Pixel Bloom
export const LIGHTING_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oLit;

uniform sampler2D uColorTex;
uniform sampler2D uEmissiveTex;
uniform sampler2D uSdfTex;     // 320x180 JFA nearest-seed map
uniform vec2 uResolution;      // (640, 360)
uniform vec2 uSdfSize;         // (320, 180)
uniform vec3 uAmbient;
uniform vec3 uDirColor;
uniform int uReality;
uniform float uTime;
uniform int uShadowSteps;      // 10 = High, 6 = Med, 0 = Low
uniform int uLightCount;
uniform vec4 uLightPosRad[12]; // xy = screen pos (top-left origin), z = radius, w = castShadow (0/1)
uniform vec4 uLightColInt[12]; // rgb = color, a = intensity

float bayer4(vec2 p) {
  int x = int(mod(p.x, 4.0));
  int y = int(mod(p.y, 4.0));
  int idx = y * 4 + x;
  const float m[16] = float[16](
    0.0, 8.0, 2.0, 10.0,
    12.0, 4.0, 14.0, 6.0,
    3.0, 11.0, 1.0, 9.0,
    15.0, 7.0, 13.0, 5.0
  );
  return m[idx] / 16.0;
}

float sampleSDF(vec2 sdfPos) {
  if (sdfPos.x < 0.0 || sdfPos.y < 0.0 || sdfPos.x >= uSdfSize.x || sdfPos.y >= uSdfSize.y) return 64.0;
  vec4 s = texture(uSdfTex, (sdfPos + 0.5) / uSdfSize);
  if (s.a < 0.5) return 96.0;
  vec2 seed = vec2(floor(s.r * 255.0 + 0.5) + floor(s.g * 255.0 + 0.5) * 256.0, floor(s.b * 255.0 + 0.5));
  return length(seed - sdfPos);
}

// Raymarch pixel-quantized 2D shadow in 320x180 JFA space (bottom-left FBO coordinates)
float raymarchShadow(vec2 pSdf, vec2 lSdf) {
  if (uShadowSteps <= 0) return 1.0;
  vec2 delta = lSdf - pSdf;
  float totalDist = length(delta);
  if (totalDist < 3.0) return 1.0;
  vec2 dir = delta / totalDist;

  // Don't self-shadow surfaces right inside solid blocks (lets walls receive rim light!)
  float startD = sampleSDF(pSdf);
  float t = startD < 1.0 ? 2.5 : 1.2;
  float vis = 1.0;

  for (int i = 0; i < 10; i++) {
    if (i >= uShadowSteps || t >= totalDist - 1.5) break;
    float d = sampleSDF(pSdf + dir * t);
    if (d < 0.75) {
      return 0.28; // Soft ambient bounce inside shadows so Hollow never goes unreadable pitch-black
    }
    vis = min(vis, clamp(d * 0.52, 0.28, 1.0));
    t += max(d, 1.4);
  }
  return vis;
}

void main() {
  vec2 pix = floor(vUv * uResolution);
  // Convert to top-left logical coordinates matching gameplay sprites & lights
  vec2 screenPos = vec2(pix.x, uResolution.y - 1.0 - pix.y);
  // Snap SDF lookup to quarter-res 4x4 pixel grid (authentic crisp pixel shadows + 5x GPU speedup!)
  vec2 pSdf = floor(vUv * uSdfSize);
  vec2 sdfRatio = uSdfSize / uResolution;

  vec4 base = texture(uColorTex, vUv);
  vec3 emis = texture(uEmissiveTex, vUv).rgb;
  float b = bayer4(pix);

  // 1. Base ambient + gentle directional top-down sky hemisphere fill
  float hemi = mix(0.88, 1.12, vUv.y);
  vec3 lightAcc = uAmbient * hemi;

  // 2. Diagonal Volumetric Atmospheric Light Shafts (Sunbeams in Verdant, Rift/Storm rays in Hollow)
  float shaftCoord = (screenPos.x * 0.72 - screenPos.y * 0.48) * 0.028;
  float shaftWave = sin(shaftCoord) * 0.5 + 0.5;
  float shaftWave2 = sin(shaftCoord * 1.9 + 1.4) * 0.5 + 0.5;
  float shaftRaw = pow(shaftWave * shaftWave2, 2.2) * smoothstep(340.0, 20.0, screenPos.y);
  float skyVis = 1.0;
  if (uShadowSteps > 0) {
    vec2 rayDir = normalize(vec2(-0.48, 0.78));
    float td = 3.5;
    for (int s = 0; s < 4; s++) {
      float sd = sampleSDF(pSdf + rayDir * td);
      if (sd < 0.8) { skyVis = 0.28; break; }
      td += max(sd, 5.5);
    }
  }
  float shaftQ = floor(shaftRaw * skyVis * 5.0 + (b - 0.5) * 0.8) / 5.0;
  float shaftStrength = uReality == 0 ? 0.34 : 0.16;
  lightAcc += uDirColor * shaftQ * shaftStrength;

  // 3. Dynamic Point Lights with Pixel-Dithered Falloff & SDF Shadows (capped to 12 closest lights!)
  for (int i = 0; i < 12; i++) {
    if (i >= uLightCount) break;
    vec4 lr = uLightPosRad[i];
    vec4 lc = uLightColInt[i];
    vec2 diff = screenPos - lr.xy;
    float dist = length(diff);
    if (dist < lr.z) {
      float atten = 1.0 - dist / lr.z;
      atten = atten * atten;
      float shadow = 1.0;
      if (lr.w > 0.5 && dist > 8.0) {
        vec2 lSdf = vec2(lr.x * sdfRatio.x, (uResolution.y - 1.0 - lr.y) * sdfRatio.y);
        shadow = raymarchShadow(pSdf, lSdf);
      }
      float lVal = atten * shadow * lc.a;
      float qVal = floor(lVal * 6.0 + (b - 0.5) * 0.85) / 6.0;
      lightAcc += lc.rgb * max(0.0, qVal);
    }
  }

  // Clamp light energy gently to prevent blown-out whites while preserving crisp contrast
  vec3 litRgb = base.rgb * min(lightAcc, vec3(1.42));

  // 4. Crisp Localized Pixel-Art Emissive Bloom (balanced so boss cores & crystals never clip to white!)
  vec2 pxStep = 1.0 / uResolution;
  vec3 bloom = emis * 0.35;
  bloom += texture(uEmissiveTex, vUv + vec2(pxStep.x * 2.0, 0.0)).rgb * 0.14;
  bloom += texture(uEmissiveTex, vUv - vec2(pxStep.x * 2.0, 0.0)).rgb * 0.14;
  bloom += texture(uEmissiveTex, vUv + vec2(0.0, pxStep.y * 2.0)).rgb * 0.14;
  bloom += texture(uEmissiveTex, vUv - vec2(0.0, pxStep.y * 2.0)).rgb * 0.14;

  vec3 finalCol = litRgb + emis * 0.44 + bloom * 0.24;
  oLit = vec4(clamp(finalCol, 0.0, 1.0), 1.0);
}
`;

// 6. SIGNATURE EFFECT — THE FRACTURE WAVE, ECHO SIGHT, CONVERGENCE & TITLE SPLIT COMPOSITOR!
export const COMPOSITE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oFrag;

uniform sampler2D uVerdantTex;
uniform sampler2D uHollowTex;
uniform vec2 uResolution;      // (640, 360)
uniform float uTime;
uniform int uMode;             // 0=Single, 1=FractureWave, 2=EchoSight, 3=Convergence, 4=TitleSplit, 5=DevSplit
uniform int uActiveReality;    // 0=Verdant, 1=Hollow (target reality during wave)
uniform vec2 uOrigin;          // Player/effect center in top-left pixels
uniform float uWaveRadius;     // Expanding Fracture Wave radius in pixels
uniform float uWaveProgress;   // 0..1
uniform float uEffectRadius;   // Echo Sight or Convergence radius in pixels
uniform float uEffectAlpha;    // 0..1 fade envelope
uniform float uReducedDistort; // 0 = full, 1 = accessibility gentle mode
uniform float uDamagePulse;    // 0..1 low-health / hit crimson vignette
uniform float uCoreSeam;       // 0..1 ambient reality instability in Region V Fracture Core

float hash2(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
    mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float bayer4(vec2 p) {
  int x = int(mod(p.x, 4.0));
  int y = int(mod(p.y, 4.0));
  int idx = y * 4 + x;
  const float m[16] = float[16](
    0.0, 8.0, 2.0, 10.0,
    12.0, 4.0, 14.0, 6.0,
    3.0, 11.0, 1.0, 9.0,
    15.0, 7.0, 13.0, 5.0
  );
  return m[idx] / 16.0;
}

vec2 toUv(vec2 screenPos) {
  vec2 p = clamp(floor(screenPos), vec2(0.0), uResolution - 1.0);
  return vec2((p.x + 0.5) / uResolution.x, 1.0 - (p.y + 0.5) / uResolution.y);
}

void main() {
  vec2 pix = floor(vUv * uResolution);
  vec2 sp = vec2(pix.x, uResolution.y - 1.0 - pix.y); // top-left logical pixel coord
  float b = bayer4(pix);

  vec3 col = vec3(0.0);

  if (uMode == 0) {
    // Fast single-reality pass (+ subtle Region V Fracture Core unstable edge ripples if active)
    col = uActiveReality == 0 ? texture(uVerdantTex, vUv).rgb : texture(uHollowTex, vUv).rgb;
    if (uCoreSeam > 0.01) {
      float tear = sin(sp.x * 0.035 + uTime * 2.2) * 32.0 + sin(sp.y * 0.06 - uTime * 3.1) * 14.0;
      float seamD = abs(sp.x - (320.0 + tear));
      if (seamD < 4.0 * uCoreSeam) {
        vec3 altCol = uActiveReality == 0 ? texture(uHollowTex, vUv).rgb : texture(uVerdantTex, vUv).rgb;
        col = mix(altCol, vec3(0.55, 0.92, 1.0), 0.45);
      }
    }
  } else if (uMode == 1) {
    // =========================================================================
    // SIGNATURE EFFECT: THE FRACTURE WAVE (Faithful to locked REF-03!)
    // Pixel-clustered expanding dimensional wavefront with block shatter,
    // material-difference luminous edge energy, and localized rim glow.
    // =========================================================================
    vec2 cell4 = floor(sp / 4.0) * 4.0; // Stepped 4px pixel-cluster quantization!
    vec2 delta = cell4 - uOrigin;
    float dist = length(delta);
    float ang = atan(delta.y, delta.x);

    // Jagged fractal + angular pixel-stepped wavefront boundary
    float jag = (vnoise(cell4 * 0.045 + uTime * 0.8) - 0.5) * 34.0
              + sin(ang * 7.0 + uWaveProgress * 4.0) * 8.0
              + cos(ang * 13.0 - uWaveProgress * 6.0) * 5.0;
    float signedDist = dist - (uWaveRadius + jag * (1.0 - 0.55 * uReducedDistort));
    float bandWidth = mix(28.0, 12.0, uReducedDistort);
    float inBand = 1.0 - smoothstep(0.0, bandWidth, abs(signedDist));

    // Pixel-quantized tangential + radial cluster shatter displacement around seam!
    vec2 dir = dist > 0.1 ? delta / dist : vec2(1.0, 0.0);
    vec2 perp = vec2(-dir.y, dir.x);
    float nBlock = hash2(floor(sp / 3.0) + floor(uWaveProgress * 20.0));
    float shatterAmp = inBand * inBand * mix(11.0, 3.0, uReducedDistort);
    vec2 disp = floor((dir * (nBlock - 0.4) * shatterAmp + perp * (hash2(cell4) - 0.5) * shatterAmp * 0.7) / 2.0) * 2.0;

    vec2 uvDisp = toUv(sp + disp);
    vec3 colV = texture(uVerdantTex, uvDisp).rgb;
    vec3 colH = texture(uHollowTex, uvDisp).rgb;

    // Inside wavefront = NEW target reality; Outside = PREVIOUS reality
    vec3 insideCol  = uActiveReality == 0 ? colV : colH;
    vec3 outsideCol = uActiveReality == 0 ? colH : colV;

    // Geometry / material structural difference detector!
    float matDiff = length(colV - colH);

    // Stepped crisp pixel transition (with scattered loose 3px pixel fragments right across the seam!)
    float fragThreshold = (nBlock - 0.5) * 14.0 * inBand;
    bool isInside = signedDist + fragThreshold < 0.0;
    col = isInside ? insideCol : outsideCol;

    // Luminous Fracture Seam colors (REF-03: White-hot core -> Electric Cyan -> Violet/Amber rim!)
    vec3 seamCore = vec3(0.98, 0.99, 1.00);
    vec3 seamMid  = uActiveReality == 1 ? vec3(0.36, 0.94, 1.00) : vec3(1.00, 0.80, 0.34);
    vec3 seamOut  = uActiveReality == 1 ? vec3(0.46, 0.28, 0.92) : vec3(0.28, 0.82, 0.78);

    float edgeDist = abs(signedDist);
    if (edgeDist < 3.5) {
      col = mix(col, seamCore, 0.92);
    } else if (edgeDist < 9.5) {
      col = mix(col, seamMid, 0.75 * (1.0 - (edgeDist - 3.5) / 6.0));
    } else if (edgeDist < 19.0) {
      float tOut = 1.0 - (edgeDist - 9.5) / 9.5;
      // Material-difference highlights ignite dramatically where architecture transforms!
      float diffBoost = clamp(matDiff * 1.4, 0.2, 1.0);
      if (tOut * diffBoost > b * 0.75) {
        col = mix(col, seamOut, 0.55 * tOut);
      }
    }

    // Brief localized rim light kissing newly revealed geometry right behind the frontier
    if (signedDist < 0.0 && signedDist > -26.0) {
      float wake = (1.0 + signedDist / 26.0) * matDiff;
      col += seamMid * wake * 0.32 * (1.0 - uWaveProgress * 0.4);
    }
  } else if (uMode == 2) {
    // =========================================================================
    // ECHO SIGHT: Rippling localized distortion aperture revealing Alternate Reality!
    // =========================================================================
    vec3 currCol = uActiveReality == 0 ? texture(uVerdantTex, vUv).rgb : texture(uHollowTex, vUv).rgb;
    vec2 cell = floor(sp / 2.0) * 2.0;
    float d = length(cell - uOrigin);
    float ripple = sin(atan(cell.y - uOrigin.y, cell.x - uOrigin.x) * 8.0 + uTime * 5.0) * 4.5
                 + (vnoise(cell * 0.06 + uTime * 1.5) - 0.5) * 10.0;
    float rad = uEffectRadius * uEffectAlpha + ripple;

    if (d < rad) {
      // Subtle pixel-snapped horizontal scanline shimmer inside Echo lens
      float shift = floor(sin(sp.y * 0.4 + uTime * 12.0) * 1.5);
      vec2 altUv = toUv(sp + vec2(shift, 0.0));
      vec3 altCol = uActiveReality == 0 ? texture(uHollowTex, altUv).rgb : texture(uVerdantTex, altUv).rgb;
      float diff = length(altCol - currCol);
      // Tint alternate view with crisp spectral cyan-lavender clarity so it never confuses active collision!
      vec3 ghostTint = uActiveReality == 0 ? vec3(0.76, 0.90, 1.08) : vec3(1.06, 0.98, 0.80);
      vec3 blended = mix(currCol * 0.35, altCol * ghostTint, 0.82);
      // Highlight hidden platforms/objects that differ from active world!
      if (diff > 0.28) blended += vec3(0.18, 0.42, 0.52) * diff;
      // Subtle pixel scanline texture
      if (mod(sp.y, 2.0) < 1.0) blended *= 0.92;
      col = blended;
      if (d > rad - 3.5) {
        col = mix(col, vec3(0.45, 0.95, 1.0), 0.88);
      }
    } else {
      col = currCol;
    }
  } else if (uMode == 3) {
    // =========================================================================
    // CONVERGENCE: Localized Coexistence Field uniting both Verdant & Hollow!
    // =========================================================================
    vec3 colV = texture(uVerdantTex, vUv).rgb;
    vec3 colH = texture(uHollowTex, vUv).rgb;
    vec3 currCol = uActiveReality == 0 ? colV : colH;
    vec2 cell = floor(sp / 2.0) * 2.0;
    float d = length(cell - uOrigin);
    float ang = atan(cell.y - uOrigin.y, cell.x - uOrigin.x);
    float rad = uEffectRadius * uEffectAlpha + sin(ang * 12.0 - uTime * 6.0) * 3.5;

    if (d < rad) {
      // Interweave both worlds visibly using crisp dithered union + radiant dual aura
      vec3 unified = max(colV * 0.88, colH * 0.92) + (colV + colH) * 0.14;
      float edgeRing = smoothstep(rad - 12.0, rad, d);
      vec3 rimCol = mix(vec3(1.0, 0.82, 0.36), vec3(0.68, 0.38, 1.0), 0.5 + 0.5 * sin(ang * 4.0 + uTime * 5.0));
      col = mix(unified, rimCol, edgeRing * 0.65);
      if (d > rad - 3.0) col = vec3(1.0, 0.96, 0.88);
    } else {
      col = currCol;
    }
  } else if (uMode == 4) {
    // =========================================================================
    // TITLE SCREEN: Animated Undulating Fracture Seam splitting Observatory!
    // =========================================================================
    vec2 cell = floor(sp / 3.0) * 3.0;
    float seamX = uOrigin.x + (cell.y - 180.0) * -0.18
                + sin(cell.y * 0.032 + uTime * 1.4) * 18.0
                + (vnoise(vec2(cell.y * 0.04, uTime * 0.45)) - 0.5) * 26.0;
    float sd = cell.x - seamX;
    vec2 disp = abs(sd) < 16.0 ? vec2(floor((hash2(cell) - 0.5) * 6.0), 0.0) : vec2(0.0);
    vec2 uvD = toUv(sp + disp);
    vec3 colV = texture(uVerdantTex, uvD).rgb;
    vec3 colH = texture(uHollowTex, uvD).rgb;
    col = sd < 0.0 ? colV : colH;

    float ad = abs(sd);
    if (ad < 2.5) {
      col = vec3(1.0, 0.99, 0.95);
    } else if (ad < 7.5) {
      vec3 seamC = sd < 0.0 ? vec3(1.0, 0.82, 0.36) : vec3(0.42, 0.94, 1.0);
      col = mix(col, seamC, 0.82 * (1.0 - (ad - 2.5) / 5.0));
    } else if (ad < 18.0 && (1.0 - (ad - 7.5) / 10.5) > b) {
      col += (sd < 0.0 ? vec3(0.28, 0.20, 0.06) : vec3(0.18, 0.14, 0.38));
    }
  } else if (uMode == 5) {
    // Dev Tool: Clean Side-by-Side Reality Comparison (Verdant left, Hollow right)
    col = sp.x < 320.0 ? texture(uVerdantTex, vUv).rgb : texture(uHollowTex, vUv).rgb;
    if (abs(sp.x - 320.0) < 1.5) col = vec3(0.45, 0.96, 1.0);
  }

  // Subtle restrained atmospheric vignette (never crushes darks)
  vec2 vn = vUv * 2.0 - 1.0;
  float vig = 1.0 - dot(vn, vn) * 0.12;
  col *= vig;

  // Damage flash / low health crimson edge pulse
  if (uDamagePulse > 0.01) {
    float edge = smoothstep(0.45, 1.15, length(vn));
    col = mix(col, vec3(0.88, 0.14, 0.24), edge * uDamagePulse * 0.55);
  }

  oFrag = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

// 7. Crisp Nearest-Neighbor Present Shader (composite 640x360 -> viewport canvas)
export const PRESENT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oOut;
uniform sampler2D uCompositeTex;
void main() {
  oOut = texture(uCompositeTex, vUv);
}
`;
