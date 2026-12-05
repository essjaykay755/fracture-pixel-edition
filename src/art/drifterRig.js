// Procedural Articulated Pixel-Art Rig & Pose Rasterizer for "The Drifter"
// Reconstructed faithfully from locked design reference REF-02:
// - Pointed ochre-ivory hood/mantle, shadowed face, glowing cyan eye
// - Dark charcoal fitted tunic, cross leather belt, teal sash, ivory limb wraps
// - Glowing right-forearm fractured crystal gauntlet (reacts to active reality!)
// - Real-time 6-node Verlet dual-ribbon scarf (dusty teal outer + burnt amber lining)

import { hexToRgba } from '../engine/math.js';
import { PALETTE, rampRGBA } from './palettes.js';
import { PixelCanvas } from './pixelCanvas.js';

const D = {
  out:   hexToRgba(PALETTE.drifter.outline),
  hood:  rampRGBA(PALETTE.drifter.hood),
  teal:  rampRGBA(PALETTE.drifter.scarfTeal),
  amber: rampRGBA(PALETTE.drifter.scarfAmber),
  tunic: rampRGBA(PALETTE.drifter.tunic),
  wrap:  rampRGBA(PALETTE.drifter.wraps),
  skin:  rampRGBA(PALETTE.drifter.skin),
  eye:   hexToRgba(PALETTE.drifter.eye),
  gaunA: hexToRgba(PALETTE.drifter.gauntletA),
  gaunC: hexToRgba(PALETTE.drifter.gauntletC),
  white: [255, 252, 235, 255],
};

function drawLimb(pc, x0, y0, x1, y1, colBase, colHi, wrapEnd = false) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = Math.round(x0 + dx * t);
    const py = Math.round(y0 + dy * t);
    const useWrap = wrapEnd && t > 0.48;
    const c = useWrap ? (i % 2 === 0 ? D.wrap[3] : D.wrap[2]) : (i % 2 === 0 ? colHi : colBase);
    pc.setPixel(px, py, c);
    pc.setPixel(px + 1, py, useWrap ? D.wrap[1] : colBase);
  }
}

function drawGauntlet(pc, x, y, reality, glowing = true) {
  const main = reality === 0 ? D.gaunA : D.gaunC;
  const sec  = reality === 0 ? D.gaunC : D.gaunA;
  const emis = glowing ? [main[0], main[1], main[2], 235] : null;
  pc.fillRect(x - 1, y - 1, 4, 4, D.tunic[3]);
  pc.setPixel(x, y, D.white, emis);
  pc.setPixel(x + 1, y, main, emis);
  pc.setPixel(x, y + 1, sec, [sec[0], sec[1], sec[2], 200]);
  pc.setPixel(x + 1, y + 1, main, emis);
  pc.setPixel(x - 1, y, main, emis);
}

