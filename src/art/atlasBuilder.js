// Master Runtime Procedural Texture Atlas Builder (2048 x 2048 Diffuse + Emissive).
// Generates ALL tiles, monumental architectural props, flora, machinery, shrines,
// mechanisms, characters, enemies, bosses, UI glyphs, and crisp 5x7 pixel font purely in code.

import { clamp, hash2D, hexToRgba } from '../engine/math.js';
import { PALETTE, rampRGBA } from './palettes.js';
import { PixelCanvas } from './pixelCanvas.js';
import { generateAllMaterialTiles } from './materials.js';
import { generateDrifterAtlasSprites } from './drifterRig.js';
import { generateEntityAtlasSprites } from './entitySprites.js';

const V = {
  out:   hexToRgba(PALETTE.verdant.outline),
  sand:  rampRGBA(PALETTE.verdant.sandstone),
  brick: rampRGBA(PALETTE.verdant.brick),
  moss:  rampRGBA(PALETTE.verdant.moss),
  wood:  rampRGBA(PALETTE.verdant.wood),
  brass: rampRGBA(PALETTE.verdant.brass),
  turq:  rampRGBA(PALETTE.verdant.turquoise),
  foli:  rampRGBA(PALETTE.verdant.foliage),
  eGold: [255, 212, 92, 235],
  eTurq: [84, 235, 220, 225],
};

const H = {
  out:   hexToRgba(PALETTE.hollow.outline),
  stone: rampRGBA(PALETTE.hollow.stone),
  ash:   rampRGBA(PALETTE.hollow.ash),
  petr:  rampRGBA(PALETTE.hollow.petrified),
  metal: rampRGBA(PALETTE.hollow.metal),
  crysV: rampRGBA(PALETTE.hollow.crystalV),
  crysC: rampRGBA(PALETTE.hollow.crystalC),
  crim:  rampRGBA(PALETTE.hollow.crimson),
  white: [250, 252, 255, 255],
  eCyan: [92, 238, 255, 240],
  eVio:  [185, 86, 255, 235],
  eCrim: [255, 76, 130, 235],
};

// Crisp 5x7 uppercase + digits + punctuation pixel bitmap font
const FONT_5X7 = {
  ' ': ['00000','00000','00000','00000','00000','00000','00000'],
  'A': ['01110','10001','10001','11111','10001','10001','10001'],
  'B': ['11110','10001','10001','11110','10001','10001','11110'],
  'C': ['01111','10000','10000','10000','10000','10000','01111'],
  'D': ['11110','10001','10001','10001','10001','10001','11110'],
  'E': ['11111','10000','10000','11110','10000','10000','11111'],
  'F': ['11111','10000','10000','11110','10000','10000','10000'],
  'G': ['01111','10000','10000','10111','10001','10001','01110'],
  'H': ['10001','10001','10001','11111','10001','10001','10001'],
  'I': ['01110','00100','00100','00100','00100','00100','01110'],
  'J': ['00111','00010','00010','00010','10010','10010','01100'],
  'K': ['10001','10010','10100','11000','10100','10010','10001'],
  'L': ['10000','10000','10000','10000','10000','10000','11111'],
  'M': ['10001','11011','10101','10101','10001','10001','10001'],
  'N': ['10001','11001','10101','10011','10001','10001','10001'],
  'O': ['01110','10001','10001','10001','10001','10001','01110'],
  'P': ['11110','10001','10001','11110','10000','10000','10000'],
  'Q': ['01110','10001','10001','10001','10101','10010','01101'],
  'R': ['11110','10001','10001','11110','10100','10010','10001'],
  'S': ['01111','10000','10000','01110','00001','00001','11110'],
  'T': ['11111','00100','00100','00100','00100','00100','00100'],
  'U': ['10001','10001','10001','10001','10001','10001','01110'],
  'V': ['10001','10001','10001','10001','10001','01010','00100'],
  'W': ['10001','10001','10001','10101','10101','11011','10001'],
  'X': ['10001','10001','01010','00100','01010','10001','10001'],
  'Y': ['10001','10001','01010','00100','00100','00100','00100'],
  'Z': ['11111','00001','00010','00100','01000','10000','11111'],
  '0': ['01110','10011','10101','10101','11001','10001','01110'],
  '1': ['00100','01100','00100','00100','00100','00100','01110'],
  '2': ['01110','10001','00001','00110','01000','10000','11111'],
  '3': ['11110','00001','00001','01110','00001','00001','11110'],
  '4': ['00010','00110','01010','10010','11111','00010','00010'],
  '5': ['11111','10000','11110','00001','00001','10001','01110'],
  '6': ['01110','10000','11110','10001','10001','10001','01110'],
  '7': ['11111','00001','00010','00100','01000','01000','01000'],
  '8': ['01110','10001','10001','01110','10001','10001','01110'],
  '9': ['01110','10001','10001','01111','00001','00010','01100'],
  '-': ['00000','00000','00000','11111','00000','00000','00000'],
  ':': ['00000','00100','00100','00000','00100','00100','00000'],
  '.': ['00000','00000','00000','00000','00000','01100','01100'],
  ',': ['00000','00000','00000','00000','00100','00100','01000'],
  '!': ['00100','00100','00100','00100','00100','00000','00100'],
  '?': ['01110','10001','00010','00100','00100','00000','00100'],
  '/': ['00001','00010','00010','00100','01000','01000','10000'],
  '(': ['00010','00100','01000','01000','01000','00100','00010'],
  ')': ['01000','00100','00010','00010','00010','00100','01000'],
  '[': ['01110','01000','01000','01000','01000','01000','01110'],
  ']': ['01110','00010','00010','00010','00010','00010','01110'],
  '+': ['00000','00100','00100','11111','00100','00100','00000'],
  '%': ['11001','11010','00100','00100','01011','10011','00000'],
  '\'':['00100','00100','00000','00000','00000','00000','00000'],
  '"': ['01010','01010','00000','00000','00000','00000','00000'],
  '&': ['01100','10010','01100','10101','10010','10010','01101'],
  '_': ['00000','00000','00000','00000','00000','00000','11111'],
  '<': ['00010','00100','01000','10000','01000','00100','00010'],
  '>': ['01000','00100','00010','00001','00010','00100','01000'],
  '|': ['00100','00100','00100','00100','00100','00100','00100'],
};

