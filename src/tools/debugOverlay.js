// Developer & QA Debug Overlay (toggled via F9 or ?debug=1).
// Completely separated from production gameplay UI!
// Provides: FPS & Frame-Time Profiler, Collision/Hitbox Wireframes,
// Side-by-Side Exact-Camera Verdant|Hollow Comparison Mode, Room Teleporter,
// Ability Unlocker, and Live Cross-Reality State Inspector.

import { ABILITY, LOGICAL_W } from '../game/constants.js';

export class DebugOverlay {
  constructor() {
    this.enabled = typeof location !== 'undefined' && location.search.includes('debug=1');
    this.showHitboxes = false;
    this.sideBySide = false;
    this.fps = 60;
    this.frameMs = 16.6;
    this._accum = 0;
    this._frames = 0;
  }

  sampleFrame(rawDt) {
    this._accum += rawDt;
    this._frames++;
    this.frameMs = this.frameMs * 0.9 + rawDt * 1000 * 0.1;
    if (this._accum >= 0.4) {
      this.fps = Math.round(this._frames / this._accum);
      this._accum = 0;
      this._frames = 0;
    }
  }

  handleKeys(input, game) {
    if (input.wasPressed('debug')) {
      this.enabled = !this.enabled;
      if (!this.enabled) this.sideBySide = false;
    }
    if (!this.enabled) return;

    const code = input.lastPressedCode;
    if (!code) return;
    if (code === 'Digit1') this.showHitboxes = !this.showHitboxes;
    if (code === 'Digit2') this.sideBySide = !this.sideBySide;
    if (code === 'Digit3') {
      for (const a of Object.values(ABILITY)) game.state.unlockAbility(a);
      game.state.fragments.canopy = true;
      game.state.fragments.aqueduct = true;
      game.state.fragments.city = true;
      game.state.links.core_seal_open = true;
      game.hud.showBanner('DEV: ALL ABILITIES & FRAGMENTS UNLOCKED');
    }
    if (code === 'Digit4') {
      game.state.reality = game.state.reality === 0 ? 1 : 0;
      game.audio.setReality(game.state.reality, 0.1);
    }
    if (code === 'BracketLeft' || code === 'BracketRight') {
      const ids = Object.keys(game.rooms);
      const idx = ids.indexOf(game.state.currentRoomId);
      const next = ids[(idx + (code === 'BracketRight' ? 1 : -1) + ids.length) % ids.length];
      game.loadRoom(next, 96, 220);
    }
  }

  renderWorldHitboxes(batch, px, player, enemies, boss) {
    if (!this.enabled || !this.showHitboxes) return;
    const outline = (b, r, g, bl) => {
      batch.drawRect(px, b.x, b.y, b.w, 1, r, g, bl, 1, 1);
      batch.drawRect(px, b.x, b.y + b.h - 1, b.w, 1, r, g, bl, 1, 1);
      batch.drawRect(px, b.x, b.y, 1, b.h, r, g, bl, 1, 1);
      batch.drawRect(px, b.x + b.w - 1, b.y, 1, b.h, r, g, bl, 1, 1);
    };
    outline(player, 0.25, 1.0, 0.55);
    const atk = player.getAttackHitbox();
    if (atk) outline(atk, 1.0, 0.85, 0.25);
    for (const e of enemies.enemies) {
      if (!e.dead) outline(e, 1.0, 0.30, 0.42);
    }
    if (boss && !boss.defeated) outline(boss, 0.92, 0.32, 1.0);
  }

  renderOverlay(batch, atlas, game) {
    if (!this.enabled) return;
    const px = atlas.sprites.px;
    const font = atlas.font;
    const s = game.renderer.stats;
    const p = game.player;

    batch.drawRect(px, LOGICAL_W - 216, 46, 208, 108, 0.02, 0.03, 0.06, 0.88);
    batch.drawRect(px, LOGICAL_W - 216, 46, 208, 1, 0.32, 1.0, 0.62, 0.9);
    const x = LOGICAL_W - 210;
    batch.drawText(font, `DEV PROFILER [F9]  ${this.fps} FPS (${this.frameMs.toFixed(1)}MS)`, x, 52, 1, 0.42, 1.0, 0.65, 1);
    batch.drawText(font, `DRAWS:${s.drawCalls} LIGHTS:${s.lightsRendered} DUAL:${s.dualRendered ? 'Y' : 'N'}`, x, 64, 1, 0.82, 0.90, 0.98, 1);
    batch.drawText(font, `ROOM:${game.state.currentRoomId} POS:(${Math.round(p.x)},${Math.round(p.y)})`, x, 76, 1, 0.95, 0.88, 0.55, 1);
    batch.drawText(font, `REALITY:${game.state.reality === 0 ? 'VERDANT' : 'HOLLOW'} SHIFTS:${game.state.shiftCount}`, x, 88, 1, 0.55, 0.92, 1.0, 1);
    batch.drawText(font, `[1] HITBOX:${this.showHitboxes ? 'ON' : 'OFF'}  [2] SPLIT:${this.sideBySide ? 'ON' : 'OFF'}`, x, 102, 1, 0.86, 0.86, 0.94, 1);
    batch.drawText(font, `[3] UNLOCK ALL  [4] FORCE SHIFT`, x, 114, 1, 0.86, 0.86, 0.94, 1);
    batch.drawText(font, `[ / ] TELEPORT ROOMS`, x, 126, 1, 0.86, 0.86, 0.94, 1);
    batch.drawText(font, `SLUICE:${game.state.links.aqu_sluice_open ? 1 : 0} TEND:${game.state.links.can_tendrils_purged}/3 RES:${game.state.links.cit_resonator_v}/${game.state.links.cit_resonator_h}`, x, 138, 1, 0.72, 0.96, 0.80, 1);
  }
}