// Rasterize one crisp 32x36 frame of The Drifter facing RIGHT
function buildDrifterPose(pose, reality = 0) {
  const pc = new PixelCanvas(32, 36);
  const cx = 15;
  const baseY = 33; // feet ground line

  const leanX = pose.leanX || 0;
  const bodyY = baseY - 16 + (pose.bodyDy || 0);
  const headX = cx + leanX + (pose.headDx || 0);
  const headY = bodyY - 8 + (pose.headDy || 0);

  // Back arm (behind torso)
  const bArmX = cx + leanX + (pose.bArmX ?? -4);
  const bArmY = bodyY + 4 + (pose.bArmY ?? 2);
  drawLimb(pc, cx + leanX - 1, bodyY + 1, bArmX, bArmY, D.tunic[1], D.tunic[2], true);

  // Back leg
  const bFootX = cx + (pose.bFootX ?? -3);
  const bFootY = baseY + (pose.bFootY ?? 0);
  const bKneeX = Math.round((cx + leanX * 0.5 + bFootX) * 0.5 + (pose.bKneeDx ?? 1));
  const bKneeY = Math.round((bodyY + 8 + bFootY) * 0.5);
  drawLimb(pc, cx + leanX - 1, bodyY + 8, bKneeX, bKneeY, D.tunic[1], D.tunic[2], false);
  drawLimb(pc, bKneeX, bKneeY, bFootX, bFootY, D.tunic[1], D.tunic[2], true);

  // Inner amber cloak tail behind waist
  pc.fillPolygon([
    [cx + leanX - 4, bodyY + 2],
    [cx + leanX - 7 - (pose.cloakFlare || 0), bodyY + 12],
    [cx + leanX - 2, bodyY + 11],
  ], D.amber[2]);
  pc.drawLine(cx + leanX - 4, bodyY + 3, cx + leanX - 6 - (pose.cloakFlare || 0), bodyY + 11, D.amber[3]);

  // Front leg
  const fFootX = cx + (pose.fFootX ?? 3);
  const fFootY = baseY + (pose.fFootY ?? 0);
  const fKneeX = Math.round((cx + leanX * 0.5 + fFootX) * 0.5 + (pose.fKneeDx ?? 2));
  const fKneeY = Math.round((bodyY + 8 + fFootY) * 0.5);
  drawLimb(pc, cx + leanX + 1, bodyY + 8, fKneeX, fKneeY, D.tunic[2], D.tunic[3], false);
  drawLimb(pc, fKneeX, fKneeY, fFootX, fFootY, D.tunic[2], D.tunic[3], true);

  // Fitted dark charcoal torso tunic
  pc.fillRect(cx + leanX - 3, bodyY, 7, 9, D.tunic[2]);
  pc.fillRect(cx + leanX - 2, bodyY + 1, 5, 7, D.tunic[3]);
  // Diagonal leather cross-chest strap + waist belt
  pc.drawLine(cx + leanX - 2, bodyY + 1, cx + leanX + 3, bodyY + 6, D.hood[1]);
  pc.fillRect(cx + leanX - 3, bodyY + 7, 7, 2, D.hood[1]);
  pc.setPixel(cx + leanX + 1, bodyY + 7, D.amber[3]); // belt buckle
  // Hanging teal waist tabard
  pc.fillRect(cx + leanX - 1, bodyY + 9, 4, 5, D.teal[2]);
  pc.fillRect(cx + leanX, bodyY + 9, 2, 4, D.teal[3]);

  // Shoulder mantle / cowl collar (ochre-ivory + teal scarf neck wrap)
  pc.fillRect(cx + leanX - 4, bodyY - 1, 9, 3, D.hood[3]);
  pc.fillRect(cx + leanX - 3, bodyY - 2, 7, 2, D.hood[4]);
  pc.fillRect(cx + leanX - 3, bodyY + 1, 7, 2, D.teal[3]);
  pc.setPixel(cx + leanX + 2, bodyY + 1, D.teal[4]);

  // Pointed weathered ochre-ivory hood (iconic silhouette from REF-02!)
  pc.fillPolygon([
    [headX - 5, headY + 3],
    [headX - 2, headY - 3],
    [headX + 2, headY - 3],
    [headX + 5, headY + 1],
    [headX + 4, headY + 6],
    [headX - 4, headY + 6],
  ], D.hood[2]);
  // Lit upper-front ridge of hood
  pc.drawLine(headX - 2, headY - 2, headX + 3, headY - 1, D.hood[4]);
  pc.drawLine(headX - 3, headY, headX + 4, headY + 1, D.hood[3]);
  // Hood trailing point at back
  pc.setPixel(headX - 5, headY + 1, D.hood[2]);
  pc.setPixel(headX - 6, headY + 2, D.hood[1]);
  // Shadowed face interior
  pc.fillRect(headX, headY + 1, 4, 4, D.tunic[0]);
  pc.setPixel(headX + 2, headY + 4, D.skin[1]);
  // Luminous cyan eye!
  pc.setPixel(headX + 3, headY + 2, D.eye, [90, 235, 255, 220]);
  pc.setPixel(headX + 2, headY + 2, [215, 252, 255, 255], [90, 235, 255, 200]);

  // Front arm with the Fractured Dimensional Gauntlet!
  const fArmX = cx + leanX + (pose.fArmX ?? 4);
  const fArmY = bodyY + 3 + (pose.fArmY ?? 2);
  drawLimb(pc, cx + leanX + 1, bodyY + 1, fArmX, fArmY, D.tunic[2], D.tunic[3], false);
  drawGauntlet(pc, fArmX, fArmY, reality, true);

  // Optional Reality Shift halo burst around raised gauntlet
  if (pose.shiftBurst) {
    const c1 = reality === 0 ? D.gaunA : D.gaunC;
    const c2 = reality === 0 ? D.gaunC : D.gaunA;
    for (let a = 0; a < 8; a++) {
      const ang = a * (Math.PI / 4);
      const rx = Math.round(fArmX + Math.cos(ang) * 4);
      const ry = Math.round(fArmY + Math.sin(ang) * 4);
      pc.setPixel(rx, ry, a % 2 === 0 ? c1 : c2, [c1[0], c1[1], c1[2], 240]);
    }
    pc.setPixel(fArmX, fArmY - 2, D.white, [255, 250, 220, 255]);
  }

  // Crisp selective dark outline around entire Drifter silhouette
  pc.applyOutline(D.out, 0, 0, 32, 36);
  return pc;
}