// --- MONUMENTAL ARCHITECTURAL PROPS ---

function buildAstrolabe(reality) {
  // 84x84 Giant 3-ring brass & turquoise Observatory Astrolabe (REF-01V & REF-01H!)
  const pc = new PixelCanvas(84, 84);
  const cx = 42, cy = 42;
  const brass = reality === 0 ? V.brass : V.brass; // oxidized brass in Hollow too, matching REF-01H!
  const inlay = reality === 0 ? V.turq : H.crysC;
  const emis  = reality === 0 ? V.eTurq : H.eCyan;

  // Outer brass ring with turquoise inlay
  pc.drawRing(cx, cy, 38, 33, brass, 17);
  pc.drawRing(cx, cy, 36, 35, inlay, 23, [emis[0] >> 1, emis[1] >> 1, emis[2] >> 1, 140]);

  // Tilted diagonal elliptical rings
  for (let a = 0; a < 360; a += 1.5) {
    const rad = (a * Math.PI) / 180;
    // Skip fractured gaps in Hollow reality
    if (reality === 1 && ((a > 25 && a < 55) || (a > 205 && a < 235))) continue;
    const x1 = Math.cos(rad) * 32;
    const y1 = Math.sin(rad) * 14;
    // Ring A tilted +35 deg
    const rx1 = Math.round(cx + x1 * 0.82 - y1 * 0.57);
    const ry1 = Math.round(cy + x1 * 0.57 + y1 * 0.82);
    pc.fillRect(rx1 - 1, ry1 - 1, 3, 3, brass[3]);
    pc.setPixel(rx1, ry1, inlay[3], [emis[0] >> 1, emis[1] >> 1, emis[2] >> 1, 160]);
    // Ring B tilted -38 deg
    const rx2 = Math.round(cx + x1 * 0.78 + y1 * 0.62);
    const ry2 = Math.round(cy - x1 * 0.62 + y1 * 0.78);
    pc.fillRect(rx2 - 1, ry2 - 1, 3, 3, brass[2]);
    pc.setPixel(rx2, ry2, brass[4]);
  }

  if (reality === 0) {
    // Intact golden celestial core orb
    pc.fillEllipse(cx, cy, 5, 5, V.brass[3], [220, 175, 70, 160]);
    pc.fillEllipse(cx - 1, cy - 1, 2, 2, V.brass[4], V.eGold);
  } else {
    // Fractured glowing violet-cyan singularity core + floating broken ring shards! (REF-01H!)
    pc.fillEllipse(cx, cy, 10, 10, H.crysV[2], H.eVio);
    pc.fillEllipse(cx, cy, 6, 6, H.crysV[4], H.eVio);
    pc.fillEllipse(cx, cy, 3, 3, H.white, H.eCyan);
    pc.drawLine(cx - 12, cy - 8, cx - 22, cy - 14, H.crysC[4], H.eCyan);
    pc.drawLine(cx + 10, cy + 9, cx + 22, cy + 16, H.crysV[4], H.eVio);
    pc.fillRect(cx + 26, cy - 28, 7, 5, H.stone[3]);
    pc.fillRect(cx - 32, cy - 22, 6, 6, H.stone[2]);
  }
  pc.applyOutline(reality === 0 ? V.out : H.out);
  return pc;
}

