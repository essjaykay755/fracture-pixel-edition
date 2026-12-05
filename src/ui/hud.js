// Minimal Diegetic Pixel-Art HUD, Boss Bar, Inscriptions & Ability Unlock Banners.
// Rendered inside the 640x360 WebGL 2 composite for crisp pixel consistency.

import { ABILITY, LOGICAL_H, LOGICAL_W, REALITY } from '../game/constants.js';

export class HudOverlay {
  constructor() {
    this.bannerText = '';
    this.bannerTimer = 0;
    this.roomBanner = '';
    this.roomBannerTimer = 0;
    this.unlockModal = null;   // { title, subtitle, hint, timer }
    this.inscription = null;   // { title, lines }
    this.activePrompt = null;  // { x, y, text }
    this.endingData = null;
  }

  showBanner(text, dur = 3.2) {
    this.bannerText = text;
    this.bannerTimer = dur;
  }

  showRoomName(name) {
    this.roomBanner = name;
    this.roomBannerTimer = 2.6;
  }

  showAbilityUnlock(title, subtitle, hint) {
    this.unlockModal = { title, subtitle, hint, timer: 4.8 };
  }

  showInscription(title, lines) {
    this.inscription = { title, lines };
  }

  dismissInscription() {
    this.inscription = null;
  }

  triggerEnding(state) {
    this.endingData = {
      playTime: state.playTime,
      shifts: state.shiftCount,
      shards: state.collectedShards.size,
      murals: state.readMurals.size,
      deaths: state.deaths,
    };
  }

  update(dt, input) {
    if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    if (this.roomBannerTimer > 0) this.roomBannerTimer = Math.max(0, this.roomBannerTimer - dt);
    if (this.unlockModal) {
      this.unlockModal.timer -= dt;
      if (this.unlockModal.timer <= 0) this.unlockModal = null;
    }
    if (this.inscription && (input.wasPressed('interact') || input.wasPressed('jump') || input.wasPressed('pause'))) {
      this.inscription = null;
    }
  }