export const DRIFTER_POSES = {
  idle_0:     { bodyDy: 0,  headDy: 0,  fFootX: 3,  bFootX: -3, fArmX: 4,  fArmY: 3,  bArmX: -4, bArmY: 3, cloakFlare: 0 },
  idle_1:     { bodyDy: 1,  headDy: 1,  fFootX: 3,  bFootX: -3, fArmX: 4,  fArmY: 4,  bArmX: -4, bArmY: 4, cloakFlare: 1 },
  run_0:      { leanX: 2,   bodyDy: -1, fFootX: 6,  fFootY: -1, bFootX: -6, bFootY: -2, fKneeDx: 2, bKneeDx: -1, fArmX: -3, fArmY: 2, bArmX: 6,  bArmY: 1, cloakFlare: 3 },
  run_1:      { leanX: 2,   bodyDy: 1,  fFootX: 2,  fFootY: 0,  bFootX: -2, bFootY: -3, fKneeDx: 3, bKneeDx: 0,  fArmX: 2,  fArmY: 3, bArmX: -2, bArmY: 2, cloakFlare: 2 },
  run_2:      { leanX: 2,   bodyDy: -1, fFootX: -5, fFootY: -2, bFootX: 6,  bFootY: -1, fKneeDx: -1, bKneeDx: 2, fArmX: 6,  fArmY: 1, bArmX: -4, bArmY: 2, cloakFlare: 4 },
  run_3:      { leanX: 2,   bodyDy: 1,  fFootX: -1, fFootY: -2, bFootX: 2,  bFootY: 0,  fKneeDx: 0, bKneeDx: 2,  fArmX: 1,  fArmY: 3, bArmX: 1,  bArmY: 2, cloakFlare: 2 },
  jump_up:    { leanX: 1,   bodyDy: -2, fFootX: 4,  fFootY: -5, bFootX: -3, bFootY: -1, fKneeDx: 3, fArmX: 4, fArmY: -1, bArmX: -4, bArmY: 2, cloakFlare: 2 },
  jump_apex:  { leanX: 1,   bodyDy: -1, fFootX: 3,  fFootY: -4, bFootX: -4, bFootY: -3, fArmX: 5, fArmY: 1, bArmX: -5, bArmY: 1, cloakFlare: 3 },
  fall:       { leanX: 0,   bodyDy: -1, fFootX: 2,  fFootY: -1, bFootX: -4, bFootY: -4, fArmX: 5, fArmY: -2, bArmX: -5, bArmY: -2, cloakFlare: 4 },
  land:       { leanX: 2,   bodyDy: 4,  headDy: 1,  fFootX: 5,  bFootX: -4, fKneeDx: 3, fArmX: 5, fArmY: 5, bArmX: -4, bArmY: 4, cloakFlare: 2 },
  wall_slide: { leanX: -1,  bodyDy: 0,  fFootX: 4,  fFootY: -3, bFootX: 1,  bFootY: -1, fArmX: 5, fArmY: -3, bArmX: -4, bArmY: 2, cloakFlare: 2 },
  dash:       { leanX: 4,   bodyDy: 2,  fFootX: -7, fFootY: -2, bFootX: -2, bFootY: -4, fArmX: 7, fArmY: 0, bArmX: -6, bArmY: 1, cloakFlare: 6 },
  attack_1:   { leanX: 3,   bodyDy: 1,  fFootX: 6,  bFootX: -5, fArmX: 9,  fArmY: 1, bArmX: -5, bArmY: 2, cloakFlare: 4 },
  attack_2:   { leanX: 2,   bodyDy: 0,  fFootX: 5,  bFootX: -5, fArmX: 8,  fArmY: -2, bArmX: -5, bArmY: 3, cloakFlare: 3 },
  attack_3:   { leanX: 4,   bodyDy: 2,  fFootX: 7,  bFootX: -6, fArmX: 10, fArmY: 0, bArmX: -6, bArmY: 1, cloakFlare: 5, shiftBurst: true },
  attack_up:  { leanX: 0,   bodyDy: -1, fFootX: 4,  bFootX: -4, fArmX: 3,  fArmY: -9, bArmX: -4, bArmY: 3, cloakFlare: 2 },
  attack_down:{ leanX: 1,   bodyDy: -1, fFootX: 2,  fFootY: -3, bFootX: -3, bFootY: -4, fArmX: 3, fArmY: 9, bArmX: -4, bArmY: -1, cloakFlare: 3 },
  shift_cast: { leanX: 0,   bodyDy: -1, fFootX: 3,  bFootX: -3, fArmX: 6,  fArmY: -6, bArmX: -4, bArmY: 2, cloakFlare: 3, shiftBurst: true },
  hurt:       { leanX: -3,  bodyDy: 1,  fFootX: 4,  bFootX: -5, fArmX: -2, fArmY: -3, bArmX: -5, bArmY: 0, cloakFlare: 4 },
};

