// Interactive Dual-Reality World Map ('M' key).
// Reveals ONLY discovered rooms, differentiates Verdant vs Hollow connections,
// marks Resonance Shrines, Ability Gates, Fragments, Bosses, and current Drifter location!

import { LOGICAL_H, LOGICAL_W, REGION } from '../game/constants.js';

const REGION_COLORS = {
  [REGION.OBSERVATORY]: { v: [0.85, 0.68, 0.36], h: [0.46, 0.42, 0.72] },
  [REGION.CANOPY]:      { v: [0.38, 0.74, 0.34], h: [0.54, 0.58, 0.74] },
  [REGION.AQUEDUCT]:    { v: [0.30, 0.74, 0.78], h: [0.64, 0.28, 0.54] },
  [REGION.CITY]:        { v: [0.92, 0.76, 0.48], h: [0.40, 0.38, 0.68] },
  [REGION.CORE]:        { v: [0.92, 0.55, 0.38], h: [0.76, 0.30, 0.92] },
};

export class WorldMapUI {
  constructor() {
    this.open = false;
    this.layerView = 2; // 0 = Verdant only, 1 = Hollow only, 2 = Dual Split Overlay
  }

  toggle() {
    this.open = !this.open;
  }

  update(input) {
    if (!this.open) return;
    if (input.wasPressed('map') || input.wasPressed('pause')) {
      this.open = false;
      return;
    }
    if (input.wasPressed('shift') || input.wasPressed('left') || input.wasPressed('right')) {
      this.layerView = (this.layerView + 1) % 3;
    }
  }