function buildGiantTree(reality) {
  // 72x104 Gnarled ancient tree (Verdant lush canopy vs Hollow petrified bone-wood + crystals)
  const pc = new PixelCanvas(72, 104);
  const bark = reality === 0 ? V.wood : H.petr;
  const out  = reality === 0 ? V.out : H.out;

  // Sweeping roots + twisted trunk
  for (let y = 26; y < 102; y++) {
    const t = (y - 26) / 76;
    const sway = Math.sin(t * 3.8) * 5;
    const halfW = Math.round(5 + t * 8 + (t > 0.8 ? (t - 0.8) * 45 : 0));
    const cx = Math.round(36 + sway);
    for (let dx = -halfW; dx <= halfW; dx++) {
      const n = hash2D(cx + dx, y, 409) * 0.25;
      const shade = clamp(0.65 - (dx / Math.max(1, halfW)) * 0.45 + n, 0, 1);
      const idx = clamp(Math.floor(shade * 3.8 + 0.5), 1, 4);
      pc.setPixel(cx + dx, y, bark[idx]);
    }
  }

  // Sweeping boughs
  pc.drawLine(36, 40, 12, 18, bark[2], null, 5);
  pc.drawLine(36, 40, 12, 17, bark[3], null, 2);
  pc.drawLine(37, 36, 60, 14, bark[2], null, 5);
  pc.drawLine(37, 35, 60, 13, bark[3], null, 2);
  pc.drawLine(34, 52, 16, 42, bark[2], null, 3);
  pc.drawLine(39, 48, 56, 36, bark[2], null, 3);

  if (reality === 0) {
    // Rich clustered emerald foliage + hanging moss curtains
    pc.fillCluster(20, 20, 18, 13, V.foli, 61);
    pc.fillCluster(48, 18, 20, 14, V.foli, 73);
    pc.fillCluster(35, 14, 22, 13, V.moss, 89);
    pc.fillCluster(16, 38, 12, 8, V.moss, 97);
    pc.fillCluster(56, 34, 13, 9, V.moss, 103);
    // Hanging vines
    for (const vx of [10, 18, 52, 60]) {
      for (let vy = 26; vy < 52 + (vx % 14); vy++) {
        pc.setPixel(vx + (vy % 3 === 0 ? 1 : 0), vy, vy % 2 === 0 ? V.moss[3] : V.moss[2]);
      }
    }
  } else {
    // Bare twisted skeletal dead branches + hanging pale ash strands + glowing crystals at roots!
    pc.drawLine(12, 18, 5, 7, bark[3], null, 2);
    pc.drawLine(60, 14, 67, 5, bark[3], null, 2);
    pc.drawLine(36, 26, 33, 6, bark[3], null, 2);
    for (const vx of [12, 17, 54, 59]) {
      for (let vy = 22; vy < 46 + (vx % 12); vy++) {
        pc.setPixel(vx, vy, H.ash[3]);
      }
    }
    // Lavender & crimson crystals erupting at base (REF-01H!)
    pc.fillPolygon([[14, 98], [18, 82], [23, 98]], H.crysV[3], H.eVio);
    pc.fillPolygon([[19, 98], [22, 87], [26, 98]], H.crysV[4], H.eVio);
    pc.fillPolygon([[48, 98], [52, 84], [57, 98]], H.crim[3], H.eCrim);
    pc.fillPolygon([[53, 98], [57, 89], [60, 98]], H.crim[4], H.eCrim);
  }

  pc.applyOutline(out);
  return pc;
}

