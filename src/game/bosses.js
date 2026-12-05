// Boss Encounters:
// 1. THE TWIN SENTINEL (Region III — Sentinel Vault, 240 HP, Dual-Reality Form & Arena Mechanics)
// 2. THE FRACTURED ARCHITECT (Region V — The Fractured Loom, 380 HP, 3 Phases + Convergence Finale!)

import { aabbOverlap } from '../engine/math.js';
import { PHYSICS, REALITY } from './constants.js';

export class BossController {
  constructor() {
    this.active = null;
    this.projectiles = [];
    this.shockwaves = [];
  }

  clear() {
    this.active = null;
    this.projectiles = [];
    this.shockwaves = [];
  }

  spawnForRoom(room, state) {
    this.clear();
    if (room.id === 'aqu_3' && !state.links.aqu_boss_defeated) {
      this.active = {
        kind: 'twin_sentinel',
        name: 'THE TWIN SENTINEL',
        subtitle: 'GUARDIAN OF TWO CURRENTS',
        x: 560, y: 244, w: 46, h: 60,
        vx: 0, vy: 0, facing: -1,
        hp: 240, maxHp: 240,
        phase: 0,
        state: 'IDLE',
        timer: 1.0,
        shiftTimer: 13.0,
        flashTimer: 0,
        animTime: 0,
        laserActive: 0,
        laserY: 270,
        defeated: false,
      };
    } else if (room.id === 'cor_3' && !state.links.architect_defeated) {
      this.active = {
        kind: 'architect',
        name: 'THE FRACTURED ARCHITECT',
        subtitle: 'WEAVER OF THE SEAM',
        x: 455, y: 150, w: 54, h: 68,
        homeX: 455, homeY: 145,
        vx: 0, vy: 0, facing: -1,
        hp: 380, maxHp: 380,
        phase: 0, // 0 (>66%), 1 (66..33%), 2 (<33% requires Convergence!)
        state: 'HOVER',
        timer: 1.2,
        flashTimer: 0,
        animTime: 0,
        beamAngle: 0,
        beamActive: 0,
        defeated: false,
      };
    }
  }

  update(dt, player, collider, state, room, particles, camera, audio, ui, game) {
    if (!this.active || this.active.defeated) return;
    const b = this.active;
    b.animTime += dt;
    b.flashTimer = Math.max(0, b.flashTimer - dt);

    if (b.kind === 'twin_sentinel') {
      this._updateTwinSentinel(dt, b, player, collider, state, room, particles, camera, audio, ui, game);
    } else {
      this._updateArchitect(dt, b, player, state, room, particles, camera, audio, ui, game);
    }

    // Update boss projectiles & shockwaves
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }
      if (p.reality !== 2 && p.reality !== state.reality) continue;
      if (player.invulnTimer <= 0 && aabbOverlap(player, { x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 })) {
        player.takeDamage(1, Math.sign(p.vx) || 1, state, particles, camera, audio);
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      s.x += s.vx * dt;
      if (s.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      if (s.reality !== 2 && s.reality !== state.reality) continue;
      if (player.invulnTimer <= 0 && aabbOverlap(player, { x: s.x, y: s.y, w: s.w, h: s.h })) {
        player.takeDamage(1, Math.sign(s.vx) || 1, state, particles, camera, audio);
      }
    }
  }

