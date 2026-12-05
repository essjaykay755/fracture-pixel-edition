// Dual-Reality Procedural Room Builder, Tile Auto-Renderer & Architectural Prop System.
// Ensures both realities share exact architectural DNA while supporting structural devastation,
// rotating monumental landmarks, animated reflective water, dynamic lights, and foreground framing.

import { LOGICAL_H, LOGICAL_W, TILE, TILE_SIZE, isSolidTile } from './constants.js';
import { hash2D } from '../engine/math.js';

export class RoomBuilder {
  constructor(id, name, region, cols, rows, mapRect) {
    this.room = {
      id,
      name,
      region,
      cols,
      rows,
      mapRect, // { x, y, w, h } in World Map grid units
      verdantTiles: new Uint8Array(cols * rows),
      hollowTiles: new Uint8Array(cols * rows),
      props: [],       // { spriteV, spriteH, x, y, w, h, reality, layer, rotSpeed, bobAmp, light }
      mechanisms: [],
      enemies: [],
      exits: [],       // { side, x, y, w, h, toRoom, toX, toY, reality }
      vistas: [],      // { x, y, w, h, offsetX, offsetY }
      waterLevel: null,
      hollowWaterToxic: false,
      coreInstability: 0,
    };
  }

  _grid(which) {
    return which === 0 ? this.room.verdantTiles : this.room.hollowTiles;
  }

  // Fill tile rect in: 0=Verdant, 1=Hollow, 2=Both
  fill(which, x, y, w, h, tile) {
    const r = this.room;
    const x0 = Math.max(0, x | 0);
    const y0 = Math.max(0, y | 0);
    const x1 = Math.min(r.cols, (x + w) | 0);
    const y1 = Math.min(r.rows, (y + h) | 0);
    const targets = which === 2 ? [0, 1] : [which];
    for (const t of targets) {
      const g = this._grid(t);
      for (let ty = y0; ty < y1; ty++) {
        for (let tx = x0; tx < x1; tx++) {
          g[ty * r.cols + tx] = tile;
        }
      }
    }
    return this;
  }

  // Carve empty space
  carve(which, x, y, w, h) {
    return this.fill(which, x, y, w, h, TILE.EMPTY);
  }

  // Frame solid outer walls/ceiling/floor with open doorway notches
  border(tileV = TILE.STONE, tileH = TILE.STONE) {
    const { cols, rows } = this.room;
    this.fill(0, 0, 0, cols, 2, tileV);
    this.fill(1, 0, 0, cols, 2, tileH);
    this.fill(0, 0, rows - 2, cols, 2, tileV);
    this.fill(1, 0, rows - 2, cols, 2, tileH);
    this.fill(0, 0, 0, 2, rows, tileV);
    this.fill(1, 0, 0, 2, rows, tileH);
    this.fill(0, cols - 2, 0, 2, rows, tileV);
    this.fill(1, cols - 2, 0, 2, rows, tileH);
    return this;
  }

  // Place paired architectural landmark/prop (matches coordinates across both worlds!)
  prop(cfg) {
    this.room.props.push(cfg);
    return this;
  }

  // Place a full monumental Observatory/Aqueduct/City colonnade bay anchored all the way to the floor!
  colonnade(tx, ty, count, spacingTiles = 7) {
    const floorY = (this.room.rows - 2) * 16;
    for (let i = 0; i < count; i++) {
      const px = (tx + i * spacingTiles) * 16;
      const py = ty * 16;
      // Extend column shafts downward all the way into the room floor (zero floating pillars!)
      let sy = py + 116;
      while (sy < floorY) {
        const segH = Math.min(64, floorY - sy);
        this.prop({ spriteV: 'prop_column_shaft_v', spriteH: 'prop_column_shaft_h', x: px, y: sy, w: 24, h: segH, reality: 2, layer: 'back' });
        sy += segH;
      }
      this.prop({ spriteV: 'prop_column_v', spriteH: 'prop_column_h', x: px, y: py + 32, w: 24, h: 96, reality: 2, layer: 'back' });
      if (i < count - 1) {
        this.prop({ spriteV: 'prop_arch_v', spriteH: 'prop_arch_h', x: px + 16, y: py, w: spacingTiles * 16 - 8, h: 48, reality: 2, layer: 'back' });
      }
    }
    return this;
  }

