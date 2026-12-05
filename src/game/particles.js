// Zero-GC Pooled Particle & Living Atmospheric Ecosystem Simulator.
// Runs reality-distinct ambient life (sunlit leaves, fireflies, soaring birds, water mist
// in Verdant vs drifting ash, slanted rain, storm lightning, floating violet embers in Hollow)
// plus Fracture Wave tile-difference pixel-cluster bursts, combat sparks, dust & afterimages.

import { LOGICAL_H, LOGICAL_W, REALITY } from './constants.js';
import { clamp } from '../engine/math.js';

const MAX_PARTICLES = 640;

export class ParticleSystem {
  constructor() {
    this.pool = [];
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.pool.push({
        active: false,
        reality: 2, // 0=Verdant, 1=Hollow, 2=Both
        x: 0, y: 0, vx: 0, vy: 0,
        size: 2,
        life: 0, maxLife: 1,
        r: 1, g: 1, b: 1, a: 1,
        emis: 0,
        gravity: 0,
        drag: 1,
        kind: 'px', // 'px', 'rain', 'leaf', 'firefly', 'bird', 'ghost'
        phase: 0,
      });
    }
    this.cursor = 0;
    this.ambientAccum = 0;
    this.lightningTimer = 4.5;
    this.lightningFlash = 0;
  }

  clear() {
    for (const p of this.pool) p.active = false;
  }

  spawn(cfg) {
    // Ring-buffer allocation (zero heap churn!)
    for (let n = 0; n < 32; n++) {
      const idx = (this.cursor + n) % MAX_PARTICLES;
      if (!this.pool[idx].active || n === 31) {
        this.cursor = (idx + 1) % MAX_PARTICLES;
        const p = this.pool[idx];
        p.active = true;
        p.reality = cfg.reality ?? 2;
        p.x = cfg.x ?? 0;
        p.y = cfg.y ?? 0;
        p.vx = cfg.vx ?? 0;
        p.vy = cfg.vy ?? 0;
        p.size = cfg.size ?? 2;
        p.life = cfg.life ?? 0.5;
        p.maxLife = p.life;
        p.r = cfg.r ?? 1;
        p.g = cfg.g ?? 1;
        p.b = cfg.b ?? 1;
        p.a = cfg.a ?? 1;
        p.emis = cfg.emis ?? 0;
        p.gravity = cfg.gravity ?? 0;
        p.drag = cfg.drag ?? 0.98;
        p.kind = cfg.kind ?? 'px';
        p.phase = Math.random() * Math.PI * 2;
        return p;
      }
    }
    return null;
  }

  emitBurst(x, y, count, opts = {}) {
    for (let i = 0; i < count; i++) {
      const ang = (opts.baseAngle !== undefined)
        ? opts.baseAngle + (Math.random() - 0.5) * (opts.spread ?? 1.2)
        : Math.random() * Math.PI * 2;
      const spd = (opts.minSpd ?? 25) + Math.random() * ((opts.maxSpd ?? 95) - (opts.minSpd ?? 25));
      this.spawn({
        reality: opts.reality ?? 2,
        x: x + (Math.random() - 0.5) * 4,
        y: y + (Math.random() - 0.5) * 4,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + (opts.vyBias ?? 0),
        size: opts.size ?? (Math.random() < 0.4 ? 3 : 2),
        life: (opts.life ?? 0.4) * (0.7 + Math.random() * 0.6),
        r: opts.r ?? 1,
        g: opts.g ?? 0.85,
        b: opts.b ?? 0.4,
        a: 1,
        emis: opts.emis ?? 0.8,
        gravity: opts.gravity ?? 120,
        drag: opts.drag ?? 0.94,
      });
    }
  }

  // Emit pixel-cluster bursts directly from tiles where Verdant & Hollow geometry differs during Fracture Wave!
  emitFractureDiffBursts(room, camX, camY, toReality) {
    const startTx = Math.max(0, Math.floor(camX / 16));
    const endTx = Math.min(room.cols - 1, Math.ceil((camX + LOGICAL_W) / 16));
    const startTy = Math.max(0, Math.floor(camY / 16));
    const endTy = Math.min(room.rows - 1, Math.ceil((camY + LOGICAL_H) / 16));
    let spawned = 0;
    for (let ty = startTy; ty <= endTy && spawned < 90; ty++) {
      for (let tx = startTx; tx <= endTx && spawned < 90; tx++) {
        const idx = ty * room.cols + tx;
        if (room.verdantTiles[idx] !== room.hollowTiles[idx] && Math.random() < 0.28) {
          const isCyan = Math.random() < 0.55;
          this.spawn({
            reality: 2,
            x: tx * 16 + Math.random() * 14,
            y: ty * 16 + Math.random() * 14,
            vx: (Math.random() - 0.5) * 48,
            vy: -18 - Math.random() * 44,
            size: Math.random() < 0.4 ? 4 : 3,
            life: 0.42 + Math.random() * 0.35,
            r: toReality === 1 ? (isCyan ? 0.38 : 0.72) : (isCyan ? 1.0 : 0.45),
            g: toReality === 1 ? (isCyan ? 0.94 : 0.36) : (isCyan ? 0.82 : 0.88),
            b: toReality === 1 ? 1.0 : (isCyan ? 0.36 : 0.55),
            a: 1,
            emis: 0.95,
            gravity: toReality === 1 ? -18 : 65,
            drag: 0.95,
          });
          spawned++;
        }
      }
    }
  }

  update(dt, camX, camY, regionId, activeReality, audio = null, reducedFlash = false) {
    // Hollow intermittent distant storm lightning
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.8);
    }
    this.lightningTimer -= dt;
    if (this.lightningTimer <= 0) {
      this.lightningTimer = 4.5 + Math.random() * 6.5;
      if (activeReality === REALITY.HOLLOW && !reducedFlash) {
        this.lightningFlash = 0.85;
        if (audio) audio.playThunder();
      }
    }

    // Spawn ambient atmospheric life around current camera viewport
    this.ambientAccum += dt;
    while (this.ambientAccum >= 0.055) {
      this.ambientAccum -= 0.055;
      this._spawnAmbient(camX, camY, regionId, activeReality);
    }

    for (const p of this.pool) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      if (p.kind === 'leaf') {
        p.vx += Math.sin(p.life * 4.5 + p.phase) * 14 * dt;
      } else if (p.kind === 'firefly') {
        p.vx += Math.cos(p.life * 3.0 + p.phase) * 20 * dt;
        p.vy += Math.sin(p.life * 4.2 + p.phase) * 20 * dt;
      }
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  _spawnAmbient(camX, camY, regionId, reality) {
    // Always seed lightweight particles for the active reality
    if (reality === REALITY.VERDANT) {
      // Falling golden-green leaves & sunlit dust motes
      if (Math.random() < 0.45) {
        const isLeaf = regionId === 'canopy' || regionId === 'observatory';
        this.spawn({
          reality: 0,
          x: camX + Math.random() * (LOGICAL_W + 40) - 20,
          y: camY - 6,
          vx: 10 + Math.random() * 14,
          vy: isLeaf ? (16 + Math.random() * 18) : (6 + Math.random() * 10),
          size: isLeaf ? 3 : 2,
          life: 4.5 + Math.random() * 2.5,
          r: isLeaf ? 0.52 : 1.0,
          g: isLeaf ? 0.78 : 0.90,
          b: isLeaf ? 0.30 : 0.52,
          a: isLeaf ? 0.92 : 0.65,
          emis: isLeaf ? 0.1 : 0.85,
          kind: isLeaf ? 'leaf' : 'firefly',
          drag: 0.995,
        });
      }
      // Warm amber fireflies hovering near foliage
      if (Math.random() < 0.28) {
        this.spawn({
          reality: 0,
          x: camX + Math.random() * LOGICAL_W,
          y: camY + 60 + Math.random() * (LOGICAL_H - 90),
          vx: (Math.random() - 0.5) * 14,
          vy: (Math.random() - 0.5) * 10,
          size: 2,
          life: 3.0 + Math.random() * 2.0,
          r: 1.0, g: 0.89, b: 0.45, a: 0.95,
          emis: 1.0,
          kind: 'firefly',
          drag: 0.97,
        });
      }
      // Distant silhouetted birds gliding peacefully across sky
      if (Math.random() < 0.03) {
        this.spawn({
          reality: 0,
          x: camX - 10,
          y: camY + 26 + Math.random() * 90,
          vx: 38 + Math.random() * 18,
          vy: (Math.random() - 0.5) * 5,
          size: 3,
          life: 14,
          r: 0.18, g: 0.28, b: 0.25, a: 0.85,
          emis: 0,
          kind: 'bird',
          drag: 1.0,
        });
      }
    } else {
      // Hollow: drifting pale ash flakes + cold slanted rain + rising violet rift motes!
      if (Math.random() < 0.65) {
        this.spawn({
          reality: 1,
          x: camX + Math.random() * (LOGICAL_W + 80),
          y: camY - 8,
          vx: -58 - Math.random() * 25,
          vy: 195 + Math.random() * 65,
          size: 1,
          life: 1.9,
          r: 0.56, g: 0.70, b: 0.92, a: 0.55,
          emis: 0.15,
          kind: 'rain',
          drag: 1.0,
        });
      }
      if (Math.random() < 0.48) {
        this.spawn({
          reality: 1,
          x: camX + Math.random() * LOGICAL_W,
          y: camY + LOGICAL_H + 6,
          vx: -12 + Math.random() * 24,
          vy: -14 - Math.random() * 18,
          size: Math.random() < 0.3 ? 3 : 2,
          life: 4.0 + Math.random() * 2.5,
          r: 0.76, g: 0.78, b: 0.88, a: 0.72,
          emis: 0.12,
          kind: 'leaf',
          drag: 0.995,
        });
      }
      if (Math.random() < 0.25) {
        const cyan = Math.random() < 0.5;
        this.spawn({
          reality: 1,
          x: camX + Math.random() * LOGICAL_W,
          y: camY + 40 + Math.random() * (LOGICAL_H - 60),
          vx: (Math.random() - 0.5) * 10,
          vy: -12 - Math.random() * 14,
          size: 2,
          life: 2.5 + Math.random() * 2.0,
          r: cyan ? 0.36 : 0.78,
          g: cyan ? 0.92 : 0.38,
          b: 1.0,
          a: 0.9,
          emis: 1.0,
          kind: 'firefly',
          drag: 0.98,
        });
      }
    }
  }

  render(batch, pxSlot, reality, time) {
    for (const p of this.pool) {
      if (!p.active) continue;
      if (p.reality !== 2 && p.reality !== reality) continue;
      const lifeRatio = clamp(p.life / p.maxLife, 0, 1);
      const fade = lifeRatio < 0.25 ? lifeRatio * 4 : (lifeRatio > 0.85 ? (1 - lifeRatio) * 6.6 : 1);
      const alpha = p.a * clamp(fade, 0, 1);
      if (p.kind === 'rain') {
        batch.drawRect(pxSlot, p.x, p.y, 1, 7, p.r, p.g, p.b, alpha, p.emis);
        batch.drawRect(pxSlot, p.x - 1, p.y + 4, 1, 5, p.r, p.g, p.b, alpha * 0.7, p.emis);
      } else if (p.kind === 'bird') {
        const flap = Math.sin(time * 9 + p.phase) > 0 ? -1 : 1;
        batch.drawRect(pxSlot, p.x, p.y, 2, 1, p.r, p.g, p.b, alpha);
        batch.drawRect(pxSlot, p.x - 2, p.y + flap, 2, 1, p.r, p.g, p.b, alpha);
        batch.drawRect(pxSlot, p.x + 2, p.y + flap, 2, 1, p.r, p.g, p.b, alpha);
      } else {
        const pulse = p.kind === 'firefly' ? (0.65 + 0.35 * Math.sin(time * 8 + p.phase)) : 1;
        batch.drawRect(pxSlot, p.x, p.y, p.size, p.size, p.r, p.g, p.b, alpha * pulse, p.emis * pulse);
      }
    }
  }
}