  _updateTwinSentinel(dt, b, player, collider, state, room, particles, camera, audio, ui, game) {
    const pC = player.getCenter();
    const bCx = b.x + b.w * 0.5;
    const bCy = b.y + b.h * 0.5;
    const dx = pC.x - bCx;
    const reality = state.reality;

    b.phase = b.hp < b.maxHp * 0.5 ? 1 : 0;
    b.laserActive = Math.max(0, b.laserActive - dt);

    // Phase 2: Sentinel triggers telegraphed Arena Reality Shifts!
    if (b.phase === 1) {
      b.shiftTimer -= dt;
      if (b.shiftTimer <= 0) {
        b.shiftTimer = 13.5;
        player.tryFractureShift(collider, state, room, particles, camera, audio, true);
        ui.showBanner('THE TWIN SENTINEL RENDS THE VAULT!');
      }
    }

    b.timer -= dt;
    if (b.state === 'IDLE') {
      b.facing = dx >= 0 ? 1 : -1;
      b.vx = b.facing * (b.phase === 1 ? 48 : 34);
      if (b.timer <= 0) {
        b.state = 'TELEGRAPH';
        b.timer = b.phase === 1 ? 0.52 : 0.65;
        b.vx = 0;
        b.nextAttack = reality === REALITY.VERDANT
          ? (Math.random() < 0.55 ? 'SOLAR_SLAM' : 'HALBERD_LUNGE')
          : (Math.random() < 0.55 ? 'RIFT_BARRAGE' : 'RIFT_LASER');
        if (audio) audio.playEnemyTelegraph();
      }
    } else if (b.state === 'TELEGRAPH') {
      if (b.timer <= 0) {
        b.state = 'ATTACK';
        if (b.nextAttack === 'SOLAR_SLAM') {
          if (camera) camera.addShake(4.8, 0.25, 0, 1, state.settings.reducedShake);
          if (audio) audio.playHit(true);
          this.shockwaves.push({ x: bCx - 16, y: b.y + b.h - 14, w: 18, h: 14, vx: -165, life: 2.2, reality: REALITY.VERDANT, color: 'gold' });
          this.shockwaves.push({ x: bCx, y: b.y + b.h - 14, w: 18, h: 14, vx: 165, life: 2.2, reality: REALITY.VERDANT, color: 'gold' });
          b.timer = 0.72;
        } else if (b.nextAttack === 'HALBERD_LUNGE') {
          b.vx = b.facing * 195;
          b.timer = 0.45;
        } else if (b.nextAttack === 'RIFT_BARRAGE') {
          const baseA = Math.atan2(pC.y - bCy, dx);
          for (let k = -2; k <= 2; k++) {
            const a = baseA + k * 0.22;
            this.projectiles.push({ x: bCx, y: bCy, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, r: 5, life: 3.0, reality: REALITY.HOLLOW, color: 'violet' });
          }
          if (audio) audio.playDash();
          b.timer = 0.65;
        } else if (b.nextAttack === 'RIFT_LASER') {
          b.laserActive = 0.85;
          b.laserY = pC.y;
          if (audio) audio.playConvergence();
          b.timer = 0.90;
        }
      }
    } else if (b.state === 'ATTACK') {
      if (b.nextAttack === 'HALBERD_LUNGE') b.vx *= 0.94;
      // Check Hollow horizontal Rift Laser (blocked by shifting to Verdant!)
      if (b.laserActive > 0 && reality === REALITY.HOLLOW && player.invulnTimer <= 0) {
        if (Math.abs(pC.y - b.laserY) < 12) {
          player.takeDamage(1, b.facing, state, particles, camera, audio);
        }
      }
      if (b.timer <= 0) {
        b.state = 'RECOVER';
        b.vx = 0;
        b.timer = b.phase === 1 ? 0.65 : 0.88;
      }
    } else if (b.state === 'RECOVER') {
      if (b.timer <= 0) {
        b.state = 'IDLE';
        b.timer = 1.05;
      }
    }

    // Keep Sentinel grounded inside vault floor
    b.vy = Math.min(300, b.vy + 680 * dt);
    const col = collider.moveAndCollide(b, b.vx * dt, b.vy * dt, REALITY.VERDANT, {});
    if (col.onGround) b.vy = 0;
    if (b.x < 128) b.x = 128;
    if (b.x > 700) b.x = 700;

    // Player melee vs Twin Sentinel (Verdant armored 0.5x vs Hollow exposed core 1.5x!)
    const hit = player.getAttackHitbox();
    if (hit && !player.attackHitSet.has('boss') && aabbOverlap(hit, b)) {
      player.attackHitSet.add('boss');
      const mult = reality === REALITY.HOLLOW ? 1.5 : (b.state === 'RECOVER' ? 0.85 : 0.45);
      const dmg = Math.max(4, Math.round(hit.dmg * mult));
      b.hp -= dmg;
      b.flashTimer = 0.14;
      if (player.attackDir === 'down') {
        player.vy = PHYSICS.POGO_VY;
        player.dashCanAir = true;
      }
      if (audio) audio.playHit(reality === REALITY.HOLLOW);
      if (game) game.triggerHitStop(0.055);
      if (camera) camera.addShake(3.0, 0.14, player.facing, 0, state.settings.reducedShake);
      particles.emitBurst(bCx, bCy, 14, {
        r: reality === 1 ? 0.45 : 1.0,
        g: reality === 1 ? 0.94 : 0.84,
        b: reality === 1 ? 1.0 : 0.40,
        emis: 1.0, minSpd: 50, maxSpd: 155, life: 0.4, gravity: 90,
      });

      if (b.hp <= 0) {
        b.defeated = true;
        state.links.aqu_boss_defeated = true;
        state.fragments.aqueduct = true;
        if (state.fragmentCount() >= 3) state.links.core_seal_open = true;
        this.projectiles.length = 0;
        this.shockwaves.length = 0;
        if (audio) audio.playAbilityUnlock();
        if (camera) camera.addShake(6.0, 0.45, 0, 0, state.settings.reducedShake);
        particles.emitBurst(bCx, bCy, 48, {
          r: 0.65, g: 0.92, b: 1.0, emis: 1.0, minSpd: 55, maxSpd: 210, life: 0.85, gravity: 50,
        });
        ui.showAbilityUnlock(
          'THE TWIN SENTINEL VANQUISHED',
          'RESONANCE FRAGMENT: AQUEDUCT CORE RECOVERED',
          'EASTERN ASCENT TO THE CITY OF ECHOES UNSEALED'
        );
        state.save();
      }
    }

    if (!b.defeated && player.invulnTimer <= 0 && aabbOverlap(player, { x: b.x + 6, y: b.y + 8, w: b.w - 12, h: b.h - 10 })) {
      player.takeDamage(1, dx >= 0 ? 1 : -1, state, particles, camera, audio);
    }
  }

