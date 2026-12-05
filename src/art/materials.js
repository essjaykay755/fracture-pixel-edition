// Procedural Pixel-Art Material Synthesis Engine (12 materials x Verdant & Hollow variants).
// Generates rich handcrafted-feeling 16x16 tiles & architectural motifs with Bayer dithering,
// selective outlining, carved friezes, moss/ash overhangs, dimensional cracks, water, and crystals.

import { bayerThreshold, clamp, fbm2D, hash2D, hexToRgba } from '../engine/math.js';
import { PALETTE, rampRGBA } from './palettes.js';
import { PixelCanvas } from './pixelCanvas.js';

const V = {
  outline:   hexToRgba(PALETTE.verdant.outline),
  sandstone: rampRGBA(PALETTE.verdant.sandstone),
  brick:     rampRGBA(PALETTE.verdant.brick),
  moss:      rampRGBA(PALETTE.verdant.moss),
  wood:      rampRGBA(PALETTE.verdant.wood),
  brass:     rampRGBA(PALETTE.verdant.brass),
  turquoise: rampRGBA(PALETTE.verdant.turquoise),
  water:     rampRGBA(PALETTE.verdant.water),
  foliage:   rampRGBA(PALETTE.verdant.foliage),
  sunEmis:   hexToRgba('#ffd870', 220),
  turqEmis:  hexToRgba('#54e8d8', 190),
};

const H = {
  outline:   hexToRgba(PALETTE.hollow.outline),
  stone:     rampRGBA(PALETTE.hollow.stone),
  brick:     rampRGBA(PALETTE.hollow.brick),
  ash:       rampRGBA(PALETTE.hollow.ash),
  petrified: rampRGBA(PALETTE.hollow.petrified),
  metal:     rampRGBA(PALETTE.hollow.metal),
  crystalV:  rampRGBA(PALETTE.hollow.crystalV),
  crystalC:  rampRGBA(PALETTE.hollow.crystalC),
  crimson:   rampRGBA(PALETTE.hollow.crimson),
  water:     rampRGBA(PALETTE.hollow.water),
  cyanEmis:  hexToRgba('#5ce8ff', 235),
  vioEmis:   hexToRgba('#b85cff', 225),
  crimEmis:  hexToRgba('#ff4f82', 220),
};

function paintMasonryBlock(pc, x0, y0, ramp, outline, seed, options = {}) {
  const {
    topBevel = false,
    mossTop = false,
    ashTop = false,
    frieze = false,
    cracks = false,
    crackColor = null,
    crackEmis = null,
    mortarRows = [0, 8],
  } = options;

  for (let py = 0; py < 16; py++) {
    for (let px = 0; px < 16; px++) {
      const gx = x0 + px;
      const gy = y0 + py;
      const n = fbm2D(px * 0.26 + seed * 3.1, py * 0.26 + seed * 1.7, seed, 2);
      const grain = (hash2D(px, py, seed + 13) - 0.5) * 0.16;
      const isMortarH = mortarRows.includes(py);
      const brickShift = py < 8 ? 0 : 8;
      const isMortarV = ((px + brickShift) % 16) === 0;

      if (isMortarH || isMortarV) {
        pc.setPixel(gx, gy, ramp[0]);
        continue;
      }

      // Subtle beveled lighting per brick block
      const localY = py % 8;
      const localX = (px + brickShift) % 16;
      let shade = 0.52 + (n - 0.5) * 0.35 + grain;
      if (localY === 1) shade += 0.24;
      else if (localY === 7) shade -= 0.24;
      if (localX === 1) shade += 0.12;
      else if (localX === 15) shade -= 0.16;

      // Carved Aetheris geometric frieze band near top ledge (matching REF-01!)
      if (frieze && py >= 4 && py <= 7) {
        const pattern = ((px % 4 === 1 || px % 4 === 2) && (py === 5 || py === 6)) || (px % 4 === 0 && py === 5);
        shade = pattern ? 0.82 : 0.22;
      }

      const dither = (bayerThreshold(px, py) - 0.5) * 0.18;
      const idx = clamp(Math.floor((shade + dither) * 3.8 + 0.5), 1, 4);
      pc.setPixel(gx, gy, ramp[idx]);
    }
  }

  // Crisp readable top ledge highlight
  if (topBevel) {
    for (let px = 0; px < 16; px++) {
      pc.setPixel(x0 + px, y0, outline);
      pc.setPixel(x0 + px, y0 + 1, ramp[4]);
      pc.setPixel(x0 + px, y0 + 2, (px + seed) % 3 === 0 ? ramp[4] : ramp[3]);
    }
  }

  // Lush hanging emerald moss lip (Verdant)
  if (mossTop) {
    for (let px = 0; px < 16; px++) {
      const drape = 2 + Math.floor(hash2D(px, seed, 501) * 5.2) + ((px % 5 === 2) ? 2 : 0);
      for (let py = 0; py < Math.min(13, drape); py++) {
        const isTip = py === drape - 1;
        const isTop = py <= 1;
        const col = isTop ? (px % 2 === 0 ? V.moss[4] : V.moss[3])
          : isTip ? V.moss[0]
          : (py < drape * 0.55 ? V.moss[3] : V.moss[2]);
        pc.setPixel(x0 + px, y0 + py, col);
      }
      pc.setPixel(x0 + px, y0, V.outline);
    }
  }

  // Frost/ash mantle & fractured lip (Hollow)
  if (ashTop) {
    for (let px = 0; px < 16; px++) {
      const drape = 2 + Math.floor(hash2D(px, seed, 607) * 3.5);
      for (let py = 0; py < drape; py++) {
        const col = py === 0 ? H.outline : py === 1 ? H.ash[4] : (py === drape - 1 ? H.ash[1] : H.ash[3]);
        pc.setPixel(x0 + px, y0 + py, col);
      }
    }
  }

  // Glowing cyan/crimson dimensional fissures in Hollow stone (REF-01H)
  if (cracks) {
    let cx = 3 + ((seed * 5) % 9);
    for (let py = 2; py < 15; py++) {
      pc.setPixel(x0 + cx, y0 + py, crackColor || H.crystalC[3], crackEmis || H.cyanEmis);
      if (py % 3 === 0) {
        pc.setPixel(x0 + clamp(cx + 1, 1, 14), y0 + py, H.outline);
      }
      const step = hash2D(cx, py, seed + 99);
      if (step < 0.34) cx = Math.max(2, cx - 1);
      else if (step > 0.66) cx = Math.min(13, cx + 1);
    }
  }
}