  render(batch, atlas, state, player, boss, camX, camY, time) {
    const px = atlas.sprites.px;
    const font = atlas.font;
    const isH = state.reality === REALITY.HOLLOW;

    // 1. TOP-LEFT: Active Reality Medallion + Health Shards + Fragment Counter
    const hc = state.settings.highContrastBadge;
    batch.drawRect(px, 8, 8, hc ? 148 : 134, 34, 0.05, 0.06, 0.10, hc ? 0.90 : 0.62);
    batch.drawRect(px, 8, 8, hc ? 148 : 134, 1, isH ? 0.48 : 0.92, isH ? 0.88 : 0.76, isH ? 1.0 : 0.36, 0.85, 0.5);

    // Distinct shape & color Medallion (Sun-Leaf vs Cracked Diamond!)
    const med = isH ? atlas.sprites.icon_medallion_h : atlas.sprites.icon_medallion_v;
    batch.draw(med, 12, 13, 20, 20);

    // Reality Label
    batch.drawText(
      font,
      isH ? 'THE HOLLOW' : 'THE VERDANT',
      37, 13, 1,
      isH ? 0.62 : 1.0,
      isH ? 0.92 : 0.88,
      isH ? 1.0 : 0.55,
      1.0
    );

    // Health Shards Row
    for (let i = 0; i < state.maxHp; i++) {
      const filled = i < state.hp;
      const sx = 37 + i * 11;
      const sy = 24;
      if (filled) {
        batch.draw(atlas.sprites.icon_shard, sx, sy, 10, 10, { emisBoost: 0.3 });
      } else {
        batch.drawRect(px, sx + 2, sy + 2, 6, 6, 0.18, 0.20, 0.28, 0.85);
        batch.drawRect(px, sx + 3, sy + 3, 4, 4, 0.08, 0.09, 0.14, 0.9);
      }
    }

    // Resonance Fragments Badge (top-right subtle counter + Map hint)
    const frags = state.fragmentCount();
    batch.drawRect(px, LOGICAL_W - 116, 8, 108, 22, 0.05, 0.06, 0.10, 0.62);
    batch.draw(atlas.sprites.icon_fragment, LOGICAL_W - 112, 11, 14, 14, { emisBoost: frags > 0 ? 0.45 : 0 });
    batch.drawText(font, `FRAGS ${frags}/3`, LOGICAL_W - 94, 15, 1, 0.96, 0.86, 0.52, 0.95);
    batch.drawText(font, '[M] MAP', LOGICAL_W - 56, 34, 1, 0.72, 0.78, 0.88, 0.75);

    // 2. BOTTOM-LEFT: Unlocked Dimensional Ability Bar (clean & diegetic!)
    const abList = [
      { id: ABILITY.SHIFT,       label: 'Q', name: 'SHIFT', active: player.waveActive, cd: player.shiftCooldown / 0.18, col: [0.45, 0.94, 1.0] },
      { id: ABILITY.ECHO,        label: 'E', name: 'ECHO',  active: player.echoTimer > 0, cd: 0, fill: player.echoTimer / 4.5, col: [0.55, 0.92, 0.96] },
      { id: ABILITY.DASH,        label: 'C', name: 'DASH',  active: player.dashTimer > 0, cd: player.dashCooldown / 0.52, col: [0.65, 0.82, 1.0] },
      { id: ABILITY.ANCHOR,      label: 'R', name: 'ANCHR', active: player.anchorTimer > 0, cd: 0, fill: player.anchorTimer / 7.0, col: [1.0, 0.85, 0.38] },
      { id: ABILITY.CONVERGENCE, label: 'F', name: 'CONVG', active: player.convergenceTimer > 0, cd: player.convergenceCooldown / 9.5, fill: player.convergenceTimer / 6.5, col: [0.88, 0.56, 1.0] },
    ];
    let ax = 10;
    for (const ab of abList) {
      if (!state.hasAbility(ab.id)) continue;
      const ready = ab.cd <= 0.01;
      batch.drawRect(px, ax, LOGICAL_H - 30, 44, 22, 0.05, 0.06, 0.11, 0.76);
      const borderAlpha = ab.active ? 1.0 : (ready ? 0.72 : 0.25);
      batch.drawRect(px, ax, LOGICAL_H - 30, 44, 1, ab.col[0], ab.col[1], ab.col[2], borderAlpha, ab.active ? 0.9 : 0.3);
      if (ab.fill > 0) {
        batch.drawRect(px, ax + 1, LOGICAL_H - 11, Math.round(42 * ab.fill), 2, ab.col[0], ab.col[1], ab.col[2], 0.95, 0.8);
      } else if (ab.cd > 0) {
        batch.drawRect(px, ax + 1, LOGICAL_H - 11, Math.round(42 * (1 - ab.cd)), 2, 0.45, 0.5, 0.62, 0.7);
      }
      batch.drawText(font, `[${ab.label}]`, ax + 4, LOGICAL_H - 27, 1, ab.col[0], ab.col[1], ab.col[2], ready ? 1.0 : 0.45);
      batch.drawText(font, ab.name, ax + 4, LOGICAL_H - 19, 1, 0.92, 0.94, 0.96, ready ? 0.92 : 0.4);
      ax += 48;
    }

    // Gentle onboarding control footer ONLY in Room 1 before full ability bar fills bottom-left
    if (state.currentRoomId === 'obs_1' && ax <= 110) {
      const hint = state.hasAbility(ABILITY.SHIFT)
        ? '[SHIFT/Q] FRACTURE SHIFT   [J/CLICK] BLADE   [SPACE] JUMP'
        : '[A/D] MOVE   [SPACE] JUMP   [J/CLICK] BLADE   [ENTER] INTERACT';
      const w = batch.measureText(hint, 1);
      const hx = Math.max(ax + 8, (LOGICAL_W - w) * 0.5);
      batch.drawRect(px, hx - 8, LOGICAL_H - 20, w + 16, 13, 0.04, 0.05, 0.09, 0.72);
      batch.drawText(font, hint, hx, LOGICAL_H - 17, 1, 0.88, 0.90, 0.92, 0.92);
    }

    // 3. TOP-CENTER: Boss Health Bar (Twin Sentinel / Fractured Architect)
    if (boss && !boss.defeated) {
      const barW = 260;
      const bx = (LOGICAL_W - barW) * 0.5;
      batch.drawRect(px, bx - 6, 10, barW + 12, 26, 0.05, 0.05, 0.10, 0.80);
      const nw = batch.measureText(boss.name, 1);
      batch.drawText(font, boss.name, (LOGICAL_W - nw) * 0.5, 13, 1, 1.0, 0.92, 0.72, 1.0);
      batch.drawRect(px, bx, 24, barW, 7, 0.14, 0.12, 0.20, 0.95);
      const ratio = Math.max(0, boss.hp / boss.maxHp);
      const col = boss.kind === 'architect' && boss.phase === 2
        ? [0.85, 0.42, 1.0]
        : (isH ? [0.42, 0.88, 1.0] : [0.98, 0.72, 0.28]);
      batch.drawRect(px, bx + 1, 25, Math.round((barW - 2) * ratio), 5, col[0], col[1], col[2], 1.0, 0.65);
    }

    // 4. World-Space Floating Interaction Prompt above Shrines / Murals / Loom Crown
    if (this.activePrompt && !this.inscription) {
      const sx = Math.round(this.activePrompt.x - camX);
      const sy = Math.round(this.activePrompt.y - camY + Math.sin(time * 5) * 2);
      const tw = batch.measureText(this.activePrompt.text, 1);
      const tx = Math.max(12, Math.min(LOGICAL_W - tw - 12, sx - tw * 0.5));
      const ty = Math.max(36, Math.min(LOGICAL_H - 42, sy - 14));
      batch.drawRect(px, tx - 5, ty - 3, tw + 10, 13, 0.05, 0.06, 0.11, 0.82);
      batch.drawText(font, this.activePrompt.text, tx, ty, 1, 1.0, 0.94, 0.68, 1.0);
    }

    // 5. Room Discovery Title Banner
    if (this.roomBannerTimer > 0 && !boss) {
      const a = Math.min(1, this.roomBannerTimer * 1.5);
      const tw = batch.measureText(this.roomBanner, 1);
      const tx = (LOGICAL_W - tw) * 0.5;
      batch.drawRect(px, tx - 14, 44, tw + 28, 15, 0.05, 0.06, 0.10, a * 0.7);
      batch.drawText(font, this.roomBanner, tx, 48, 1, 0.96, 0.92, 0.82, a);
    }

    // 6. Status / Cross-Link Event Banner
    if (this.bannerTimer > 0) {
      const a = Math.min(1, this.bannerTimer * 1.4);
      const tw = batch.measureText(this.bannerText, 1);
      const tx = (LOGICAL_W - tw) * 0.5;
      batch.drawRect(px, tx - 10, LOGICAL_H - 52, tw + 20, 15, 0.05, 0.06, 0.12, a * 0.84);
      batch.drawRect(px, tx - 10, LOGICAL_H - 52, tw + 20, 1, 0.48, 0.92, 1.0, a * 0.9, 0.5);
      batch.drawText(font, this.bannerText, tx, LOGICAL_H - 48, 1, 0.86, 0.96, 1.0, a);
    }

    // 7. Ability / Resonance Fragment Unlock Showcase Banner
    if (this.unlockModal) {
      const u = this.unlockModal;
      const a = Math.min(1, u.timer * 1.6);
      batch.drawRect(px, 80, 74, LOGICAL_W - 160, 62, 0.04, 0.05, 0.10, a * 0.90);
      batch.drawRect(px, 80, 74, LOGICAL_W - 160, 2, 1.0, 0.84, 0.38, a, 0.8);
      batch.drawRect(px, 80, 134, LOGICAL_W - 160, 2, 0.45, 0.94, 1.0, a, 0.8);
      const w1 = batch.measureText(u.title, 2);
      const w2 = batch.measureText(u.subtitle, 1);
      const w3 = batch.measureText(u.hint, 1);
      batch.drawText(font, u.title, (LOGICAL_W - w1) * 0.5, 84, 2, 1.0, 0.90, 0.54, a);
      batch.drawText(font, u.subtitle, (LOGICAL_W - w2) * 0.5, 105, 1, 0.92, 0.96, 1.0, a);
      batch.drawText(font, u.hint, (LOGICAL_W - w3) * 0.5, 120, 1, 0.55, 0.94, 1.0, a);
    }

    // 8. Ancient Lore Mural / Ghost Memory Inscription Box
    if (this.inscription) {
      const ins = this.inscription;
      const boxW = 460;
      const boxH = 38 + ins.lines.length * 14;
      const bx = (LOGICAL_W - boxW) * 0.5;
      const by = LOGICAL_H - boxH - 36;
      batch.drawRect(px, bx, by, boxW, boxH, 0.04, 0.05, 0.09, 0.92);
      batch.drawRect(px, bx, by, boxW, 2, 0.94, 0.80, 0.42, 0.95, 0.5);
      batch.drawRect(px, bx, by + boxH - 1, boxW, 1, 0.46, 0.86, 0.94, 0.8);
      batch.drawText(font, ins.title, bx + 14, by + 10, 1, 1.0, 0.88, 0.50, 1.0);
      ins.lines.forEach((line, idx) => {
        batch.drawText(font, line, bx + 14, by + 26 + idx * 13, 1, 0.90, 0.92, 0.96, 0.95);
      });
      batch.drawText(font, '[ENTER / SPACE TO CLOSE]', bx + boxW - 148, by + boxH - 12, 1, 0.62, 0.84, 0.94, 0.85);
    }
  }
}