  _updateArchitect(dt, b, player, state, room, particles, camera, audio, ui, game) {
    const pC = player.getCenter();
    const bCx = b.x + b.w * 0.5;
    const bCy = b.y + b.h * 0.5;
    const hpRatio = b.hp / b.maxHp;
    const prevPhase = b.phase;
    b.phase = hpRatio > 0.66 ? 0 : hpRatio > 0.33 ? 1 : 2;

    if (b.phase !== prevPhase) {
      if (audio) audio.playConvergence();
      if (camera) camera.addShake(5.5, 0.38, 0, 0, state.settings.reducedShake);
      if (b.phase === 1) {
        ui.showBanner('PHASE II — THE ARCHITECT TEARS THE LOOM BETWEEN REALMS!');
      } else if (b.phase === 2) {
        ui.showBanner('PHASE III — SHROUDED IN DUALITY! USE CONVERGENCE [F] TO SHATTER THE BARRIER!');
        player.convergenceCooldown = 0; // Ensure player can immediately deploy Convergence!
      }
    }

    // Majestic levitating figure-8 glide across the Fractured Loom chamber
    const spd = 0.8 + b.phase * 0.35;
    const goalX = b.homeX + Math.sin(b.animTime * spd) * 165;
    const goalY = b.homeY + Math.sin(b.animTime * spd * 1.8) * 44;
    b.x += (goalX - b.x) * Math.min(1, dt * 3.0);
    b.y += (goalY - b.y) * Math.min(1, dt * 3.0);
    b.facing = pC.x >= bCx ? 1 : -1;

    b.timer -= dt;
    if (b.timer <= 0) {
      if (b.phase === 0) {
        // Phase I: Alternating Verdant Astral Ring & Hollow Rift Fan
        const count = 8;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + b.animTime;
          const isH = i % 2 === 1;
          this.projectiles.push({
            x: bCx, y: bCy, vx: Math.cos(a) * 115, vy: Math.sin(a) * 115,
            r: 5, life: 3.4, reality: isH ? REALITY.HOLLOW : REALITY.VERDANT, color: isH ? 'violet' : 'gold',
          });
        }
        if (audio) audio.playEnemyTelegraph();
        b.timer = 2.1;
      } else if (b.phase === 1) {
        // Phase II: Dual-world vertical wave + aimed rift lance!
        const ang = Math.atan2(pC.y - bCy, pC.x - bCx);
        for (const off of [-0.28, 0, 0.28]) {
          this.projectiles.push({
            x: bCx, y: bCy, vx: Math.cos(ang + off) * 155, vy: Math.sin(ang + off) * 155,
            r: 5, life: 3.0, reality: 2, color: 'cyan',
          });
        }
        this.shockwaves.push({ x: 80, y: 318, w: 22, h: 18, vx: 175, life: 4.5, reality: state.reality, color: 'violet' });
        if (audio) audio.playDash();
        b.timer = 1.85;
      } else {
        // Phase III: Intersecting golden/violet spiral orbs!
        for (let i = 0; i < 6; i++) {
          const a = b.animTime * 2.2 + (i * Math.PI) / 3;
          this.projectiles.push({
            x: bCx, y: bCy, vx: Math.cos(a) * 125, vy: Math.sin(a) * 125,
            r: 5, life: 3.2, reality: 2, color: i % 2 === 0 ? 'gold' : 'violet',
          });
        }
        if (audio) audio.playEnemyTelegraph();
        b.timer = 1.65;
      }
    }