function buildWaterwheel(reality) {
  // 64x64 Giant Sunken Aqueduct Waterwheel (REF-05!)
  const pc = new PixelCanvas(64, 64);
  const cx = 32, cy = 32;
  const ramp = reality === 0 ? V.wood : H.stone;
  const hub  = reality === 0 ? V.brass : H.metal;
  pc.drawRing(cx, cy, 29, 24, ramp, 55);
  pc.drawRing(cx, cy, 18, 15, ramp, 67);
  // 8 spokes & paddles
  for (let i = 0; i < 8; i++) {
    if (reality === 1 && (i === 1 || i === 5)) continue; // broken spokes in Hollow!
    const a = (i * Math.PI) / 4;
    const x1 = Math.round(cx + Math.cos(a) * 29);
    const y1 = Math.round(cy + Math.sin(a) * 29);
    pc.drawLine(cx, cy, x1, y1, ramp[3], null, 3);
    // Outer paddle blades
    const px = Math.round(cx + Math.cos(a) * 30);
    const py = Math.round(cy + Math.sin(a) * 30);
    pc.fillRect(px - 2, py - 2, 5, 5, reality === 0 ? V.brass[3] : H.stone[2]);
  }
  pc.fillEllipse(cx, cy, 6, 6, hub[3]);
  pc.fillEllipse(cx, cy, 3, 3, hub[4]);
  pc.applyOutline(reality === 0 ? V.out : H.out);
  return pc;
}

function buildColumn(reality) {
  // 24x96 Monumental fluted Observatory/Aqueduct/City carved pillar
  const pc = new PixelCanvas(24, 96);
  const ramp = reality === 0 ? V.sand : H.stone;
  const out  = reality === 0 ? V.out : H.out;

  // Capital & base plinth
  pc.fillRect(1, 1, 22, 10, ramp[3]);
  pc.fillRect(2, 2, 20, 3, ramp[4]);
  pc.fillRect(3, 10, 18, 4, ramp[2]);
  pc.fillRect(1, 86, 22, 9, ramp[2]);
  pc.fillRect(2, 87, 20, 3, ramp[3]);

  // Fluted shaft with horizontal block seams
  for (let y = 14; y < 86; y++) {
    const seam = y % 18 === 0;
    for (let x = 4; x < 20; x++) {
      if (reality === 1 && y > 40 && y < 52 && x > 14) continue; // sheared notch in Hollow!
      const flute = (x === 7 || x === 12 || x === 16) ? -1 : (x === 6 || x === 11 || x === 15) ? 1 : 0;
      const light = x < 9 ? 3 : x < 15 ? 2 : 1;
      const idx = seam ? 0 : clamp(light + flute, 1, 4);
      pc.setPixel(x, y, ramp[idx]);
    }
  }

  if (reality === 0) {
    // Moss climbing the base & top capital
    pc.fillCluster(7, 13, 6, 4, V.moss, 121);
    pc.fillCluster(16, 86, 6, 5, V.moss, 131);
  } else {
    // Glowing cyan & crimson fissures racing down the pillar (REF-01H!)
    let fx = 10;
    for (let y = 20; y < 74; y++) {
      const isCrim = y > 50;
      pc.setPixel(fx, y, isCrim ? H.crim[4] : H.crysC[4], isCrim ? H.eCrim : H.eCyan);
      if (y % 4 === 0) fx = clamp(fx + (hash2D(fx, y, 77) > 0.5 ? 1 : -1), 6, 16);
    }
  }
  pc.applyOutline(out);
  return pc;
}

function buildArchway(reality) {
  // 80x48 Monumental stone archway header (Observatory / Aqueduct / City)
  const pc = new PixelCanvas(80, 48);
  const ramp = reality === 0 ? V.sand : H.stone;
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 80; x++) {
      const dx = x - 40;
      const dy = y - 47;
      const r = Math.hypot(dx, dy * 1.05);
      if (r < 32) continue; // open arch interior
      if (reality === 1 && x > 32 && x < 52 && y < 24 && hash2D(x, y, 303) > 0.35) continue; // crumbled keystone!
      const isRim = r < 37;
      const shade = y < 4 ? 4 : isRim ? (y < 24 ? 4 : 3) : (x % 16 === 0 || y % 8 === 0) ? 0 : (y < 18 ? 3 : 2);
      pc.setPixel(x, y, ramp[shade]);
    }
  }
  if (reality === 0) {
    for (let x = 8; x < 72; x += 11) {
      pc.fillCluster(x, 6, 5, 4, V.moss, x * 7);
    }
  }
  pc.applyOutline(reality === 0 ? V.out : H.out);
  return pc;
}

