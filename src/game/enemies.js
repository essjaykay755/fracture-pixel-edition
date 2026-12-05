// State-Machine AI for all 8 Regional & Reality-Linked Enemies + Projectiles.
// Features explicit telegraphs, stagger, knockback, pogo-bounce interaction,
// Verdant-shielded / Hollow-exposed paired Sentinels, Echo-only Phantoms, and Phase Weavers!

import { aabbOverlap } from '../engine/math.js';
import { PHYSICS, REALITY } from './constants.js';

const ENEMY_DEFS = {
  moss_strider:   { w: 22, h: 16, hp: 30, speed: 44, dmg: 1, flying: false, reality: 0, sprite: 'enemy_moss_strider' },
  ash_stalker:    { w: 24, h: 18, hp: 26, speed: 68, dmg: 1, flying: false, reality: 1, sprite: 'enemy_ash_stalker' },
  grove_sentinel: { w: 24, h: 34, hp: 55, speed: 34, dmg: 1, flying: false, reality: 2, paired: true, sprite: 'enemy_grove_sentinel' },
  amber_wasp:     { w: 18, h: 16, hp: 22, speed: 56, dmg: 1, flying: true,  reality: 0, sprite: 'enemy_amber_wasp' },
  rift_wisp:      { w: 16, h: 20, hp: 24, speed: 46, dmg: 1, flying: true,  reality: 1, sprite: 'enemy_rift_wisp' },
  echo_phantom:   { w: 20, h: 26, hp: 20, speed: 52, dmg: 1, flying: true,  reality: 1, echoOnly: true, sprite: 'enemy_echo_phantom' },
  phase_weaver:   { w: 22, h: 30, hp: 48, speed: 64, dmg: 1, flying: false, reality: 2, weaver: true, sprite: 'enemy_phase_weaver' },
};

export class EnemyManager {
  constructor() {
    this.enemies = [];
    this.projectiles = [];
  }

  loadFromRoom(room) {
    this.enemies = [];
    this.projectiles = [];
    if (!room.enemies) return;
    for (let i = 0; i < room.enemies.length; i++) {
      const sp = room.enemies[i];
      const def = ENEMY_DEFS[sp.kind] || ENEMY_DEFS.moss_strider;
      this.enemies.push({
        id: `${room.id}_e${i}`,
        kind: sp.kind,
        x: sp.x,
        y: sp.y,
        homeX: sp.x,
        homeY: sp.y,
        w: def.w,
        h: def.h,
        vx: 0,
        vy: 0,
        hp: def.hp,
        maxHp: def.hp,
        speed: def.speed,
        dmg: def.dmg,
        flying: def.flying,
        reality: sp.reality ?? def.reality,
        paired: !!def.paired,
        echoOnly: !!def.echoOnly,
        weaver: !!def.weaver,
        facing: -1,
        state: 'PATROL', // PATROL, TELEGRAPH, ATTACK, RECOVER, STAGGER
        stateTimer: 0,
        cooldown: 0.6,
        flashTimer: 0,
        animTime: Math.random() * 4,
        phaseShiftDelay: 0,
        dead: false,
      });
    }
  }

  spawnProjectile(x, y, vx, vy, reality, color = 'cyan', dmg = 1, life = 3.2) {
    this.projectiles.push({ x, y, vx, vy, r: 4, reality, color, dmg, life });
  }