  render(batch, atlas, rooms, state, time) {
    if (!this.open) return;
    const px = atlas.sprites.px;
    const font = atlas.font;

    // Full-screen atmospheric scrim + crisp architectural map modal
    batch.drawRect(px, 0, 0, LOGICAL_W, LOGICAL_H, 0.02, 0.025, 0.05, 0.78);
    batch.drawRect(px, 34, 24, LOGICAL_W - 68, LOGICAL_H - 48, 0.04, 0.05, 0.09, 0.96);
    batch.drawRect(px, 34, 24, LOGICAL_W - 68, 2, 0.88, 0.76, 0.42, 0.9);
    batch.drawRect(px, 34, LOGICAL_H - 26, LOGICAL_W - 68, 2, 0.46, 0.88, 1.0, 0.9);

    batch.drawText(font, 'AETHERIS — DUAL-REALITY WORLD MAP', 52, 34, 1, 1.0, 0.92, 0.66, 1.0);
    const modeName = this.layerView === 0 ? 'VIEW: THE VERDANT' : this.layerView === 1 ? 'VIEW: THE HOLLOW' : 'VIEW: DUAL REALITY SPLIT';
    batch.drawText(font, `${modeName}  ([Q/SHIFT] TOGGLE)`, 326, 34, 1, 0.56, 0.92, 1.0, 0.95);

    const cell = 28;
    const ox = 66;
    const oy = 74;

    // Draw discovered rooms and their exits
    for (const room of Object.values(rooms)) {
      if (!state.visitedRooms.has(room.id)) continue;
      const mr = room.mapRect;
      const rx = ox + mr.x * cell;
      const ry = oy + mr.y * cell;
      const rw = mr.w * cell - 4;
      const rh = mr.h * cell - 4;
      const rc = REGION_COLORS[room.region] || REGION_COLORS[REGION.OBSERVATORY];

      if (this.layerView === 2) {
        // Dual split fill: Verdant top-left half, Hollow bottom-right half!
        batch.drawRect(px, rx, ry, rw, Math.floor(rh * 0.5), rc.v[0], rc.v[1], rc.v[2], 0.72);
        batch.drawRect(px, rx, ry + Math.floor(rh * 0.5), rw, Math.ceil(rh * 0.5), rc.h[0], rc.h[1], rc.h[2], 0.78);
      } else {
        const c = this.layerView === 0 ? rc.v : rc.h;
        batch.drawRect(px, rx, ry, rw, rh, c[0], c[1], c[2], 0.78);
      }

      // Crisp room border
      const isCurr = state.currentRoomId === room.id;
      const bc = isCurr ? [1.0, 0.96, 0.72] : [0.76, 0.80, 0.88];
      batch.drawRect(px, rx, ry, rw, 1, bc[0], bc[1], bc[2], 0.95);
      batch.drawRect(px, rx, ry + rh - 1, rw, 1, bc[0], bc[1], bc[2], 0.95);
      batch.drawRect(px, rx, ry, 1, rh, bc[0], bc[1], bc[2], 0.95);
      batch.drawRect(px, rx + rw - 1, ry, 1, rh, bc[0], bc[1], bc[2], 0.95);

      // Exit connector stubs (show discovered & undiscovered exits clearly!)
      for (const ex of room.exits) {
        const destVisited = state.visitedRooms.has(ex.toRoom);
        const ec = destVisited ? [0.95, 0.95, 0.95] : [1.0, 0.78, 0.30];
        if (ex.side === 'right') batch.drawRect(px, rx + rw, ry + rh * 0.5 - 2, 4, 4, ec[0], ec[1], ec[2], 0.95);
        if (ex.side === 'left')  batch.drawRect(px, rx - 4, ry + rh * 0.5 - 2, 4, 4, ec[0], ec[1], ec[2], 0.95);
        if (ex.side === 'bottom')batch.drawRect(px, rx + rw * 0.5 - 2, ry + rh, 4, 4, ec[0], ec[1], ec[2], 0.95);
        if (ex.side === 'top')   batch.drawRect(px, rx + rw * 0.5 - 2, ry - 4, 4, 4, ec[0], ec[1], ec[2], 0.95);
      }

      // Markers for Checkpoints, Shrines, Bosses
      if (room.mechanisms) {
        for (const m of room.mechanisms) {
          if (m.type === 'checkpoint') {
            batch.drawRect(px, rx + 4, ry + 4, 4, 4, 0.42, 0.96, 1.0, 1.0, 0.8);
          } else if (m.type === 'ability_shrine' && !state.hasAbility(m.abilityId)) {
            batch.drawRect(px, rx + rw - 9, ry + 4, 5, 5, 1.0, 0.86, 0.34, 1.0, 0.8);
          } else if (m.type === 'fragment' && !state.fragments[m.fragmentKey]) {
            batch.drawRect(px, rx + rw - 9, ry + rh - 9, 5, 5, 1.0, 0.56, 0.92, 1.0, 0.9);
          }
        }
      }

      // Current Drifter pulsing pin!
      if (isCurr) {
        const pulse = 0.55 + 0.45 * Math.sin(time * 8);
        batch.drawRect(px, rx + rw * 0.5 - 3, ry + rh * 0.5 - 3, 6, 6, 1.0, 1.0, 0.9, pulse, 1.0);
      }
    }

    // Current Room Info + Legend footer
    const curr = rooms[state.currentRoomId];
    const discovered = state.visitedRooms.size;
    const total = Object.keys(rooms).length;
    batch.drawText(font, `CURRENT: ${curr ? curr.name : ''}`, 52, LOGICAL_H - 64, 1, 1.0, 0.92, 0.65, 1.0);
    batch.drawText(font, `DISCOVERED: ${discovered}/${total} ROOMS   SHARDS: ${state.collectedShards.size}/4   FRAGS: ${state.fragmentCount()}/3`, 52, LOGICAL_H - 50, 1, 0.80, 0.86, 0.94, 0.9);

    // Legend dots
    batch.drawRect(px, 52, LOGICAL_H - 37, 5, 5, 0.42, 0.96, 1.0, 1);
    batch.drawText(font, 'SHRINE', 61, LOGICAL_H - 38, 1, 0.78, 0.88, 0.94, 0.9);
    batch.drawRect(px, 114, LOGICAL_H - 37, 5, 5, 1.0, 0.86, 0.34, 1);
    batch.drawText(font, 'ABILITY', 123, LOGICAL_H - 38, 1, 0.78, 0.88, 0.94, 0.9);
    batch.drawRect(px, 182, LOGICAL_H - 37, 5, 5, 1.0, 0.56, 0.92, 1);
    batch.drawText(font, 'FRAGMENT', 191, LOGICAL_H - 38, 1, 0.78, 0.88, 0.94, 0.9);
    batch.drawText(font, '[M / ESC] CLOSE', 492, LOGICAL_H - 38, 1, 0.65, 0.86, 0.96, 0.95);
  }
}