function buildCityTowerWindow(reality) {
  // 36x72 Soaring City of Echoes Gothic Lancet Window facade (REF-05!)
  const pc = new PixelCanvas(36, 72);
  const stone = reality === 0 ? V.sand : H.stone;
  pc.fillRect(2, 2, 32, 68, stone[2]);
  pc.fillRect(3, 3, 4, 66, stone[3]);
  pc.fillRect(29, 3, 4, 66, stone[1]);

  // Pointed arched tall stained glass window
  for (let y = 10; y < 60; y++) {
    const halfW = y < 22 ? Math.max(1, Math.floor((y - 9) * 0.78)) : 10;
    for (let dx = -halfW; dx <= halfW; dx++) {
      const x = 18 + dx;
      const mullion = dx === 0 || y === 34 || y === 48;
      if (mullion) {
        pc.setPixel(x, y, stone[1]);
      } else if (reality === 0) {
        // Warm glowing amber-gold interior window light!
        const hi = y < 28 || Math.abs(dx) < 4;
        pc.setPixel(x, y, hi ? V.brass[4] : V.brass[3], V.eGold);
      } else {
        // Shattered dark interior with jagged violet dimensional glow!
        const rift = Math.abs(dx - Math.sin(y * 0.25) * 3) < 2;
        pc.setPixel(x, y, rift ? H.crysV[4] : H.stone[0], rift ? H.eVio : null);
      }
    }
  }
  pc.applyOutline(reality === 0 ? V.out : H.out);
  return pc;
}

function buildColumnShaft(reality) {
  // 24x64 repeatable fluted pillar extension so colonnades anchor solidly to the floor!
  const pc = new PixelCanvas(24, 64);
  const ramp = reality === 0 ? V.sand : H.stone;
  for (let y = 0; y < 64; y++) {
    const seam = y % 16 === 0;
    for (let x = 4; x < 20; x++) {
      const flute = (x === 7 || x === 12 || x === 16) ? -1 : (x === 6 || x === 11 || x === 15) ? 1 : 0;
      const light = x < 9 ? 3 : x < 15 ? 2 : 1;
      const idx = seam ? 0 : clamp(light + flute, 1, 4);
      pc.setPixel(x, y, ramp[idx]);
    }
    pc.setPixel(3, y, reality === 0 ? V.out : H.out);
    pc.setPixel(20, y, reality === 0 ? V.out : H.out);
  }
  if (reality === 0) {
    pc.fillCluster(7, 26, 4, 3, V.moss, 141);
  }
  return pc;
}

function buildLoomRings() {
  // 96x96 Colossal Fracture Core Dimensional Loom centerpiece (balanced emissive, no white blowout!)
  const pc = new PixelCanvas(96, 96);
  const cx = 48, cy = 48;
  pc.drawRing(cx, cy, 44, 38, V.brass, 11, [110, 82, 24, 95]);
  pc.drawRing(cx, cy, 31, 26, H.crysV, 19, [110, 48, 175, 130]);
  pc.drawRing(cx, cy, 20, 16, V.turq, 27, [48, 145, 138, 125]);
  // Central swirling dual-reality core (emerald-turquoise left, crimson-violet right)
  for (let y = -15; y <= 15; y++) {
    for (let x = -15; x <= 15; x++) {
      const d = Math.hypot(x, y);
      if (d <= 15) {
        const isLeft = x < Math.sin(y * 0.25) * 3;
        if (d < 4) {
          pc.setPixel(cx + x, cy + y, H.crysC[4], [90, 210, 235, 150]);
        } else if (isLeft) {
          pc.setPixel(cx + x, cy + y, d < 10 ? V.turq[3] : V.moss[2], [35, 115, 110, 110]);
        } else {
          pc.setPixel(cx + x, cy + y, d < 10 ? H.crim[3] : H.crysV[2], [140, 40, 95, 120]);
        }
      }
    }
  }
  pc.applyOutline(H.out);
  return pc;
}

function buildShrine(type, active) {
  // 28x38 Resonance Checkpoint Shrine or Ability Pedestal
  const pc = new PixelCanvas(28, 38);
  const stone = type === 'ability' ? V.sand : H.stone;
  // Stepped pedestal base
  pc.fillRect(3, 30, 22, 7, stone[2]);
  pc.fillRect(5, 25, 18, 6, stone[3]);
  pc.fillRect(8, 17, 12, 9, stone[2]);
  pc.fillRect(10, 18, 8, 7, stone[3]);
  // Hovering crystal diamond / dimensional obelisk
  const cMain = active ? (type === 'ability' ? V.brass[4] : H.crysC[4]) : H.stone[3];
  const cEdge = active ? (type === 'ability' ? V.turq[3] : H.crysV[3]) : H.stone[2];
  const emis  = active ? (type === 'ability' ? V.eGold : H.eCyan) : null;
  pc.fillPolygon([[14, 3], [21, 11], [14, 19], [7, 11]], cEdge, emis);
  pc.fillPolygon([[14, 6], [18, 11], [14, 16], [10, 11]], cMain, emis);
  if (active) pc.fillRect(13, 9, 2, 4, H.white, emis);
  pc.applyOutline(H.out);
  return pc;
}