function paintWoodTile(pc, x0, y0, reality, seed, thin = false) {
  const ramp = reality === 0 ? V.wood : H.petrified;
  const outline = reality === 0 ? V.outline : H.outline;
  const h = thin ? 7 : 16;
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < 16; px++) {
      const plankEdge = py === 0 || py === h - 1 || (!thin && (py === 5 || py === 11));
      if (plankEdge) {
        pc.setPixel(x0 + px, y0 + py, py === 0 ? outline : ramp[0]);
        continue;
      }
      const grain = Math.sin(px * 0.6 + py * 1.4 + seed) * 0.14 + (hash2D(px, py, seed + 29) - 0.5) * 0.16;
      const shade = (py === 1 || py === 6 || py === 12 ? 0.78 : 0.48) + grain;
      const idx = clamp(Math.floor(shade * 3.8 + 0.5), 1, 4);
      pc.setPixel(x0 + px, y0 + py, ramp[idx]);
    }
  }
  // Iron/brass rivets at plank ends
  const rivet = reality === 0 ? V.brass[3] : H.metal[3];
  pc.setPixel(x0 + 2, y0 + 2, rivet);
  pc.setPixel(x0 + 13, y0 + 2, rivet);
  if (!thin) {
    pc.setPixel(x0 + 2, y0 + 8, rivet);
    pc.setPixel(x0 + 13, y0 + 8, rivet);
  }
  // Moss tufts on Verdant wood, ash dust on Hollow petrified wood
  if (reality === 0 && thin) {
    for (let px = 3; px < 12; px += 4) {
      pc.setPixel(x0 + px, y0 + 6, V.moss[3]);
      pc.setPixel(x0 + px + 1, y0 + 7, V.moss[2]);
      pc.setPixel(x0 + px + 1, y0 + 8, V.moss[1]);
    }
  }
}