export function generateDrifterAtlasSprites(atlas, alloc) {
  const sprites = {};
  for (let reality = 0; reality <= 1; reality++) {
    const prefix = reality === 0 ? 'drifter_v_' : 'drifter_h_';
    for (const [name, pose] of Object.entries(DRIFTER_POSES)) {
      const pc = buildDrifterPose(pose, reality);
      const slot = alloc(32, 36);
      atlas.blit(pc, slot.x, slot.y);
      sprites[prefix + name] = slot;
    }
  }

  // Generate 3 crisp Dimensional Blade crescent slash arc sprites (36x28 each, Verdant amber-cyan & Hollow cyan-violet)
  for (let reality = 0; reality <= 1; reality++) {
    const cCore = [255, 252, 238, 255];
    const cMid  = reality === 0 ? D.gaunA : D.gaunC;
    const cEdge = reality === 0 ? D.gaunC : [178, 86, 255, 255];
    for (let variant = 0; variant < 3; variant++) {
      const pc = new PixelCanvas(36, 28);
      const r = variant === 2 ? 15 : 12;
      const startA = variant === 1 ? -1.4 : -1.1;
      const endA   = variant === 1 ? 1.15 : 1.35;
      for (let py = 0; py < 28; py++) {
        for (let px = 0; px < 36; px++) {
          const dx = px - 8;
          const dy = py - 14;
          const dist = Math.hypot(dx, dy);
          const ang = Math.atan2(dy, dx);
          if (ang >= startA && ang <= endA) {
            const t = (ang - startA) / (endA - startA);
            const thick = (variant === 2 ? 5.2 : 3.8) * Math.sin(t * Math.PI);
            const delta = Math.abs(dist - r);
            if (delta < thick) {
              const col = delta < thick * 0.35 ? cCore : delta < thick * 0.7 ? cMid : cEdge;
              const alpha = Math.round(255 * (1 - (delta / thick) * 0.35));
              pc.setPixel(px, py, [col[0], col[1], col[2], alpha], [col[0], col[1], col[2], 245]);
            }
          }
        }
      }
      const slot = alloc(36, 28);
      atlas.blit(pc, slot.x, slot.y);
      sprites[`slash_${reality}_${variant}`] = slot;
    }
  }

  return sprites;
}

// 6-node Verlet dual-ribbon scarf simulated at 60Hz & rendered cleanly as crisp pixel-snapped quads
export class DrifterScarf {
  constructor() {
    this.nodes = [];
    for (let i = 0; i < 6; i++) {
      this.nodes.push({ x: 0, y: 0, px: 0, py: 0 });
    }
    this.initialized = false;
  }

  reset(x, y) {
    for (let i = 0; i < this.nodes.length; i++) {
      this.nodes[i].x = x - i * 3;
      this.nodes[i].y = y + i * 0.6;
      this.nodes[i].px = this.nodes[i].x;
      this.nodes[i].py = this.nodes[i].y;
    }
    this.initialized = true;
  }

  update(anchorX, anchorY, facing, windX, time) {
    if (!this.initialized) this.reset(anchorX, anchorY);
    this.nodes[0].x = anchorX;
    this.nodes[0].y = anchorY;

    for (let i = 1; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      const vx = (n.x - n.px) * 0.84;
      const vy = (n.y - n.py) * 0.84;
      n.px = n.x;
      n.py = n.y;
      const flutter = Math.sin(time * 9.5 + i * 1.15) * 0.28;
      n.x += vx + (-facing * 0.55 + windX * 0.012);
      n.y += vy + 0.16 + flutter;
    }

    // Distance constraints (3.2px per segment -> ~16px lush scarf tail)
    const segLen = 3.2;
    for (let iter = 0; iter < 3; iter++) {
      this.nodes[0].x = anchorX;
      this.nodes[0].y = anchorY;
      for (let i = 1; i < this.nodes.length; i++) {
        const a = this.nodes[i - 1];
        const b = this.nodes[i];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const diff = (d - segLen) / d;
        b.x -= dx * diff;
        b.y -= dy * diff;
      }
    }
  }
}