function buildMechanism(kind, active) {
  const pc = new PixelCanvas(24, 28);
  if (kind === 'conduit') {
    // Solar Astral Conduit (Verdant switch -> powers Hollow machines)
    pc.fillRect(6, 18, 12, 9, V.sand[2]);
    pc.fillRect(8, 10, 8, 9, V.brass[3]);
    const c = active ? V.brass[4] : V.turq[2];
    const e = active ? V.eGold : [40, 100, 95, 110];
    pc.fillEllipse(12, 8, 6, 6, c, e);
    if (active) pc.fillEllipse(12, 8, 3, 3, H.white, V.eGold);
    pc.applyOutline(V.out);
  } else if (kind === 'sluice') {
    // Aqueduct Waterwheel Valve
    pc.fillRect(9, 16, 6, 11, V.sand[3]);
    pc.drawRing(12, 12, 9, 6, active ? V.turq : V.brass, 7, active ? V.eTurq : null);
    pc.drawLine(4, 12, 20, 12, V.brass[3], null, 2);
    pc.drawLine(12, 4, 12, 20, V.brass[3], null, 2);
    pc.applyOutline(V.out);
  } else if (kind === 'tendril') {
    // Hollow Corrupted Tendril Node (destroying unseals Verdant doors!)
    pc.fillEllipse(12, 18, 9, 8, H.crim[1], H.eCrim);
    pc.fillEllipse(12, 16, 6, 6, H.crim[3], H.eCrim);
    pc.fillEllipse(12, 15, 3, 3, H.white, H.eCrim);
    pc.drawLine(6, 22, 2, 10, H.crysV[3], H.eVio, 2);
    pc.drawLine(18, 22, 22, 8, H.crysV[3], H.eVio, 2);
    pc.applyOutline(H.out);
  } else if (kind === 'block') {
    // Linked Runestone Push-Block (24x24 bottom aligned)
    pc.fillRect(1, 4, 22, 23, active ? H.stone[2] : V.sand[2]);
    pc.fillRect(3, 6, 18, 19, active ? H.stone[3] : V.sand[3]);
    pc.fillPolygon([[12, 9], [17, 15], [12, 21], [7, 15]], active ? H.crysC[4] : V.turq[4], active ? H.eCyan : V.eTurq);
    pc.applyOutline(H.out);
  } else if (kind === 'resonator') {
    // Ancient Rotating Prism Statue
    pc.fillRect(5, 19, 14, 8, V.sand[2]);
    pc.fillPolygon([[12, 4], [19, 14], [12, 20], [5, 14]], active ? V.brass[4] : H.crysV[3], active ? V.eGold : H.eVio);
    pc.fillRect(11, 10, 2, 5, H.white, active ? V.eGold : H.eCyan);
    pc.applyOutline(H.out);
  } else if (kind === 'mural') {
    // Ancient Lore Mural Tablet (24x28)
    pc.fillRect(2, 2, 20, 25, V.sand[2]);
    pc.fillRect(4, 4, 16, 21, V.sand[1]);
    // Carved twin suns & fracture crack pictogram
    pc.drawRing(12, 11, 5, 4, V.brass, 3, [200, 160, 70, 160]);
    pc.drawLine(12, 5, 12, 22, H.crysC[4], H.eCyan);
    pc.drawLine(6, 19, 18, 19, V.sand[3]);
    pc.drawLine(7, 22, 17, 22, V.sand[3]);
    pc.applyOutline(V.out);
  }
  return pc;
}

function buildCrystalCluster(variant) {
  const pc = new PixelCanvas(22, 24);
  const ramp = variant === 0 ? H.crysV : variant === 1 ? H.crim : V.turq;
  const emis = variant === 0 ? H.eVio : variant === 1 ? H.eCrim : V.eTurq;
  pc.fillPolygon([[5, 22], [2, 11], [9, 22]], ramp[2], emis);
  pc.fillPolygon([[9, 22], [11, 4], [16, 22]], ramp[3], emis);
  pc.fillPolygon([[11, 6], [13, 21], [10, 21]], ramp[4], emis);
  pc.fillPolygon([[14, 22], [19, 10], [18, 22]], ramp[2], emis);
  pc.applyOutline(H.out);
  return pc;
}