function paintMetalTile(pc, x0, y0, reality, seed, anchorable = false) {
  const ramp = reality === 0 ? V.brass : H.metal;
  const accent = reality === 0 ? V.turquoise : H.crystalC;
  const emis = reality === 0 ? V.turqEmis : H.cyanEmis;
  for (let py = 0; py < 16; py++) {
    for (let px = 0; px < 16; px++) {
      const border = px === 0 || py === 0 || px === 15 || py === 15;
      if (border) {
        pc.setPixel(x0 + px, y0 + py, ramp[0]);
        continue;
      }
      const diag = ((px + py) * 0.05) + (hash2D(px, py, seed) - 0.5) * 0.1;
      const bevel = (px === 1 || py === 1) ? 0.9 : (px === 14 || py === 14) ? 0.2 : 0.52 + Math.sin(diag * 4) * 0.14;
      const idx = clamp(Math.floor(bevel * 3.8 + 0.5), 1, 4);
      pc.setPixel(x0 + px, y0 + py, ramp[idx]);
    }
  }
  // Engraved Aetheris diamond inlay or Anchor octagram
  const cx = 7.5, cy = 7.5;
  for (let py = 3; py <= 12; py++) {
    for (let px = 3; px <= 12; px++) {
      const md = Math.abs(px - cx) + Math.abs(py - cy);
      if (anchorable) {
        if (Math.abs(md - 4.0) < 0.8 || (md < 1.8)) {
          pc.setPixel(x0 + px, y0 + py, accent[4], emis);
        }
      } else if (Math.abs(md - 3.5) < 0.7) {
        pc.setPixel(x0 + px, y0 + py, accent[3], [emis[0] >> 1, emis[1] >> 1, emis[2] >> 1, 180]);
      }
    }
  }
}

function paintCrystalTile(pc, x0, y0, reality, seed) {
  const baseRamp = reality === 0 ? V.turquoise : H.crystalV;
  const hiRamp = reality === 0 ? V.brass : H.crystalC;
  const emis = reality === 0 ? V.turqEmis : H.vioEmis;
  for (let py = 0; py < 16; py++) {
    for (let px = 0; px < 16; px++) {
      const facet = ((px * 3 + py * 5) ^ (px * 7 - py * 2)) & 7;
      const edge = px === 0 || py === 0 || px === 15 || py === 15;
      if (edge) {
        pc.setPixel(x0 + px, y0 + py, baseRamp[0]);
        continue;
      }
      const idx = facet > 5 ? 4 : facet > 3 ? 3 : facet > 1 ? 2 : 1;
      const col = (facet === 7 && (px + py + seed) % 3 === 0) ? hiRamp[4] : baseRamp[idx];
      const e = idx >= 3 ? [emis[0] * 0.7 | 0, emis[1] * 0.7 | 0, emis[2] * 0.7 | 0, 210] : null;
      pc.setPixel(x0 + px, y0 + py, col, e);
    }
  }
}

function paintVineTile(pc, x0, y0, reality, seed) {
  const stem = reality === 0 ? V.wood : H.metal;
  const leaf = reality === 0 ? V.moss : H.ash;
  for (let py = 0; py < 16; py++) {
    const sx = 7 + Math.round(Math.sin((py + seed * 3) * 0.42) * 1.4);
    pc.setPixel(x0 + sx - 1, y0 + py, stem[0]);
    pc.setPixel(x0 + sx, y0 + py, stem[3]);
    pc.setPixel(x0 + sx + 1, y0 + py, stem[1]);
    if (reality === 0) {
      // Lush hanging leaves along vine
      if (py % 4 === 1) {
        pc.setPixel(x0 + sx + 2, y0 + py, leaf[3]);
        pc.setPixel(x0 + sx + 3, y0 + py + 1, leaf[2]);
        pc.setPixel(x0 + sx + 2, y0 + py + 1, leaf[4]);
      } else if (py % 4 === 3) {
        pc.setPixel(x0 + sx - 2, y0 + py, leaf[3]);
        pc.setPixel(x0 + sx - 3, y0 + py + 1, leaf[2]);
        pc.setPixel(x0 + sx - 2, y0 + py + 1, leaf[4]);
      }
    } else {
      // Hanging chain links in Hollow
      if (py % 4 === 0 || py % 4 === 1) {
        pc.setPixel(x0 + sx - 2, y0 + py, H.metal[2]);
        pc.setPixel(x0 + sx + 2, y0 + py, H.metal[2]);
      }
    }
  }
}

function paintSpikeTile(pc, x0, y0, reality) {
  const ramp = reality === 0 ? V.wood : H.crimson;
  const tip = reality === 0 ? V.moss[4] : H.crimson[4];
  const emis = reality === 0 ? null : H.crimEmis;
  const peaks = [3, 8, 13];
  for (const cx of peaks) {
    for (let h = 0; h < 11; h++) {
      const py = 15 - h;
      const halfW = Math.max(0, Math.floor((11 - h) * 0.28));
      for (let dx = -halfW; dx <= halfW; dx++) {
        const col = h >= 9 ? tip : dx === -halfW ? ramp[4] : dx === halfW ? ramp[1] : ramp[2];
        pc.setPixel(x0 + cx + dx, y0 + py, col, h >= 6 ? emis : null);
      }
    }
  }
}

