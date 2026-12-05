// Offscreen procedural pixel-art rasterizer with paired Diffuse + Emissive buffers,
// selective outlining (sel-out), ordered Bayer dithering, and crisp pixel-art primitives.

import { bayerThreshold, clamp, fbm2D, hash2D, hexToRgba } from '../engine/math.js';

export class PixelCanvas {
  constructor(width, height) {
    this.width = width | 0;
    this.height = height | 0;
    this.data = new Uint8ClampedArray(this.width * this.height * 4);
    this.emissive = new Uint8ClampedArray(this.width * this.height * 4);
  }

  clear() {
    this.data.fill(0);
    this.emissive.fill(0);
  }

  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  setPixel(x, y, rgba, emisRgba = null) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = (y * this.width + x) * 4;
    if (rgba) {
      const a = rgba[3] ?? 255;
      if (a === 255) {
        this.data[i] = rgba[0];
        this.data[i + 1] = rgba[1];
        this.data[i + 2] = rgba[2];
        this.data[i + 3] = 255;
      } else if (a > 0) {
        const sa = a / 255;
        const da = this.data[i + 3] / 255;
        const outA = sa + da * (1 - sa);
        if (outA > 0) {
          this.data[i] = ((rgba[0] * sa + this.data[i] * da * (1 - sa)) / outA) | 0;
          this.data[i + 1] = ((rgba[1] * sa + this.data[i + 1] * da * (1 - sa)) / outA) | 0;
          this.data[i + 2] = ((rgba[2] * sa + this.data[i + 2] * da * (1 - sa)) / outA) | 0;
          this.data[i + 3] = (outA * 255) | 0;
        }
      }
    }
    if (emisRgba) {
      this.emissive[i] = Math.min(255, this.emissive[i] + emisRgba[0]);
      this.emissive[i + 1] = Math.min(255, this.emissive[i + 1] + emisRgba[1]);
      this.emissive[i + 2] = Math.min(255, this.emissive[i + 2] + emisRgba[2]);
      this.emissive[i + 3] = Math.max(this.emissive[i + 3], emisRgba[3] ?? 255);
    }
  }

  setHex(x, y, hex, alpha = 255, emisHex = null, emisStrength = 255) {
    const c = hex ? hexToRgba(hex, alpha) : null;
    const e = emisHex ? hexToRgba(emisHex, emisStrength) : null;
    if (e && emisStrength < 255) {
      const s = emisStrength / 255;
      e[0] = (e[0] * s) | 0;
      e[1] = (e[1] * s) | 0;
      e[2] = (e[2] * s) | 0;
      e[3] = 255;
    }
    this.setPixel(x, y, c, e);
  }

  setEmissive(x, y, rgba) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = (y * this.width + x) * 4;
    this.emissive[i] = rgba[0];
    this.emissive[i + 1] = rgba[1];
    this.emissive[i + 2] = rgba[2];
    this.emissive[i + 3] = rgba[3] ?? 255;
  }

  getAlpha(x, y) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return 0;
    return this.data[(y * this.width + x) * 4 + 3];
  }

  fillRect(x, y, w, h, rgba, emis = null) {
    const x0 = Math.max(0, x | 0);
    const y0 = Math.max(0, y | 0);
    const x1 = Math.min(this.width, (x + w) | 0);
    const y1 = Math.min(this.height, (y + h) | 0);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        this.setPixel(px, py, rgba, emis);
      }
    }
  }

  fillDitherRect(x, y, w, h, rgbaA, rgbaB, ratio = 0.5) {
    const x0 = Math.max(0, x | 0);
    const y0 = Math.max(0, y | 0);
    const x1 = Math.min(this.width, (x + w) | 0);
    const y1 = Math.min(this.height, (y + h) | 0);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const useB = ratio > bayerThreshold(px, py);
        this.setPixel(px, py, useB ? rgbaB : rgbaA);
      }
    }
  }

  drawLine(x0, y0, x1, y1, rgba, emis = null, thickness = 1) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    const r = Math.floor(thickness / 2);
    while (true) {
      if (thickness <= 1) {
        this.setPixel(x0, y0, rgba, emis);
      } else {
        for (let oy = -r; oy <= r; oy++) {
          for (let ox = -r; ox <= r; ox++) {
            if (ox * ox + oy * oy <= r * r + 0.5) {
              this.setPixel(x0 + ox, y0 + oy, rgba, emis);
            }
          }
        }
      }
      if (x0 === x1 && y0 === y1) break;
      const e2 = err * 2;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }

  fillEllipse(cx, cy, rx, ry, rgba, emis = null) {
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + ry));
    const invRx2 = 1 / Math.max(0.25, rx * rx);
    const invRy2 = 1 / Math.max(0.25, ry * ry);
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        if (dx * dx * invRx2 + dy * dy * invRy2 <= 1.0) {
          this.setPixel(x, y, rgba, emis);
        }
      }
    }
  }

  drawRing(cx, cy, rOuter, rInner, ramp, seed = 11, emis = null) {
    const x0 = Math.max(0, Math.floor(cx - rOuter - 1));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + rOuter + 1));
    const y0 = Math.max(0, Math.floor(cy - rOuter - 1));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + rOuter + 1));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const d = Math.hypot(dx, dy);
        if (d <= rOuter && d >= rInner) {
          const light = clamp((-dx * 0.45 - dy * 0.75) / Math.max(1, rOuter) * 0.5 + 0.55, 0, 1);
          const n = (hash2D(x, y, seed) - 0.5) * 0.14;
          const idx = clamp(Math.floor((light + n) * (ramp.length - 1) + 0.5), 1, ramp.length - 1);
          this.setPixel(x, y, ramp[idx], emis);
        }
      }
    }
  }

  fillPolygon(pts, rgba, emis = null) {
    if (pts.length < 3) return;
    let minY = this.height, maxY = 0;
    for (const [, y] of pts) {
      if (y < minY) minY = Math.floor(y);
      if (y > maxY) maxY = Math.ceil(y);
    }
    minY = Math.max(0, minY);
    maxY = Math.min(this.height - 1, maxY);
    for (let y = minY; y <= maxY; y++) {
      const xs = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if ((yi <= y && yj > y) || (yj <= y && yi > y)) {
          xs.push(xi + ((y - yi) / (yj - yi)) * (xj - xi));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k < xs.length - 1; k += 2) {
        const xStart = Math.max(0, Math.floor(xs[k]));
        const xEnd = Math.min(this.width - 1, Math.ceil(xs[k + 1]));
        for (let x = xStart; x <= xEnd; x++) {
          this.setPixel(x, y, rgba, emis);
        }
      }
    }
  }

  // Organic foliage / moss / rock pixel-cluster filler shaded from top-left light
  fillCluster(cx, cy, rx, ry, ramp, seed = 42, lightDir = [-0.5, -0.85]) {
    const x0 = Math.max(0, Math.floor(cx - rx - 2));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + rx + 2));
    const y0 = Math.max(0, Math.floor(cy - ry - 2));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + ry + 2));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nx = (x - cx) / Math.max(1, rx);
        const ny = (y - cy) / Math.max(1, ry);
        const wobble = (fbm2D(x * 0.22, y * 0.22, seed, 2) - 0.5) * 0.55;
        const dist = Math.hypot(nx, ny) + wobble;
        if (dist <= 1.0) {
          const lit = clamp(0.55 + (nx * lightDir[0] + ny * lightDir[1]) * 0.55 + (fbm2D(x * 0.35, y * 0.35, seed + 71, 2) - 0.5) * 0.35, 0, 1);
          const dither = (bayerThreshold(x, y) - 0.5) * 0.22;
          const idx = clamp(Math.floor((lit + dither) * (ramp.length - 1) + 0.5), 1, ramp.length - 1);
          this.setPixel(x, y, ramp[idx]);
        }
      }
    }
  }

  // Crisp selective pixel-art outline around opaque pixels inside sub-region
  applyOutline(outlineRgba, x0 = 0, y0 = 0, w = this.width, h = this.height, softTopRgba = null) {
    const x1 = Math.min(this.width, x0 + w);
    const y1 = Math.min(this.height, y0 + h);
    const copy = new Uint8Array(w * h);
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        copy[(y - y0) * w + (x - x0)] = this.getAlpha(x, y) > 120 ? 1 : 0;
      }
    }
    const has = (x, y) => {
      if (x < x0 || y < y0 || x >= x1 || y >= y1) return 0;
      return copy[(y - y0) * w + (x - x0)];
    };
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        if (has(x, y)) continue;
        const nL = has(x - 1, y);
        const nR = has(x + 1, y);
        const nU = has(x, y - 1);
        const nD = has(x, y + 1);
        if (nL || nR || nU || nD) {
          const col = (softTopRgba && nD && !nU && !nL && !nR) ? softTopRgba : outlineRgba;
          this.setPixel(x, y, col);
        }
      }
    }
  }

  // Blit another PixelCanvas onto this canvas (supports horizontal flip)
  blit(src, dstX, dstY, flipX = false) {
    const dx0 = dstX | 0;
    const dy0 = dstY | 0;
    for (let sy = 0; sy < src.height; sy++) {
      const ty = dy0 + sy;
      if (ty < 0 || ty >= this.height) continue;
      for (let sx = 0; sx < src.width; sx++) {
        const tx = dx0 + (flipX ? src.width - 1 - sx : sx);
        if (tx < 0 || tx >= this.width) continue;
        const si = (sy * src.width + sx) * 4;
        const sa = src.data[si + 3];
        if (sa > 0) {
          this.setPixel(
            tx,
            ty,
            [src.data[si], src.data[si + 1], src.data[si + 2], sa],
            src.emissive[si + 3] > 0
              ? [src.emissive[si], src.emissive[si + 1], src.emissive[si + 2], src.emissive[si + 3]]
              : null
          );
        } else if (src.emissive[si + 3] > 0) {
          this.setEmissive(tx, ty, [
            src.emissive[si], src.emissive[si + 1], src.emissive[si + 2], src.emissive[si + 3]
          ]);
        }
      }
    }
  }
}