function buildTorch(frame) {
  const pc = new PixelCanvas(12, 20);
  pc.fillRect(4, 11, 4, 8, V.brass[2]);
  pc.fillRect(3, 10, 6, 2, V.brass[3]);
  const h = frame === 0 ? 7 : 9;
  const sway = frame === 0 ? 0 : 1;
  pc.fillEllipse(6 + sway, 10 - h * 0.4, 3, h * 0.5, [255, 145, 38, 255], [255, 160, 50, 240]);
  pc.fillEllipse(6, 9 - h * 0.25, 2, h * 0.3, [255, 245, 165, 255], V.eGold);
  pc.applyOutline(V.out);
  return pc;
}

function buildFloatingRock(variant) {
  const pc = new PixelCanvas(24, 18);
  const ramp = H.stone;
  pc.fillCluster(12, 9, 9, 6, ramp, 221 + variant * 19);
  pc.drawLine(6, 13, 16, 14, H.crysV[3], H.eVio);
  pc.applyOutline(H.out);
  return pc;
}

function buildRelicIcon(kind) {
  const pc = new PixelCanvas(16, 16);
  if (kind === 'shard') {
    // Health Shard crystal
    pc.fillPolygon([[8, 1], [13, 6], [11, 14], [5, 14], [3, 6]], V.turq[3], V.eTurq);
    pc.fillPolygon([[8, 3], [11, 6], [8, 12], [5, 6]], V.turq[4], V.eTurq);
    pc.setPixel(7, 5, H.white, V.eTurq);
  } else if (kind === 'fragment') {
    // Resonance Fragment (glowing astral core)
    pc.drawRing(8, 8, 6, 4, V.brass, 5, V.eGold);
    pc.fillPolygon([[8, 3], [12, 8], [8, 13], [4, 8]], H.crysC[4], H.eCyan);
    pc.setPixel(8, 8, H.white, H.eCyan);
  } else if (kind === 'medallion_v') {
    // Verdant Sun-Leaf Medallion (distinct geometric shape for accessibility)
    pc.drawRing(8, 8, 7, 5, V.brass, 9, V.eGold);
    pc.fillEllipse(8, 8, 4, 4, V.moss[3]);
    pc.fillPolygon([[8, 4], [11, 8], [8, 12], [5, 8]], V.brass[4], V.eGold);
  } else if (kind === 'medallion_h') {
    // Hollow Cracked Crescent-Diamond Medallion
    pc.fillPolygon([[8, 1], [15, 8], [8, 15], [1, 8]], H.crysV[2], H.eVio);
    pc.fillPolygon([[8, 3], [13, 8], [8, 13], [3, 8]], H.crysC[3], H.eCyan);
    pc.drawLine(8, 2, 8, 14, H.out);
    pc.setPixel(8, 8, H.white, H.eCyan);
  }
  pc.applyOutline(H.out);
  return pc;
}