    // Player melee vs Fractured Architect
    const hit = player.getAttackHitbox();
    if (hit && !player.attackHitSet.has('boss') && aabbOverlap(hit, b)) {
      player.attackHitSet.add('boss');
      // Phase III requires Convergence active to shatter dual-reality shield!
      if (b.phase === 2 && player.convergenceTimer <= 0) {
        if (audio) audio.playShiftRejected();
        particles.emitBurst(bCx, bCy, 12, { r: 0.78, g: 0.45, b: 1.0, emis: 1.0, minSpd: 45, maxSpd: 120, life: 0.3, gravity: 0 });
        ui.showBanner('DUAL-REALITY BARRIER! ACTIVATE CONVERGENCE [F] TO STRIKE!');
        player.convergenceCooldown = Math.min(player.convergenceCooldown, 0.4);
      } else {
        const mult = b.phase === 2 ? 1.6 : 1.15;
        b.hp -= Math.round(hit.dmg * mult);
        b.flashTimer = 0.14;
        if (player.attackDir === 'down') {
          player.vy = PHYSICS.POGO_VY;
          player.dashCanAir = true;
        }
        if (audio) audio.playHit(true);
        if (game) game.triggerHitStop(0.06);
        if (camera) camera.addShake(3.4, 0.15, player.facing, 0, state.settings.reducedShake);
        particles.emitBurst(bCx, bCy, 18, {
          r: 1.0, g: 0.88, b: 0.55, emis: 1.0, minSpd: 55, maxSpd: 165, life: 0.42, gravity: 30,
        });

        if (b.hp <= 0) {
          b.defeated = true;
          state.links.architect_defeated = true;
          this.projectiles.length = 0;
          this.shockwaves.length = 0;
          if (audio) audio.playAbilityUnlock();
          if (camera) camera.addShake(7.0, 0.55, 0, 0, state.settings.reducedShake);
          particles.emitBurst(bCx, bCy, 64, {
            r: 1.0, g: 0.90, b: 0.62, emis: 1.0, minSpd: 60, maxSpd: 240, life: 1.1, gravity: -15,
          });
          ui.showAbilityUnlock(
            'THE ARCHITECT RELEASED',
            'THE FRACTURED LOOM REBUILDS AROUND YOU',
            'ASCEND THE CONVERGING STEPS TO MEND REALITY'
          );
          state.save();
        }
      }
    }