  torchAndCrystal(tx, ty) {
    const px = tx * 16;
    const py = ty * 16;
    this.prop({
      spriteV: 'torch_0', spriteVAlt: 'torch_1', spriteH: 'crystal_violet',
      x: px, y: py, w: 12, h: 20, wH: 22, hH: 24, reality: 2, layer: 'mid',
      lightV: { radius: 88, r: 1.0, g: 0.78, b: 0.36, intensity: 0.95 },
      lightH: { radius: 84, r: 0.74, g: 0.38, b: 1.0, intensity: 0.92 },
    });
    return this;
  }

  mech(cfg) {
    this.room.mechanisms.push(cfg);
    return this;
  }

  enemy(kind, tx, ty, reality = undefined) {
    this.room.enemies.push({ kind, x: tx * 16, y: ty * 16, reality });
    return this;
  }

  exit(cfg) {
    this.room.exits.push(cfg);
    return this;
  }

  vista(x, y, w, h, offsetX, offsetY) {
    this.room.vistas.push({ x: x * 16, y: y * 16, w: w * 16, h: h * 16, offsetX, offsetY });
    return this;
  }

  build() {
    return this.room;
  }
}

// Render room props, tiles, animated water, and foreground parallax elements!
export function renderRoomLayer(batch, sprites, room, reality, camX, camY, time, lights, layer) {
  const startTx = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
  const endTx = Math.min(room.cols - 1, Math.ceil((camX + LOGICAL_W) / TILE_SIZE) + 1);
  const startTy = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
  const endTy = Math.min(room.rows - 1, Math.ceil((camY + LOGICAL_H) / TILE_SIZE) + 1);

  if (layer === 'back') {
    for (const p of room.props) {
      if (p.layer !== 'back') continue;
      if (p.reality !== 2 && p.reality !== reality) continue;
      const key = reality === 0 ? p.spriteV : p.spriteH;
      if (!key || !sprites[key]) continue;
      const bob = p.bobAmp ? Math.sin(time * 1.8 + p.x * 0.03) * p.bobAmp : 0;
      const rot = p.rotSpeed ? time * p.rotSpeed : 0;
      const w = (reality === 1 && p.wH) ? p.wH : p.w;
      const h = (reality === 1 && p.hH) ? p.hH : p.h;
      batch.draw(sprites[key], p.x, p.y + bob, w, h, { rot, a: p.alpha ?? 0.94 });
      const lCfg = reality === 0 ? p.lightV : p.lightH;
      if (lCfg && lights) {
        lights.push({ x: p.x + w * 0.5, y: p.y + h * 0.5 + bob, ...lCfg });
      }
    }
    return;
  }

  if (layer === 'tiles') {
    const grid = reality === 0 ? room.verdantTiles : room.hollowTiles;
    const animFrame = Math.floor(time * 6) & 3;

    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const t = grid[ty * room.cols + tx];
        if (t === TILE.EMPTY) continue;
        const above = ty > 0 ? grid[(ty - 1) * room.cols + tx] : TILE.STONE;
        const exposedTop = !isSolidTile(above);
        const hVal = hash2D(tx, ty, 31);
        let slot = null;

        if (t === TILE.STONE) {
          if (reality === 0) {
            slot = exposedTop ? sprites.v_stone_top : (hVal > 0.65 ? sprites.v_stone_alt : sprites.v_stone_mid);
          } else {
            slot = exposedTop ? sprites.h_stone_top : (hVal > 0.89 ? sprites.h_stone_crack : hVal < 0.08 ? sprites.h_stone_crim : sprites.h_stone_mid);
          }
        } else if (t === TILE.MOSS_STONE) {
          if (reality === 0) {
            slot = exposedTop ? sprites.v_moss_top : sprites.v_moss_mid;
          } else {
            slot = exposedTop ? sprites.h_moss_top : (hVal > 0.88 ? sprites.h_stone_crack : sprites.h_stone_mid);
          }
        } else if (t === TILE.BRICK) {
          slot = reality === 0
            ? (exposedTop ? sprites.v_brick_top : sprites.v_brick_mid)
            : (exposedTop ? sprites.h_brick_top : (hVal > 0.88 ? sprites.h_brick_crack : sprites.h_brick_mid));
        } else if (t === TILE.WOOD) {
          slot = reality === 0 ? sprites.v_wood_full : sprites.h_wood_full;
        } else if (t === TILE.ONE_WAY) {
          slot = reality === 0 ? sprites.v_wood_oneway : sprites.h_wood_oneway;
        } else if (t === TILE.METAL) {
          slot = reality === 0 ? sprites.v_metal : sprites.h_metal;
        } else if (t === TILE.ANCHOR_PLAT) {
          slot = reality === 0 ? sprites.v_anchor : sprites.h_anchor;
        } else if (t === TILE.CRYSTAL_WALL) {
          slot = reality === 0 ? sprites.v_crystal : sprites.h_crystal;
        } else if (t === TILE.VINE) {
          slot = reality === 0 ? sprites.v_vine : sprites.h_vine;
        } else if (t === TILE.SPIKE) {
          slot = reality === 0 ? sprites.v_spike : sprites.h_spike;
        } else if (t === TILE.WATER) {
          const isSurf = above !== TILE.WATER;
          slot = sprites[`${reality === 0 ? 'v' : 'h'}_water_${isSurf ? 'top' : 'body'}_${animFrame}`];
        } else if (t === TILE.BARRIER) {
          slot = sprites[`barrier_${animFrame}`];
          if (lights && ty % 3 === 0) {
            lights.push({ x: tx * 16 + 8, y: ty * 16 + 8, radius: 52, r: 0.42, g: 0.90, b: 1.0, intensity: 0.65, shadow: false });
          }
        } else if (t === TILE.ECHO_PLAT) {
          slot = sprites[`echo_plat_${animFrame}`];
        }

        if (slot) {
          batch.draw(slot, tx * TILE_SIZE, ty * TILE_SIZE, slot.w, slot.h);
        }
      }
    }

    // Dynamic animated room water basin (Sunken Aqueduct Grand Spillway!)
    if (room.waterLevel && room.waterLevel[reality] !== undefined) {
      const wl = room.waterLevel[reality];
      const maxH = room.rows * TILE_SIZE;
      if (wl < maxH - 8) {
        const startY = Math.floor(wl / TILE_SIZE);
        for (let ty = startY; ty < room.rows; ty++) {
          const py = ty === startY ? Math.round(wl) : ty * TILE_SIZE;
          const isSurf = ty === startY;
          const slot = sprites[`${reality === 0 ? 'v' : 'h'}_water_${isSurf ? 'top' : 'body'}_${animFrame}`];
          for (let tx = startTx; tx <= endTx; tx++) {
            batch.draw(slot, tx * TILE_SIZE, py, 16, 16, { a: 0.88 });
          }
        }
      }
    }

    // Mid-layer decorative props (torches, crystals, floating rubble, hanging flora)
    for (const p of room.props) {
      if (p.layer !== 'mid') continue;
      if (p.reality !== 2 && p.reality !== reality) continue;
      const flicker = Math.floor(time * 7) % 2 === 1;
      const key = reality === 0 ? (flicker && p.spriteVAlt ? p.spriteVAlt : p.spriteV) : p.spriteH;
      if (!key || !sprites[key]) continue;
      const bob = p.bobAmp ? Math.sin(time * 2.2 + p.x * 0.04) * p.bobAmp : 0;
      const w = (reality === 1 && p.wH) ? p.wH : p.w;
      const h = (reality === 1 && p.hH) ? p.hH : p.h;
      batch.draw(sprites[key], p.x, p.y + bob, w, h);
      const lCfg = reality === 0 ? p.lightV : p.lightH;
      if (lCfg && lights) {
        const fl = 0.92 + 0.08 * Math.sin(time * 13 + p.x);
        lights.push({ x: p.x + w * 0.5, y: p.y + 6 + bob, ...lCfg, intensity: (lCfg.intensity || 1) * fl });
      }
    }
    return;
  }

  if (layer === 'occluders') {
    const grid = reality === 0 ? room.verdantTiles : room.hollowTiles;
    const pxSlot = sprites.px;
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        if (isSolidTile(grid[ty * room.cols + tx])) {
          batch.drawRect(pxSlot, tx * TILE_SIZE, ty * TILE_SIZE, TILE_SIZE, TILE_SIZE, 1, 1, 1, 1);
        }
      }
    }
    if (room.mechanisms) {
      for (const m of room.mechanisms) {
        if (m.type === 'door' && !m.open && (m.reality === 2 || m.reality === reality)) {
          batch.drawRect(pxSlot, m.x, m.y, m.w, m.h, 1, 1, 1, 1);
        }
      }
    }
  }
}