function paintWaterTile(pc, x0, y0, reality, frame, isSurface) {
  const ramp = reality === 0 ? V.water : H.water;
  const emis = reality === 0 ? [28, 92, 108, 120] : [135, 30, 78, 145];
  const phase = frame * (Math.PI * 0.5);
  for (let py = 0; py < 16; py++) {
    for (let px = 0; px < 16; px++) {
      // Smooth horizontal tileable wave (2*PI across 16px = seamless tiling!)
      const wave = Math.sin((px / 16) * Math.PI * 2 + phase) * 1.1;
      if (isSurface && py < 2 + wave * 0.65) continue;
      if (isSurface && py < 4 + wave * 0.65) {
        const foam = ((px + frame * 4) & 7) < 5 ? ramp[4] : ramp[3];
        pc.setPixel(x0 + px, y0 + py, [foam[0], foam[1], foam[2], 235], emis);
      } else {
        // Horizontal reflective ripple bands (tileable cleanly across 16px, zero diagonal striping!)
        const depth = isSurface ? py / 16 : 0.42 + py / 34;
        const rippleRow = (py === 6 || py === 12);
        const rippleOn = rippleRow && Math.sin(((px + py * 3) / 16) * Math.PI * 2 + phase) > 0.42;
        const idx = rippleOn ? 3 : depth < 0.34 ? 2 : depth < 0.72 ? 1 : 0;
        const c = ramp[idx];
        pc.setPixel(x0 + px, y0 + py, [c[0], c[1], c[2], 208], rippleOn ? emis : [emis[0] >> 2, emis[1] >> 2, emis[2] >> 2, 70]);
      }
    }
  }
}

function paintBarrierTile(pc, x0, y0, frame) {
  // Shimmering vertical dimensional barrier gate (Phase Dash only!)
  for (let py = 0; py < 16; py++) {
    for (let px = 3; px <= 12; px++) {
      const distCenter = Math.abs(px - 7.5);
      const wave = Math.sin(py * 0.6 + frame * 1.57) * 0.8;
      if (distCenter + wave < 1.8) {
        pc.setPixel(x0 + px, y0 + py, [220, 252, 255, 240], H.cyanEmis);
      } else if (distCenter < 3.6) {
        const alt = ((py + frame * 2) & 3) < 2;
        const col = alt ? H.crystalC[3] : H.crystalV[3];
        pc.setPixel(x0 + px, y0 + py, [col[0], col[1], col[2], 185], alt ? H.cyanEmis : H.vioEmis);
      } else if (px === 3 || px === 12) {
        pc.setPixel(x0 + px, y0 + py, [120, 65, 210, 140], H.vioEmis);
      }
    }
  }
}

function paintEchoPlatform(pc, x0, y0, frame) {
  // Translucent dotted phase-stone ledge visible strongly in Echo Sight
  for (let py = 0; py < 10; py++) {
    for (let px = 0; px < 16; px++) {
      const border = py === 0 || py === 9 || px === 0 || px === 15;
      const checker = ((px + py + frame) & 1) === 0;
      if (border) {
        pc.setPixel(x0 + px, y0 + py, [155, 245, 255, 225], H.cyanEmis);
      } else if (checker) {
        pc.setPixel(x0 + px, y0 + py, [80, 195, 230, 145], [50, 145, 190, 140]);
      }
    }
  }
}