  update(dt, player, collider, state, particles, camera, audio, game) {
    const reality = state.reality;
    const hit = player.getAttackHitbox();
    const pCenter = player.getCenter();
    const echoActive = player.echoTimer > 0 || player.convergenceTimer > 0;

    // 1. Update Enemies
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.animTime += dt;
      e.flashTimer = Math.max(0, e.flashTimer - dt);
      e.cooldown = Math.max(0, e.cooldown - dt);

      // Echo Phantoms stay intangible unless Echo Sight / Convergence is active!
      const isPresent = e.reality === 2 || e.reality === reality || (e.echoOnly && echoActive);
      if (!isPresent) continue;

      const ex = e.x + e.w * 0.5;
      const ey = e.y + e.h * 0.5;
      const dx = pCenter.x - ex;
      const dy = pCenter.y - ey;
      const dist = Math.hypot(dx, dy);

      // --- STATE MACHINE ---
      if (e.state === 'STAGGER') {
        e.stateTimer -= dt;
        e.vx *= 0.88;
        if (e.stateTimer <= 0) e.state = 'PATROL';
      } else if (e.state === 'TELEGRAPH') {
        e.vx *= 0.82;
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          this._beginAttack(e, dx, dy, dist, reality);
        }
      } else if (e.state === 'ATTACK') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'RECOVER';
          e.stateTimer = 0.55;
          e.cooldown = 1.1;
        }
      } else if (e.state === 'RECOVER') {
        e.vx *= 0.85;
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.state = 'PATROL';
      } else {
        // PATROL / TRACK
        if (dist < 175 && e.cooldown <= 0) {
          e.facing = dx >= 0 ? 1 : -1;
          e.state = 'TELEGRAPH';
          e.stateTimer = e.kind === 'ash_stalker' ? 0.36 : 0.45;
          if (audio) audio.playEnemyTelegraph();
        } else if (e.flying) {
          e.vx = Math.cos(e.animTime * 1.4) * e.speed * 0.55;
          e.vy = Math.sin(e.animTime * 2.2) * 26;
          e.facing = e.vx >= 0 ? 1 : -1;
        } else {
          if (Math.abs(e.x - e.homeX) > 68) {
            e.facing = e.homeX > e.x ? 1 : -1;
          }
          e.vx = e.facing * e.speed * 0.65;
        }
      }

      // Physics integration
      if (!e.flying) {
        e.vy = Math.min(300, e.vy + 680 * dt);
        const col = collider.moveAndCollide(e, e.vx * dt, e.vy * dt, reality, {});
        if (col.onGround) e.vy = 0;
        if (col.hitWallLeft || col.hitWallRight) {
          e.facing = -e.facing;
          e.vx = 0;
        }
      } else {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      }

      // --- PLAYER MELEE HIT DETECTION ---
      if (hit && !player.attackHitSet.has(e.id) && aabbOverlap(hit, e)) {
        if (e.echoOnly && !echoActive) continue;
        player.attackHitSet.add(e.id);

        // Grove Sentinel blocks frontal melee in Verdant! Shifting to Hollow exposes Shattered Husk core!
        const blockedFront = e.paired && reality === REALITY.VERDANT && Math.sign(dx) === e.facing && player.attackDir !== 'down';
        if (blockedFront) {
          if (audio) audio.playShiftRejected();
          particles.emitBurst(ex + e.facing * 8, ey, 9, {
            r: 1.0, g: 0.88, b: 0.48, emis: 1.0, minSpd: 40, maxSpd: 100, life: 0.24, gravity: 60,
          });
          player.vx = -player.facing * 95;
        } else {
          const dmgMult = (e.paired && reality === REALITY.HOLLOW) ? 1.5 : 1.0;
          e.hp -= Math.round(hit.dmg * dmgMult);
          e.flashTimer = 0.14;
          e.state = 'STAGGER';
          e.stateTimer = 0.22;
          e.vx = (dx < 0 ? 1 : -1) * 95;
          if (!e.flying) e.vy = -80;

          // Down-air Pogo bounce!
          if (player.attackDir === 'down') {
            player.vy = PHYSICS.POGO_VY;
            player.dashCanAir = true;
          }

          if (audio) audio.playHit(e.hp <= 0);
          if (game) game.triggerHitStop(e.hp <= 0 ? 0.065 : 0.045);
          if (camera) camera.addShake(e.hp <= 0 ? 3.5 : 2.0, 0.12, player.facing, 0, state.settings.reducedShake);
          particles.emitBurst(ex, ey, e.hp <= 0 ? 20 : 11, {
            r: reality === 0 ? 1.0 : 0.45,
            g: reality === 0 ? 0.82 : 0.94,
            b: reality === 0 ? 0.36 : 1.0,
            emis: 1.0, minSpd: 45, maxSpd: 140, life: 0.36, gravity: 110,
          });

          if (e.hp <= 0) {
            e.dead = true;
          }
        }
      }

      // --- CONTACT DAMAGE TO PLAYER ---
      if (!e.dead && player.invulnTimer <= 0 && aabbOverlap(player, e)) {
        if (e.echoOnly && !echoActive) continue;
        player.takeDamage(e.dmg, dx >= 0 ? 1 : -1, state, particles, camera, audio);
      }
    }

    // 2. Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }
      if (p.reality !== 2 && p.reality !== reality) continue;
      if (collider.overlapsSolid({ x: p.x - 3, y: p.y - 3, w: 6, h: 6 }, reality, {})) {
        particles.emitBurst(p.x, p.y, 6, { r: 0.55, g: 0.92, b: 1.0, emis: 1.0, minSpd: 20, maxSpd: 70, life: 0.22, gravity: 0 });
        this.projectiles.splice(i, 1);
        continue;
      }
      if (player.invulnTimer <= 0 && aabbOverlap(player, { x: p.x - 4, y: p.y - 4, w: 8, h: 8 })) {
        player.takeDamage(p.dmg, Math.sign(p.vx) || 1, state, particles, camera, audio);
        this.projectiles.splice(i, 1);
      }
    }
  }

  _beginAttack(e, dx, dy, dist, reality) {
    const ex = e.x + e.w * 0.5;
    const ey = e.y + e.h * 0.5;
    if (e.kind === 'moss_strider') {
      e.vx = e.facing * 135;
      e.stateTimer = 0.42;
    } else if (e.kind === 'ash_stalker') {
      e.vx = e.facing * 165;
      e.vy = -170;
      e.stateTimer = 0.48;
    } else if (e.kind === 'grove_sentinel') {
      if (reality === REALITY.VERDANT) {
        e.vx = e.facing * 110;
        e.stateTimer = 0.38;
      } else {
        // Shattered Husk fires aimed violet-cyan rift orb!
        const inv = 1 / Math.max(1, dist);
        this.spawnProjectile(ex, ey - 2, dx * inv * 145, dy * inv * 145, REALITY.HOLLOW, 'violet', 1, 2.8);
        e.stateTimer = 0.35;
      }
    } else if (e.kind === 'amber_wasp') {
      const inv = 1 / Math.max(1, dist);
      e.vx = dx * inv * 150;
      e.vy = dy * inv * 135;
      e.stateTimer = 0.45;
    } else if (e.kind === 'rift_wisp') {
      // 3-bolt radial crystal volley
      const baseA = Math.atan2(dy, dx);
      for (const off of [-0.34, 0, 0.34]) {
        this.spawnProjectile(ex, ey, Math.cos(baseA + off) * 128, Math.sin(baseA + off) * 128, REALITY.HOLLOW, 'cyan', 1, 2.6);
      }
      e.stateTimer = 0.4;
    } else if (e.kind === 'echo_phantom') {
      const inv = 1 / Math.max(1, dist);
      e.vx = dx * inv * 125;
      e.vy = dy * inv * 125;
      e.stateTimer = 0.5;
    } else if (e.kind === 'phase_weaver') {
      e.vx = e.facing * 175;
      e.stateTimer = 0.36;
      this.spawnProjectile(ex, ey, e.facing * 155, 0, 2, reality === 0 ? 'gold' : 'cyan', 1, 2.2);
    }
  }

  render(batch, sprites, reality, player, time, lights) {
    const echoActive = player.echoTimer > 0 || player.convergenceTimer > 0;
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.echoOnly && !echoActive) continue;
      if (e.reality !== 2 && e.reality !== reality && !e.echoOnly) continue;

      const f = Math.floor(e.animTime * 5) % 2;
      let key;
      if (e.paired) {
        key = reality === 0 ? `enemy_grove_sentinel_${f}` : `enemy_shattered_husk_${f}`;
      } else {
        key = `${ENEMY_DEFS[e.kind].sprite}_${f}`;
      }
      const slot = sprites[key];
      if (!slot) continue;

      const ox = e.x + (e.w - slot.w) * 0.5;
      const oy = e.y + (e.h - slot.h);
      const isTelegraph = e.state === 'TELEGRAPH';
      batch.draw(slot, ox, oy, slot.w, slot.h, {
        flipX: e.facing < 0,
        flash: e.flashTimer > 0 ? 0.95 : (isTelegraph && Math.floor(time * 24) % 2 === 0 ? 0.45 : 0),
        a: e.echoOnly ? 0.85 : 1.0,
      });

      // Clear attack telegraph glint above enemy head!
      if (isTelegraph) {
        batch.drawRect(sprites.px, e.x + e.w * 0.5 - 2, oy - 6, 4, 4, 1.0, 0.36, 0.42, 0.95, 1.0);
      }

      // Subtle light for glowing Hollow / Echo / Weaver entities
      if (lights && (reality === 1 || e.weaver || e.kind === 'rift_wisp')) {
        lights.push({
          x: e.x + e.w * 0.5, y: e.y + e.h * 0.5, radius: 52,
          r: e.kind === 'rift_wisp' ? 0.42 : 0.78,
          g: e.kind === 'rift_wisp' ? 0.92 : 0.38,
          b: 1.0, intensity: 0.6, shadow: false,
        });
      }
    }

    // Render projectiles
    for (const p of this.projectiles) {
      if (p.reality !== 2 && p.reality !== reality) continue;
      const col = p.color === 'gold' ? [1.0, 0.84, 0.38] : p.color === 'violet' ? [0.82, 0.38, 1.0] : [0.42, 0.95, 1.0];
      batch.drawRect(sprites.px, p.x - 3, p.y - 3, 6, 6, col[0], col[1], col[2], 0.95, 1.0);
      batch.drawRect(sprites.px, p.x - 1, p.y - 1, 2, 2, 1, 1, 1, 1, 1.0);
    }
  }
}