    if (!b.defeated && player.invulnTimer <= 0 && aabbOverlap(player, { x: b.x + 8, y: b.y + 8, w: b.w - 16, h: b.h - 16 })) {
      player.takeDamage(1, pC.x >= bCx ? 1 : -1, state, particles, camera, audio);
    }
  }

  render(batch, sprites, reality, time, lights) {
    if (this.active && !this.active.defeated) {
      const b = this.active;
      const f = Math.floor(b.animTime * 4) % 2;

      if (b.kind === 'twin_sentinel') {
        const slot = sprites[reality === 0 ? `boss_sentinel_v_${f}` : `boss_sentinel_h_${f}`];
        batch.draw(slot, b.x - 11, b.y - 8, 68, 68, {
          flipX: b.facing < 0,
          flash: b.flashTimer > 0 ? 0.95 : (b.state === 'TELEGRAPH' && Math.floor(time * 20) % 2 === 0 ? 0.5 : 0),
        });
        if (b.laserActive > 0 && reality === REALITY.HOLLOW) {
          batch.drawRect(sprites.px, 0, b.laserY - 5, 960, 10, 0.72, 0.34, 1.0, 0.85, 1.0);
          batch.drawRect(sprites.px, 0, b.laserY - 2, 960, 4, 0.92, 0.98, 1.0, 0.98, 1.0);
        }
        if (lights) {
          lights.push({
            x: b.x + b.w * 0.5, y: b.y + b.h * 0.5, radius: 110,
            r: reality === 0 ? 1.0 : 0.65,
            g: reality === 0 ? 0.82 : 0.48,
            b: reality === 0 ? 0.38 : 1.0,
            intensity: 1.1,
          });
        }
      } else {
        const slot = sprites[`boss_architect_p${b.phase}_${f}`] || sprites.boss_architect_p0_0;
        batch.draw(slot, b.x - 15, b.y - 8, 84, 84, {
          flash: b.flashTimer > 0 ? 0.95 : 0,
        });
        // Phase III glowing dual-reality phase barrier shield ring!
        if (b.phase === 2) {
          const pulse = 0.55 + 0.35 * Math.sin(time * 8);
          batch.drawRect(sprites.px, b.x - 6, b.y - 4, b.w + 12, 2, 1.0, 0.82, 0.42, pulse, 1.0);
          batch.drawRect(sprites.px, b.x - 6, b.y + b.h + 4, b.w + 12, 2, 0.52, 0.92, 1.0, pulse, 1.0);
          batch.drawRect(sprites.px, b.x - 6, b.y - 4, 2, b.h + 10, 0.78, 0.36, 1.0, pulse, 1.0);
          batch.drawRect(sprites.px, b.x + b.w + 4, b.y - 4, 2, b.h + 10, 1.0, 0.36, 0.62, pulse, 1.0);
        }
        if (lights) {
          lights.push({
            x: b.x + b.w * 0.5, y: b.y + b.h * 0.5, radius: 145,
            r: b.phase === 2 ? 0.96 : 0.82,
            g: b.phase === 2 ? 0.55 : 0.72,
            b: 1.0, intensity: 1.25,
          });
        }
      }
    }

    for (const p of this.projectiles) {
      if (p.reality !== 2 && p.reality !== reality) continue;
      const c = p.color === 'gold' ? [1.0, 0.84, 0.36] : p.color === 'violet' ? [0.80, 0.36, 1.0] : [0.42, 0.95, 1.0];
      batch.drawRect(sprites.px, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2, c[0], c[1], c[2], 0.95, 1.0);
      batch.drawRect(sprites.px, p.x - 2, p.y - 2, 4, 4, 1, 1, 1, 1, 1.0);
    }

    for (const s of this.shockwaves) {
      if (s.reality !== 2 && s.reality !== reality) continue;
      const c = s.color === 'gold' ? [1.0, 0.82, 0.36] : [0.78, 0.36, 1.0];
      batch.drawRect(sprites.px, s.x, s.y, s.w, s.h, c[0], c[1], c[2], 0.92, 1.0);
      batch.drawRect(sprites.px, s.x + 2, s.y + 2, s.w - 4, 4, 1, 1, 0.9, 1, 1.0);
    }
  }
}
