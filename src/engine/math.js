// Deterministic PRNG, 2D noise, Bayer ordered dithering, and math utilities for FRACTURE.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2D(ix, iy, seed = 1337) {
  let h = (Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function approach(val, target, maxDelta) {
  if (val < target) return Math.min(val + maxDelta, target);
  if (val > target) return Math.max(val - maxDelta, target);
  return target;
}

export function easeOutQuart(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u * u;
}

export function easeOutCubic(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

export function easeInOutQuad(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

export function valueNoise2D(x, y, seed = 1337, periodX = 0, periodY = 0) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);

  const wx0 = periodX > 0 ? ((ix % periodX) + periodX) % periodX : ix;
  const wx1 = periodX > 0 ? (((ix + 1) % periodX) + periodX) % periodX : ix + 1;
  const wy0 = periodY > 0 ? ((iy % periodY) + periodY) % periodY : iy;
  const wy1 = periodY > 0 ? (((iy + 1) % periodY) + periodY) % periodY : iy + 1;

  const a = hash2D(wx0, wy0, seed);
  const b = hash2D(wx1, wy0, seed);
  const c = hash2D(wx0, wy1, seed);
  const d = hash2D(wx1, wy1, seed);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

export function fbm2D(x, y, seed = 1337, octaves = 3, periodX = 0, periodY = 0) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise2D(x * freq, y * freq, seed + i * 97, periodX * freq, periodY * freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

// 4x4 Bayer ordered dithering matrix normalized to [0, 1)
export const BAYER_4X4 = [
   0 / 16,  8 / 16,  2 / 16, 10 / 16,
  12 / 16,  4 / 16, 14 / 16,  6 / 16,
   3 / 16, 11 / 16,  1 / 16,  9 / 16,
  15 / 16,  7 / 16, 13 / 16,  5 / 16,
];

export function bayerThreshold(x, y) {
  return BAYER_4X4[((y & 3) << 2) | (x & 3)];
}

export function aabbOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function distSq(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return dx * dx + dy * dy;
}

export function hexToRgba(hex, alpha = 255) {
  const clean = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, alpha];
}

export function hexToFloat3(hex) {
  const clean = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
