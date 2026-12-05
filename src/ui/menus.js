// Title Screen (Dual-Reality Animated Split Crest), Pause, Settings/Accessibility,
// Controls Guide, and Playable Completion Ending Screen.

import { LOGICAL_H, LOGICAL_W } from '../game/constants.js';

export class MenuSystem {
  constructor() {
    this.screen = 'title'; // 'title', 'playing', 'pause', 'settings', 'controls', 'ending'
    this.returnTo = 'title';
    this.cursor = 0;
  }

  getTitleItems(hasSave) {
    const items = [];
    if (hasSave) items.push({ id: 'continue', label: 'CONTINUE JOURNEY' });
    items.push({ id: 'new', label: 'NEW JOURNEY' });
    items.push({ id: 'controls', label: 'CONTROLS' });
    items.push({ id: 'settings', label: 'SETTINGS & ACCESSIBILITY' });
    return items;
  }

  getPauseItems() {
    return [
      { id: 'resume', label: 'RESUME' },
      { id: 'map', label: 'WORLD MAP [M]' },
      { id: 'settings', label: 'SETTINGS & ACCESSIBILITY' },
      { id: 'controls', label: 'CONTROLS' },
      { id: 'respawn', label: 'RETURN TO LAST SHRINE' },
      { id: 'title', label: 'TITLE SCREEN' },
    ];
  }

  getSettingsItems(s) {
    return [
      { id: 'masterVol', label: `MASTER VOLUME: ${Math.round(s.masterVol * 100)}%` },
      { id: 'musicVol', label: `MUSIC VOLUME: ${Math.round(s.musicVol * 100)}%` },
      { id: 'sfxVol', label: `SFX VOLUME: ${Math.round(s.sfxVol * 100)}%` },
      { id: 'shadowQuality', label: `SHADOW QUALITY: ${['LOW', 'MEDIUM', 'HIGH'][s.shadowQuality]}` },
      { id: 'reducedShake', label: `REDUCED SCREEN SHAKE: ${s.reducedShake ? 'ON' : 'OFF'}` },
      { id: 'reducedFlash', label: `REDUCED FLASHING: ${s.reducedFlash ? 'ON' : 'OFF'}` },
      { id: 'reducedDistortion', label: `REDUCED WAVE DISTORTION: ${s.reducedDistortion ? 'ON' : 'OFF'}` },
      { id: 'highContrastBadge', label: `HIGH-CONTRAST REALITY BADGE: ${s.highContrastBadge ? 'ON' : 'OFF'}` },
      { id: 'back', label: 'BACK' },
    ];
  }

  update(input, game) {
    const state = game.state;
    if (this.screen === 'playing') return;

    if (this.screen === 'controls') {
      if (input.wasPressed('pause') || input.wasPressed('interact') || input.wasPressed('jump')) {
        this.screen = this.returnTo;
        this.cursor = 0;
      }
      return;
    }

    if (this.screen === 'ending') {
      if (input.wasPressed('interact') || input.wasPressed('jump') || input.wasPressed('pause')) {
        this.screen = 'title';
        this.cursor = 0;
      }
      return;
    }

    const items = this.screen === 'title'
      ? this.getTitleItems(state.hasSave())
      : this.screen === 'pause'
        ? this.getPauseItems()
        : this.getSettingsItems(state.settings);

    if (input.wasPressed('up')) {
      this.cursor = (this.cursor - 1 + items.length) % items.length;
      game.audio.playFootstep('crystal');
    }
    if (input.wasPressed('down')) {
      this.cursor = (this.cursor + 1) % items.length;
      game.audio.playFootstep('crystal');
    }

    const curr = items[this.cursor] || items[0];

    // Left / Right slider adjustments in Settings
    if (this.screen === 'settings' && (input.wasPressed('left') || input.wasPressed('right'))) {
      const dir = input.wasPressed('right') ? 1 : -1;
      this._adjustSetting(curr.id, dir, state, game.audio);
      return;
    }

    if (input.wasPressed('pause')) {
      if (this.screen === 'pause') {
        this.screen = 'playing';
      } else if (this.screen === 'settings') {
        this.screen = this.returnTo;
        this.cursor = 0;
      }
      return;
    }

    if (input.wasPressed('interact') || input.wasPressed('jump')) {
      game.audio.playMechanism();
      if (this.screen === 'title') {
        if (curr.id === 'new') {
          game.startNewGame();
          this.screen = 'playing';
        } else if (curr.id === 'continue') {
          game.continueGame();
          this.screen = 'playing';
        } else if (curr.id === 'controls') {
          this.returnTo = 'title';
          this.screen = 'controls';
        } else if (curr.id === 'settings') {
          this.returnTo = 'title';
          this.screen = 'settings';
          this.cursor = 0;
        }
      } else if (this.screen === 'pause') {
        if (curr.id === 'resume') {
          this.screen = 'playing';
        } else if (curr.id === 'map') {
          this.screen = 'playing';
          game.worldMap.open = true;
        } else if (curr.id === 'settings') {
          this.returnTo = 'pause';
          this.screen = 'settings';
          this.cursor = 0;
        } else if (curr.id === 'controls') {
          this.returnTo = 'pause';
          this.screen = 'controls';
        } else if (curr.id === 'respawn') {
          game.respawnAtShrine();
          this.screen = 'playing';
        } else if (curr.id === 'title') {
          this.screen = 'title';
          this.cursor = 0;
        }
      } else if (this.screen === 'settings') {
        if (curr.id === 'back') {
          this.screen = this.returnTo;
          this.cursor = 0;
        } else {
          this._adjustSetting(curr.id, 1, state, game.audio);
        }
      }
    }
  }