export function buildProceduralAtlas() {
  const SIZE = 1024;
  const atlas = new PixelCanvas(SIZE, SIZE);
  const sprites = {};

  // Simple shelf bin-packer with 1px gutter padding so NEAREST sampling never bleeds
  let curX = 2;
  let curY = 2;
  let shelfH = 0;

  const alloc = (w, h) => {
    if (curX + w + 2 > SIZE) {
      curX = 2;
      curY += shelfH + 2;
      shelfH = 0;
    }
    if (curY + h + 2 > SIZE) {
      throw new Error(`Procedural atlas overflow at (${curX}, ${curY}) requesting ${w}x${h}`);
    }
    const slot = {
      x: curX,
      y: curY,
      w,
      h,
      u0: curX / SIZE,
      v0: curY / SIZE,
      u1: (curX + w) / SIZE,
      v1: (curY + h) / SIZE,
    };
    curX += w + 2;
    if (h > shelfH) shelfH = h;
    return slot;
  };

  const addCanvas = (key, pc) => {
    const slot = alloc(pc.width, pc.height);
    atlas.blit(pc, slot.x, slot.y);
    sprites[key] = slot;
  };

  // 1. Utility solid white pixel, soft radial glow, spark
  const whiteSlot = alloc(4, 4);
  atlas.fillRect(whiteSlot.x, whiteSlot.y, 4, 4, [255, 255, 255, 255]);
  sprites.px = {
    x: whiteSlot.x + 1, y: whiteSlot.y + 1, w: 2, h: 2,
    u0: (whiteSlot.x + 1) / SIZE, v0: (whiteSlot.y + 1) / SIZE,
    u1: (whiteSlot.x + 3) / SIZE, v1: (whiteSlot.y + 3) / SIZE,
  };

  const glowPc = new PixelCanvas(32, 32);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5) / 15.5;
      if (d < 1) {
        const a = Math.round(Math.pow(1 - d, 2.2) * 255);
        glowPc.setPixel(x, y, [255, 255, 255, a], [255, 255, 255, a]);
      }
    }
  }
  addCanvas('glow_soft', glowPc);

  // 2. All 12 material tile families (Verdant & Hollow + animated water/barriers/echo)
  Object.assign(sprites, generateAllMaterialTiles(atlas, alloc));

  // 3. The Drifter animated rig & Dimensional Blade crescent slashes
  Object.assign(sprites, generateDrifterAtlasSprites(atlas, alloc));

  // 4. All 8 regional enemies + Twin Sentinel + Fractured Architect
  Object.assign(sprites, generateEntityAtlasSprites(atlas, alloc));

  // 5. Monumental Architectural Props & Landmarks
  addCanvas('prop_astrolabe_v', buildAstrolabe(0));
  addCanvas('prop_astrolabe_h', buildAstrolabe(1));
  addCanvas('prop_tree_v', buildGiantTree(0));
  addCanvas('prop_tree_h', buildGiantTree(1));
  addCanvas('prop_waterwheel_v', buildWaterwheel(0));
  addCanvas('prop_waterwheel_h', buildWaterwheel(1));
  addCanvas('prop_column_v', buildColumn(0));
  addCanvas('prop_column_h', buildColumn(1));
  addCanvas('prop_column_shaft_v', buildColumnShaft(0));
  addCanvas('prop_column_shaft_h', buildColumnShaft(1));
  addCanvas('prop_arch_v', buildArchway(0));
  addCanvas('prop_arch_h', buildArchway(1));
  addCanvas('prop_window_v', buildCityTowerWindow(0));
  addCanvas('prop_window_h', buildCityTowerWindow(1));
  addCanvas('prop_loom_rings', buildLoomRings());

  // 6. Shrines, Mechanisms, Collectibles, Torches, Crystals, Floating Rubble
  addCanvas('shrine_check_0', buildShrine('check', false));
  addCanvas('shrine_check_1', buildShrine('check', true));
  addCanvas('shrine_ability_0', buildShrine('ability', false));
  addCanvas('shrine_ability_1', buildShrine('ability', true));
  addCanvas('mech_conduit_0', buildMechanism('conduit', false));
  addCanvas('mech_conduit_1', buildMechanism('conduit', true));
  addCanvas('mech_sluice_0', buildMechanism('sluice', false));
  addCanvas('mech_sluice_1', buildMechanism('sluice', true));
  addCanvas('mech_tendril', buildMechanism('tendril', true));
  addCanvas('mech_block_v', buildMechanism('block', false));
  addCanvas('mech_block_h', buildMechanism('block', true));
  addCanvas('mech_resonator_v', buildMechanism('resonator', true));
  addCanvas('mech_resonator_h', buildMechanism('resonator', false));
  addCanvas('prop_mural', buildMechanism('mural', true));
  addCanvas('crystal_violet', buildCrystalCluster(0));
  addCanvas('crystal_crimson', buildCrystalCluster(1));
  addCanvas('crystal_turq', buildCrystalCluster(2));
  addCanvas('torch_0', buildTorch(0));
  addCanvas('torch_1', buildTorch(1));
  addCanvas('rubble_0', buildFloatingRock(0));
  addCanvas('rubble_1', buildFloatingRock(1));
  addCanvas('icon_shard', buildRelicIcon('shard'));
  addCanvas('icon_fragment', buildRelicIcon('fragment'));
  addCanvas('icon_medallion_v', buildRelicIcon('medallion_v'));
  addCanvas('icon_medallion_h', buildRelicIcon('medallion_h'));

  // 7. Crisp 5x7 Pixel Bitmap Font glyphs (rendered onto atlas!)
  const font = {};
  for (const [ch, rows] of Object.entries(FONT_5X7)) {
    const slot = alloc(5, 7);
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (rows[r][c] === '1') {
          atlas.setPixel(slot.x + c, slot.y + r, [255, 255, 255, 255]);
        }
      }
    }
    font[ch] = slot;
  }

  return {
    width: SIZE,
    height: SIZE,
    diffuse: atlas.data,
    emissive: atlas.emissive,
    sprites,
    font,
    usedHeight: curY + shelfH + 2,
  };
}