// Export master tile renderer into an atlas region
export function generateAllMaterialTiles(atlas, allocTile) {
  const map = {};
  const add = (key, drawFn) => {
    const slot = allocTile(16, 16);
    drawFn(atlas, slot.x, slot.y);
    map[key] = slot;
  };

  // --- VERDANT TILES ---
  add('v_stone_top',   (pc, x, y) => paintMasonryBlock(pc, x, y, V.sandstone, V.outline, 11, { topBevel: true, frieze: true }));
  add('v_stone_mid',   (pc, x, y) => paintMasonryBlock(pc, x, y, V.sandstone, V.outline, 23, {}));
  add('v_stone_alt',   (pc, x, y) => paintMasonryBlock(pc, x, y, V.sandstone, V.outline, 37, { mortarRows: [0, 5, 11] }));
  add('v_moss_top',    (pc, x, y) => paintMasonryBlock(pc, x, y, V.sandstone, V.outline, 41, { topBevel: true, mossTop: true, frieze: true }));
  add('v_moss_mid',    (pc, x, y) => paintMasonryBlock(pc, x, y, V.sandstone, V.outline, 53, { mortarRows: [0, 8] }));
  add('v_brick_top',   (pc, x, y) => paintMasonryBlock(pc, x, y, V.brick, V.outline, 61, { topBevel: true, frieze: true }));
  add('v_brick_mid',   (pc, x, y) => paintMasonryBlock(pc, x, y, V.brick, V.outline, 71, { mortarRows: [0, 4, 8, 12] }));
  add('v_wood_full',   (pc, x, y) => paintWoodTile(pc, x, y, 0, 83, false));
  add('v_wood_oneway', (pc, x, y) => paintWoodTile(pc, x, y, 0, 89, true));
  add('v_metal',       (pc, x, y) => paintMetalTile(pc, x, y, 0, 97, false));
  add('v_anchor',      (pc, x, y) => paintMetalTile(pc, x, y, 0, 101, true));
  add('v_crystal',     (pc, x, y) => paintCrystalTile(pc, x, y, 0, 107));
  add('v_vine',        (pc, x, y) => paintVineTile(pc, x, y, 0, 113));
  add('v_spike',       (pc, x, y) => paintSpikeTile(pc, x, y, 0));

  // --- HOLLOW TILES ---
  add('h_stone_top',   (pc, x, y) => paintMasonryBlock(pc, x, y, H.stone, H.outline, 131, { topBevel: true, ashTop: true, frieze: true }));
  add('h_stone_mid',   (pc, x, y) => paintMasonryBlock(pc, x, y, H.stone, H.outline, 137, {}));
  add('h_stone_crack', (pc, x, y) => paintMasonryBlock(pc, x, y, H.stone, H.outline, 149, { cracks: true, crackColor: H.crystalC[3], crackEmis: [60, 175, 200, 175] }));
  add('h_stone_crim',  (pc, x, y) => paintMasonryBlock(pc, x, y, H.stone, H.outline, 157, { cracks: true, crackColor: H.crimson[3], crackEmis: [180, 50, 95, 175] }));
  add('h_moss_top',    (pc, x, y) => paintMasonryBlock(pc, x, y, H.stone, H.outline, 163, { topBevel: true, ashTop: true, frieze: true }));
  add('h_brick_top',   (pc, x, y) => paintMasonryBlock(pc, x, y, H.brick, H.outline, 173, { topBevel: true, ashTop: true, frieze: true }));
  add('h_brick_mid',   (pc, x, y) => paintMasonryBlock(pc, x, y, H.brick, H.outline, 179, { mortarRows: [0, 4, 8, 12] }));
  add('h_brick_crack', (pc, x, y) => paintMasonryBlock(pc, x, y, H.brick, H.outline, 187, { mortarRows: [0, 4, 8, 12], cracks: true, crackColor: H.crystalC[3], crackEmis: [60, 175, 200, 175] }));
  add('h_wood_full',   (pc, x, y) => paintWoodTile(pc, x, y, 1, 181, false));
  add('h_wood_oneway', (pc, x, y) => paintWoodTile(pc, x, y, 1, 191, true));
  add('h_metal',       (pc, x, y) => paintMetalTile(pc, x, y, 1, 197, false));
  add('h_anchor',      (pc, x, y) => paintMetalTile(pc, x, y, 1, 199, true));
  add('h_crystal',     (pc, x, y) => paintCrystalTile(pc, x, y, 1, 211));
  add('h_vine',        (pc, x, y) => paintVineTile(pc, x, y, 1, 223));
  add('h_spike',       (pc, x, y) => paintSpikeTile(pc, x, y, 1));

  // --- ANIMATED WATER, BARRIERS, ECHO PLATFORMS (4 frames each) ---
  for (let f = 0; f < 4; f++) {
    add(`v_water_top_${f}`,  (pc, x, y) => paintWaterTile(pc, x, y, 0, f, true));
    add(`v_water_body_${f}`, (pc, x, y) => paintWaterTile(pc, x, y, 0, f, false));
    add(`h_water_top_${f}`,  (pc, x, y) => paintWaterTile(pc, x, y, 1, f, true));
    add(`h_water_body_${f}`, (pc, x, y) => paintWaterTile(pc, x, y, 1, f, false));
    add(`barrier_${f}`,      (pc, x, y) => paintBarrierTile(pc, x, y, f));
    add(`echo_plat_${f}`,    (pc, x, y) => paintEchoPlatform(pc, x, y, f));
  }

  return map;
}