  _adjustSetting(id, dir, state, audio) {
    const s = state.settings;
    if (id === 'masterVol') s.masterVol = Math.max(0, Math.min(1, Math.round((s.masterVol + dir * 0.1) * 10) / 10));
    if (id === 'musicVol')  s.musicVol  = Math.max(0, Math.min(1, Math.round((s.musicVol + dir * 0.1) * 10) / 10));
    if (id === 'sfxVol')    s.sfxVol    = Math.max(0, Math.min(1, Math.round((s.sfxVol + dir * 0.1) * 10) / 10));
    if (id === 'shadowQuality') s.shadowQuality = (s.shadowQuality + dir + 3) % 3;
    if (id === 'reducedShake') s.reducedShake = !s.reducedShake;
    if (id === 'reducedFlash') s.reducedFlash = !s.reducedFlash;
    if (id === 'reducedDistortion') s.reducedDistortion = !s.reducedDistortion;
    if (id === 'highContrastBadge') s.highContrastBadge = !s.highContrastBadge;
    audio.settings.master = s.masterVol;
    audio.settings.music = s.musicVol;
    audio.settings.sfx = s.sfxVol;
    audio.applyVolumes();
  }

  render(batch, atlas, state, hud, time) {
    const px = atlas.sprites.px;
    const font = atlas.font;

    if (this.screen === 'title') {
      // Subtle translucent obsidian vignette behind monumental Dual-Reality FRACTURE title!
      batch.drawRect(px, 0, 0, LOGICAL_W, LOGICAL_H, 0.03, 0.035, 0.06, 0.28);

      // Dual-Reality Split Pixel Title Logo: "FRACTURE"
      // Left-shifted golden Verdant layer + Right-shifted electric cyan/violet Hollow layer!
      const title = 'FRACTURE';
      const scale = 5;
      const tw = batch.measureText(title, scale);
      const tx = (LOGICAL_W - tw) * 0.5;
      const ty = 56;
      const shimmer = Math.sin(time * 2.4) * 1.5;

      // Deep dark stone backing shadow
      batch.drawText(font, title, tx + 3, ty + 4, scale, 0.05, 0.04, 0.09, 0.92, false);
      // Hollow electric cyan-violet offset ghost
      batch.drawText(font, title, tx + 2 + shimmer * 0.4, ty - 1, scale, 0.42, 0.92, 1.0, 0.85, false, 0.9);
      // Verdant warm gilded sandstone foreground crest
      batch.drawText(font, title, tx - 1, ty, scale, 0.98, 0.85, 0.46, 0.96, false, 0.4);

      // Thin glowing horizontal dimensional crack slicing across the subtitle
      batch.drawRect(px, tx - 14, ty + 42, tw + 28, 1, 0.96, 0.82, 0.42, 0.9, 0.6);
      batch.drawRect(px, tx + tw * 0.45, ty + 42, tw * 0.55 + 14, 1, 0.44, 0.94, 1.0, 0.95, 0.8);

      const sub = 'BETWEEN TWO WORLDS';
      const sw = batch.measureText(sub, 2);
      batch.drawRect(px, (LOGICAL_W - sw) * 0.5 - 10, ty + 47, sw + 20, 20, 0.04, 0.05, 0.09, 0.62);
      batch.drawText(font, sub, (LOGICAL_W - sw) * 0.5, ty + 50, 2, 0.96, 0.98, 1.0, 0.98);

      const tag = 'ONE WORLD FLOURISHED. ONE WORLD FELL. YOU EXIST BETWEEN THEM.';
      const tagW = batch.measureText(tag, 1);
      batch.drawRect(px, (LOGICAL_W - tagW) * 0.5 - 8, ty + 70, tagW + 16, 13, 0.04, 0.05, 0.09, 0.58);
      batch.drawText(font, tag, (LOGICAL_W - tagW) * 0.5, ty + 73, 1, 0.86, 0.90, 0.96, 0.95);

      // Clean architectural menu list
      const items = this.getTitleItems(state.hasSave());
      const boxW = 228;
      const boxH = items.length * 22 + 20;
      const bx = (LOGICAL_W - boxW) * 0.5;
      const by = 186;
      batch.drawRect(px, bx, by, boxW, boxH, 0.04, 0.05, 0.09, 0.78);
      batch.drawRect(px, bx, by, boxW, 1, 0.95, 0.82, 0.42, 0.8);
      batch.drawRect(px, bx, by + boxH - 1, boxW, 1, 0.42, 0.92, 1.0, 0.8);

      items.forEach((it, idx) => {
        const sel = idx === this.cursor;
        const iy = by + 12 + idx * 22;
        if (sel) {
          batch.drawRect(px, bx + 8, iy - 3, boxW - 16, 15, 0.20, 0.30, 0.42, 0.72);
          batch.drawRect(px, bx + 8, iy - 3, 3, 15, 0.46, 0.95, 1.0, 1.0, 0.8);
        }
        const lw = batch.measureText(it.label, 1);
        batch.drawText(
          font, it.label, (LOGICAL_W - lw) * 0.5, iy + 1, 1,
          sel ? 1.0 : 0.76, sel ? 0.94 : 0.80, sel ? 0.64 : 0.88, 1.0
        );
      });

      const foot = '[UP/DOWN] SELECT   [ENTER / SPACE] CONFIRM   [F9] DEV TOOLS';
      const fw = batch.measureText(foot, 1);
      batch.drawText(font, foot, (LOGICAL_W - fw) * 0.5, LOGICAL_H - 18, 1, 0.74, 0.80, 0.88, 0.80);
      return;
    }

    if (this.screen === 'pause' || this.screen === 'settings') {
      batch.drawRect(px, 0, 0, LOGICAL_W, LOGICAL_H, 0.03, 0.04, 0.07, 0.72);
      const isSet = this.screen === 'settings';
      const items = isSet ? this.getSettingsItems(state.settings) : this.getPauseItems();
      const boxW = isSet ? 340 : 240;
      const boxH = items.length * 20 + 44;
      const bx = (LOGICAL_W - boxW) * 0.5;
      const by = (LOGICAL_H - boxH) * 0.5;
      batch.drawRect(px, bx, by, boxW, boxH, 0.05, 0.06, 0.11, 0.94);
      batch.drawRect(px, bx, by, boxW, 2, 0.96, 0.82, 0.42, 0.9);
      batch.drawRect(px, bx, by + boxH - 2, boxW, 2, 0.44, 0.92, 1.0, 0.9);

      const header = isSet ? 'SETTINGS & ACCESSIBILITY' : 'PAUSED';
      const hw = batch.measureText(header, 2);
      batch.drawText(font, header, (LOGICAL_W - hw) * 0.5, by + 12, 2, 1.0, 0.92, 0.62, 1.0);

      items.forEach((it, idx) => {
        const sel = idx === this.cursor;
        const iy = by + 36 + idx * 20;
        if (sel) {
          batch.drawRect(px, bx + 10, iy - 3, boxW - 20, 14, 0.18, 0.28, 0.40, 0.8);
          batch.drawRect(px, bx + 10, iy - 3, 3, 14, 0.46, 0.95, 1.0, 1.0, 0.8);
        }
        batch.drawText(
          font, it.label, bx + 20, iy, 1,
          sel ? 1.0 : 0.78, sel ? 0.94 : 0.82, sel ? 0.66 : 0.90, 1.0
        );
      });
      return;
    }

    if (this.screen === 'controls') {
      batch.drawRect(px, 0, 0, LOGICAL_W, LOGICAL_H, 0.03, 0.04, 0.07, 0.82);
      const bx = 92, by = 40, bw = 456, bh = 278;
      batch.drawRect(px, bx, by, bw, bh, 0.05, 0.06, 0.11, 0.95);
      batch.drawRect(px, bx, by, bw, 2, 0.46, 0.92, 1.0, 0.95);
      const h = 'CONTROLS & DIMENSIONAL ABILITIES';
      batch.drawText(font, h, (LOGICAL_W - batch.measureText(h, 2)) * 0.5, by + 12, 2, 1.0, 0.90, 0.56, 1.0);
      const rows = [
        ['MOVE / CLIMB',       'A / D / ARROW KEYS'],
        ['JUMP / WALL-JUMP',   'SPACE / Z / W / UP'],
        ['DIMENSIONAL BLADE',  'J / X / LEFT CLICK (HOLD UP OR DOWN IN AIR)'],
        ['FRACTURE SHIFT',     'SHIFT / Q / K  (SWITCH VERDANT <-> HOLLOW)'],
        ['ECHO SIGHT',         'E / TAB / I    (REVEAL ALTERNATE REALITY)'],
        ['PHASE DASH',         'C / L / R-CLICK (CROSS BARRIERS & DODGE)'],
        ['REALITY ANCHOR',     'R / U          (KEEP OBJECT ACROSS SHIFTS)'],
        ['CONVERGENCE',        'F / O          (UNITE BOTH REALITIES)'],
        ['INTERACT / SAVE',    'ENTER / W / UP AT SHRINES & MURALS'],
        ['WORLD MAP / PAUSE',  'M (MAP)  /  ESC OR P (PAUSE)  /  F9 (DEV)'],
      ];
      rows.forEach(([k, v], i) => {
        const y = by + 44 + i * 20;
        batch.drawText(font, k, bx + 18, y, 1, 0.98, 0.84, 0.48, 1.0);
        batch.drawText(font, v, bx + 158, y, 1, 0.84, 0.92, 0.98, 0.95);
      });
      const close = '[ENTER / SPACE / ESC] BACK';
      batch.drawText(font, close, (LOGICAL_W - batch.measureText(close, 1)) * 0.5, by + bh - 18, 1, 0.54, 0.92, 1.0, 1.0);
      return;
    }

    if (this.screen === 'ending' && hud.endingData) {
      const e = hud.endingData;
      batch.drawRect(px, 0, 0, LOGICAL_W, LOGICAL_H, 0.04, 0.04, 0.08, 0.86);
      batch.drawRect(px, 76, 40, LOGICAL_W - 152, LOGICAL_H - 80, 0.06, 0.07, 0.12, 0.94);
      batch.drawRect(px, 76, 40, LOGICAL_W - 152, 2, 1.0, 0.86, 0.44, 1.0, 0.8);
      batch.drawRect(px, 76, LOGICAL_H - 42, LOGICAL_W - 152, 2, 0.46, 0.94, 1.0, 1.0, 0.8);

      const t1 = 'AETHERIS RESTORED';
      batch.drawText(font, t1, (LOGICAL_W - batch.measureText(t1, 3)) * 0.5, 58, 3, 1.0, 0.90, 0.54, 1.0);
      const poem = [
        'THE FRACTURED LOOM FALLS SILENT UNDER ONE UNIFIED SKY.',
        'THE VERDANT\'S ROOTS EMBRACE THE HOLLOW\'S SHATTERED SPIRES.',
        'NEITHER WORLD IS LOST. THE DRIFTER WALKS BEYOND THE SEAM.',
      ];
      poem.forEach((l, i) => {
        batch.drawText(font, l, (LOGICAL_W - batch.measureText(l, 1)) * 0.5, 102 + i * 16, 1, 0.90, 0.94, 0.98, 0.95);
      });

      const mins = Math.floor(e.playTime / 60);
      const secs = Math.floor(e.playTime % 60).toString().padStart(2, '0');
      const stats = [
        `JOURNEY TIME: ${mins}M ${secs}S`,
        `REALITY SHIFTS PERFORMED: ${e.shifts}`,
        `HEALTH SHARDS FOUND: ${e.shards}/4`,
        `ANCIENT MURALS READ: ${e.murals}/6`,
        `RESPAWNS: ${e.deaths}`,
      ];
      stats.forEach((s, i) => {
        batch.drawText(font, s, (LOGICAL_W - batch.measureText(s, 1)) * 0.5, 174 + i * 16, 1, 0.56, 0.92, 1.0, 1.0);
      });

      const back = 'THANK YOU FOR PLAYING FRACTURE — [ENTER] TITLE SCREEN';
      batch.drawText(font, back, (LOGICAL_W - batch.measureText(back, 1)) * 0.5, LOGICAL_H - 64, 1, 1.0, 0.88, 0.52, 1.0);
    }
  }
}
