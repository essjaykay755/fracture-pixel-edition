// The Drifter — Responsive Metroidvania Player Controller, 5 Dimensional Abilities,
// 3-Hit Directional Dimensional Blade Combat, Verlet Scarf & Afterimage System.

import { ABILITY, PHYSICS, REALITY } from './constants.js';
import { approach, clamp, easeOutQuart } from '../engine/math.js';
import { DrifterScarf } from '../art/drifterRig.js';

export class Player {
  constructor(x = 88, y = 272) {
    this.x = x;
    this.y = y;
    this.w = PHYSICS.PLAYER_W;
    this.h = PHYSICS.PLAYER_H;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left

    // Platforming state
    this.onGround = false;
    this.wasOnGround = false;
    this.inWater = false;
    this.onVine = false;
    this.climbing = false;
    this.wallDir = 0; // -1 left wall, 1 right wall
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.wallLockTimer = 0;
    this.landTimer = 0;
    this.stepTimer = 0;
    this.surface = 'stone';
    this.lastSafeX = x;
    this.lastSafeY = y;
    this.lastSafeReality = REALITY.VERDANT;

    // Combat state
    this.attackTimer = 0;
    this.attackCooldown = 0;
    this.comboStep = 0;
    this.comboResetTimer = 0;
    this.attackDir = 'side'; // 'side', 'up', 'down'
    this.attackHitSet = new Set();
    this.invulnTimer = 0;
    this.hurtTimer = 0;

    // Dimensional Abilities state
    this.shiftCooldown = 0;
    this.shiftAnimTimer = 0;
    this.shiftRejectTimer = 0;
    this.waveActive = false;
    this.waveTimer = 0;
    this.waveDur = PHYSICS.SHIFT_WAVE_DUR;
    this.waveOriginX = x;
    this.waveOriginY = y;

    this.echoTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashCanAir = true;
    this.dashDir = 1;

    this.anchorTimer = 0;
    this.anchoredMechId = null;

    this.convergenceTimer = 0;
    this.convergenceCooldown = 0;
    this.convergenceOrigin = { x, y };

    // Animation & secondary motion
    this.runAnimTime = 0;
    this.scarf = new DrifterScarf();
    this.afterimages = [];
  }

  resetAt(x, y, reality = 0) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.climbing = false;
    this.dashTimer = 0;
    this.attackTimer = 0;
    this.hurtTimer = 0;
    this.invulnTimer = 0.6;
    this.lastSafeX = x;
    this.lastSafeY = y;
    this.lastSafeReality = reality;
    this.scarf.reset(x + this.w * 0.5, y + 6);
    this.afterimages.length = 0;
  }

  getCenter() {
    return { x: this.x + this.w * 0.5, y: this.y + this.h * 0.5 };
  }

  getColliderOpts(room) {
    let anchoredTileBox = null;
    if (this.anchorTimer > 0 && this.anchoredMechId && room.mechanisms) {
      const m = room.mechanisms.find((mm) => mm.id === this.anchoredMechId);
      if (m && m.type === 'anchor_zone') {
        anchoredTileBox = { x: m.x, y: m.y, w: m.w, h: m.h };
      }
    }
    return {
      isDashing: this.dashTimer > 0,
      echoActive: this.echoTimer > 0,
      convergenceActive: this.convergenceTimer > 0,
      convergenceOrigin: this.convergenceOrigin,
      convergenceRadius: PHYSICS.CONVERGENCE_RADIUS,
      anchoredTileBox,
    };
  }

  getAttackHitbox() {
    if (this.attackTimer <= 0.04 || this.attackTimer > 0.16) return null;
    const cx = this.x + this.w * 0.5;
    const cy = this.y + this.h * 0.5;
    const isFinisher = this.comboStep === 2;
    if (this.attackDir === 'up') {
      return { x: cx - 14, y: this.y - 22, w: 28, h: 24, dmg: 11 };
    }
    if (this.attackDir === 'down') {
      return { x: cx - 14, y: this.y + this.h - 2, w: 28, h: 24, dmg: 12 };
    }
    const reach = isFinisher ? 34 : 26;
    const dmg = isFinisher ? 18 : this.comboStep === 1 ? 12 : 10;
    return {
      x: this.facing > 0 ? cx + 2 : cx - 2 - reach,
      y: cy - 11,
      w: reach,
      h: 22,
      dmg,
    };
  }

  // Execute safe Fracture Shift (callable both by player input and scripted events like obs_1 Pedestal)
  tryFractureShift(collider, state, room, particles, camera, audio, forced = false) {
    if (!forced && (!state.hasAbility(ABILITY.SHIFT) || this.shiftCooldown > 0)) return false;
    const targetReality = state.reality === REALITY.VERDANT ? REALITY.HOLLOW : REALITY.VERDANT;
    const opts = this.getColliderOpts(room);
    const check = collider.validateFractureShift(this, targetReality, opts);

    if (!check.ok && !forced) {
      // Clean deterministic rejection with Clash Preview!
      this.shiftRejectTimer = 0.28;
      if (audio) audio.playShiftRejected();
      if (particles) {
        particles.emitBurst(this.x + this.w * 0.5, this.y + this.h * 0.5, 10, {
          r: 1.0, g: 0.26, b: 0.42, emis: 1.0, minSpd: 35, maxSpd: 95, life: 0.28, gravity: 0,
        });
      }
      if (camera) camera.addShake(2.2, 0.10, 0, 0, state.settings.reducedShake);
      return false;
    }

    // Apply bounded safe nudge if any
    this.x += check.dx;
    this.y += check.dy;
    state.reality = targetReality;
    state.shiftCount++;

    this.shiftCooldown = PHYSICS.SHIFT_COOLDOWN;
    this.shiftAnimTimer = 0.16;
    this.waveActive = true;
    this.waveTimer = 0;
    this.waveDur = state.settings.reducedDistortion ? 0.24 : PHYSICS.SHIFT_WAVE_DUR;
    this.waveOriginX = this.x + this.w * 0.5;
    this.waveOriginY = this.y + this.h * 0.5;

    // Brief dimensional afterimage at departure point
    this.afterimages.push({
      x: this.x, y: this.y, facing: this.facing,
      life: 0.24, maxLife: 0.24,
      r: targetReality === 1 ? 0.40 : 1.0,
      g: targetReality === 1 ? 0.94 : 0.80,
      b: targetReality === 1 ? 1.0 : 0.36,
    });

    if (audio) audio.playFractureWave(targetReality);
    if (camera) camera.addShake(3.0, 0.16, 0, 0, state.settings.reducedShake);
    if (particles) {
      particles.emitBurst(this.waveOriginX, this.waveOriginY, 22, {
        r: targetReality === 1 ? 0.38 : 1.0,
        g: targetReality === 1 ? 0.94 : 0.82,
        b: targetReality === 1 ? 1.0 : 0.38,
        emis: 1.0, minSpd: 45, maxSpd: 145, life: 0.42, gravity: 0,
      });
      particles.emitFractureDiffBursts(room, camera ? camera.renderX : 0, camera ? camera.renderY : 0, targetReality);
    }
    return true;
  }

  update(dt, input, collider, state, room, particles, camera, audio, time) {
    // Tick timers
    this.shiftCooldown = Math.max(0, this.shiftCooldown - dt);
    this.shiftAnimTimer = Math.max(0, this.shiftAnimTimer - dt);
    this.shiftRejectTimer = Math.max(0, this.shiftRejectTimer - dt);
    this.echoTimer = Math.max(0, this.echoTimer - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
    if (this.comboResetTimer <= 0) this.comboStep = 0;
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    this.landTimer = Math.max(0, this.landTimer - dt);
    this.wallLockTimer = Math.max(0, this.wallLockTimer - dt);
    this.convergenceCooldown = Math.max(0, this.convergenceCooldown - dt);

    if (this.anchorTimer > 0) {
      this.anchorTimer = Math.max(0, this.anchorTimer - dt);
      if (this.anchorTimer <= 0 && room.mechanisms) {
        for (const m of room.mechanisms) m.anchored = false;
        this.anchoredMechId = null;
      }
    }

    if (this.convergenceTimer > 0) {
      this.convergenceTimer = Math.max(0, this.convergenceTimer - dt);
      this.convergenceOrigin.x = this.x + this.w * 0.5;
      this.convergenceOrigin.y = this.y + this.h * 0.5;
    }

    if (this.waveActive) {
      this.waveTimer += dt;
      if (this.waveTimer >= this.waveDur) {
        this.waveActive = false;
        this.waveTimer = 0;
      }
    }

    // Decay afterimages
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    // --- ABILITY TRIGGERS ---
    if (input.wasPressed('shift')) {
      this.tryFractureShift(collider, state, room, particles, camera, audio, false);
    }

    if (input.wasPressed('echo') && state.hasAbility(ABILITY.ECHO)) {
      // Only trigger Echo Sight if not pressing interact on a nearby prompt (handled cleanly!)
      this.echoTimer = this.echoTimer > 0.5 ? 0 : PHYSICS.ECHO_DUR;
      if (this.echoTimer > 0 && audio) audio.playEchoSight();
    }

    if (input.wasPressed('anchor') && state.hasAbility(ABILITY.ANCHOR)) {
      this._tryRealityAnchor(room, particles, audio);
    }

    if (input.wasPressed('convergence') && state.hasAbility(ABILITY.CONVERGENCE) && this.convergenceCooldown <= 0) {
      this.convergenceTimer = PHYSICS.CONVERGENCE_DUR;
      this.convergenceCooldown = PHYSICS.CONVERGENCE_COOLDOWN;
      this.convergenceOrigin = { x: this.x + this.w * 0.5, y: this.y + this.h * 0.5 };
      if (audio) audio.playConvergence();
      if (camera) camera.addShake(3.2, 0.22, 0, 0, state.settings.reducedShake);
      if (particles) {
        particles.emitBurst(this.convergenceOrigin.x, this.convergenceOrigin.y, 26, {
          r: 0.96, g: 0.78, b: 1.0, emis: 1.0, minSpd: 50, maxSpd: 160, life: 0.5, gravity: 0,
        });
      }
    }

    // --- MOVEMENT INPUT ---
    const moveX = (input.isDown('right') ? 1 : 0) - (input.isDown('left') ? 1 : 0);
    const moveY = (input.isDown('down') ? 1 : 0) - (input.isDown('up') ? 1 : 0);
    if (moveX !== 0 && this.wallLockTimer <= 0 && this.dashTimer <= 0) {
      this.facing = moveX;
    }

    // Jump buffering
    if (input.wasPressed('jump')) {
      this.jumpBuffer = PHYSICS.JUMP_BUFFER;
    } else {
      this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    }

    // Phase Dash trigger
    if (input.wasPressed('dash') && state.hasAbility(ABILITY.DASH) && this.dashCooldown <= 0 && (this.onGround || this.dashCanAir)) {
      this.dashTimer = PHYSICS.DASH_DUR;
      this.dashCooldown = PHYSICS.DASH_COOLDOWN;
      if (!this.onGround) this.dashCanAir = false;
      this.dashDir = moveX !== 0 ? moveX : this.facing;
      this.facing = this.dashDir;
      this.climbing = false;
      this.vx = this.dashDir * PHYSICS.DASH_SPEED;
      this.vy = 0;
      this.invulnTimer = Math.max(this.invulnTimer, 0.16);
      if (audio) audio.playDash();
      if (camera) camera.addShake(2.0, 0.10, this.dashDir, 0, state.settings.reducedShake);
      if (particles) {
        particles.emitBurst(this.x + this.w * 0.5, this.y + this.h * 0.5, 12, {
          r: 0.42, g: 0.94, b: 1.0, emis: 1.0, baseAngle: this.dashDir > 0 ? Math.PI : 0, spread: 0.9,
          minSpd: 40, maxSpd: 120, life: 0.25, gravity: 0,
        });
      }
    }

    // Dimensional Blade Attack trigger
    if (input.wasPressed('attack') && this.attackCooldown <= 0 && this.dashTimer <= 0) {
      this.attackTimer = 0.20;
      this.attackCooldown = 0.23;
      this.attackHitSet.clear();
      if (input.isDown('up')) {
        this.attackDir = 'up';
      } else if (input.isDown('down') && !this.onGround) {
        this.attackDir = 'down';
      } else {
        this.attackDir = 'side';
        this.comboStep = this.comboResetTimer > 0 ? (this.comboStep + 1) % 3 : 0;
        this.comboResetTimer = 0.52;
      }
      if (audio) audio.playSlash(this.comboStep);
    }

    const opts = this.getColliderOpts(room);
    opts.dropThrough = input.isDown('down') && input.wasPressed('jump');

    // --- PHYSICS INTEGRATION ---
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.vx = this.dashDir * PHYSICS.DASH_SPEED;
      this.vy = 0;
      if (Math.floor(this.dashTimer * 60) % 2 === 0) {
        this.afterimages.push({
          x: this.x, y: this.y, facing: this.facing,
          life: 0.18, maxLife: 0.18,
          r: 0.42, g: 0.92, b: 1.0,
        });
      }
    } else if (this.climbing) {
      this.vx = moveX * PHYSICS.VINE_CLIMB_SPEED * 0.75;
      this.vy = moveY * PHYSICS.VINE_CLIMB_SPEED;
      if (this.jumpBuffer > 0) {
        this.climbing = false;
        this.vy = PHYSICS.JUMP_VEL * 0.94;
        this.jumpBuffer = 0;
        if (audio) audio.playJump(false);
      }
    } else {
      // Horizontal accel / decel (Celeste/Hollow Knight responsiveness!)
      if (this.wallLockTimer <= 0 && this.hurtTimer <= 0.08) {
        const maxSpd = this.inWater ? PHYSICS.WATER_SWIM_SPEED : PHYSICS.RUN_SPEED;
        const accel = this.onGround ? PHYSICS.GROUND_ACCEL : PHYSICS.AIR_ACCEL;
        const decel = this.onGround ? PHYSICS.GROUND_DECEL : PHYSICS.AIR_DECEL;
        if (moveX !== 0) {
          this.vx = approach(this.vx, moveX * maxSpd, accel * dt);
        } else {
          this.vx = approach(this.vx, 0, decel * dt);
        }
      }

      // Coyote time update
      if (this.onGround) {
        this.coyoteTimer = PHYSICS.COYOTE_TIME;
        this.dashCanAir = true;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      // Wall proximity check (Celeste 3px forgiveness!)
      const nearL = !this.onGround && collider.checkWallProximity(this, -1, PHYSICS.WALL_FORGIVENESS, state.reality, opts);
      const nearR = !this.onGround && collider.checkWallProximity(this, 1, PHYSICS.WALL_FORGIVENESS, state.reality, opts);
      this.wallDir = nearL ? -1 : nearR ? 1 : 0;

      // Jump / Wall-Jump / Swim-Jump execution
      if (this.jumpBuffer > 0 && !opts.dropThrough) {
        if (this.coyoteTimer > 0) {
          this.vy = PHYSICS.JUMP_VEL;
          this.coyoteTimer = 0;
          this.jumpBuffer = 0;
          this.onGround = false;
          if (audio) audio.playJump(false);
          if (particles) {
            particles.emitBurst(this.x + this.w * 0.5, this.y + this.h, 6, {
              r: 0.85, g: 0.82, b: 0.72, emis: 0, minSpd: 18, maxSpd: 52, life: 0.25, gravity: 90, vyBias: -15,
            });
          }
        } else if (this.wallDir !== 0) {
          this.vx = -this.wallDir * PHYSICS.WALL_JUMP_VX;
          this.vy = PHYSICS.WALL_JUMP_VY;
          this.facing = -this.wallDir;
          this.wallLockTimer = PHYSICS.WALL_LOCKOUT;
          this.jumpBuffer = 0;
          this.dashCanAir = true;
          if (audio) audio.playJump(true);
          if (particles) {
            particles.emitBurst(this.wallDir > 0 ? this.x + this.w : this.x, this.y + this.h * 0.5, 7, {
              r: 0.9, g: 0.88, b: 0.8, emis: 0.2, minSpd: 25, maxSpd: 70, life: 0.26, gravity: 80,
            });
          }
        } else if (this.inWater) {
          this.vy = PHYSICS.WATER_JUMP_VEL;
          this.jumpBuffer = 0;
          if (audio) audio.playJump(false);
        }
      }

      // Variable jump height cut on early release
      if (input.wasReleased('jump') && this.vy < -40) {
        this.vy *= PHYSICS.JUMP_CUT_MULT;
      }

      // Gravity with Celeste-style apex hang-time & water buoyancy!
      let grav = this.vy < 0 ? PHYSICS.GRAVITY_RISE : PHYSICS.GRAVITY_FALL;
      if (Math.abs(this.vy) < PHYSICS.APEX_THRESHOLD && input.isDown('jump') && !this.onGround) {
        grav *= PHYSICS.APEX_GRAV_MULT;
      }
      if (this.inWater) grav *= PHYSICS.WATER_GRAV_MULT;
      this.vy += grav * dt;

      // Wall slide speed clamp
      const pushingWall = (this.wallDir < 0 && moveX < 0) || (this.wallDir > 0 && moveX > 0);
      if (pushingWall && this.vy > PHYSICS.WALL_SLIDE_MAX) {
        this.vy = PHYSICS.WALL_SLIDE_MAX;
        if (Math.random() < 0.28 && particles) {
          particles.spawn({
            reality: state.reality,
            x: this.wallDir > 0 ? this.x + this.w : this.x,
            y: this.y + 8,
            vx: -this.wallDir * 12,
            vy: -10,
            size: 2, life: 0.22, r: 0.78, g: 0.76, b: 0.70, a: 0.8, gravity: 40,
          });
        }
      }

      const maxFall = this.inWater ? 115 : PHYSICS.MAX_FALL;
      if (this.vy > maxFall) this.vy = maxFall;
    }

    // Swept Collision Step
    const prevVy = this.vy;
    this.wasOnGround = this.onGround;
    const col = collider.moveAndCollide(this, this.vx * dt, this.vy * dt, state.reality, opts);

    if (col.onGround) {
      if (!this.wasOnGround && prevVy > 90) {
        this.landTimer = 0.09;
        if (audio) audio.playLand(prevVy > 260);
        if (particles) {
          particles.emitBurst(this.x + this.w * 0.5, this.y + this.h, prevVy > 240 ? 9 : 5, {
            r: 0.82, g: 0.80, b: 0.74, emis: 0, minSpd: 18, maxSpd: 58, life: 0.22, gravity: 60, vyBias: -14,
          });
        }
      }
      this.vy = 0;
      this.onGround = true;
      this.surface = col.surface;
      this.climbing = false;

      // Ride moving platforms smoothly!
      if (col.standingMech && (col.standingMech.dx || col.standingMech.dy)) {
        this.x += col.standingMech.dx || 0;
        this.y += col.standingMech.dy || 0;
      }

      // Record safe respawn ledge (not on hazards or unstable platforms)
      if (!col.hitHazard && !col.standingMech) {
        this.lastSafeX = this.x;
        this.lastSafeY = this.y;
        this.lastSafeReality = state.reality;
      }
    } else {
      this.onGround = false;
    }

    if (col.hitCeiling && this.vy < 0) this.vy = 0;
    if ((col.hitWallLeft && this.vx < 0) || (col.hitWallRight && this.vx > 0)) {
      if (this.dashTimer <= 0) this.vx = 0;
    }

    // Enter / exit vine climbing
    this.onVine = col.onVine;
    if (col.onVine && (input.isDown('up') || input.isDown('down')) && this.dashTimer <= 0) {
      this.climbing = true;
      this.vy = 0;
    } else if (!col.onVine) {
      this.climbing = false;
    }

    // Water splash feedback
    if (col.inWater && !this.inWater && audio) {
      audio.playFootstep('water');
      if (particles) {
        particles.emitBurst(this.x + this.w * 0.5, this.y + this.h * 0.6, 10, {
          r: state.reality === 0 ? 0.52 : 0.90,
          g: state.reality === 0 ? 0.90 : 0.30,
          b: state.reality === 0 ? 0.94 : 0.58,
          emis: 0.4, minSpd: 25, maxSpd: 85, life: 0.35, gravity: 180, vyBias: -55,
        });
      }
    }
    this.inWater = col.inWater;

    // Footstep cadence & run animation clock
    if (this.onGround && Math.abs(this.vx) > 22) {
      this.runAnimTime += dt * (Math.abs(this.vx) / 105);
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.26;
        if (audio) audio.playFootstep(this.surface);
      }
    } else {
      this.stepTimer = 0.08;
    }

    // Hazard hit -> damage & quick safe-ledge recovery
    if (col.hitHazard && this.invulnTimer <= 0) {
      this.takeDamage(1, -this.facing, state, particles, camera, audio);
      if (state.hp > 0) {
        // Gentle safe-floor recovery if standing inside thorns/sludge
        this.x = this.lastSafeX;
        this.y = this.lastSafeY - 2;
        this.vx = 0;
        this.vy = -80;
      }
    }

    // Update real-time 6-node Verlet dual-ribbon scarf!
    const neckX = this.x + this.w * 0.5 - this.facing * 2;
    const neckY = this.y + 8;
    const wind = state.reality === 0 ? 18 : -42;
    this.scarf.update(neckX, neckY, this.facing, wind - this.vx * 0.25, time);
  }

  _tryRealityAnchor(room, particles, audio) {
    if (!room.mechanisms) return false;
    const c = this.getCenter();
    let best = null;
    let bestD2 = PHYSICS.ANCHOR_RANGE * PHYSICS.ANCHOR_RANGE;
    for (const m of room.mechanisms) {
      if (!m.anchorable) continue;
      const mx = m.x + m.w * 0.5;
      const my = m.y + m.h * 0.5;
      const d2 = (mx - c.x) ** 2 + (my - c.y) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = m;
      }
    }
    if (!best) return false;
    for (const m of room.mechanisms) m.anchored = false;
    best.anchored = true;
    this.anchoredMechId = best.id;
    this.anchorTimer = PHYSICS.ANCHOR_DUR;
    if (audio) audio.playAnchor();
    if (particles) {
      particles.emitBurst(best.x + best.w * 0.5, best.y + best.h * 0.5, 16, {
        r: 1.0, g: 0.86, b: 0.40, emis: 1.0, minSpd: 30, maxSpd: 95, life: 0.45, gravity: 0,
      });
    }
    return true;
  }

  takeDamage(amount, knockDir, state, particles, camera, audio) {
    if (this.invulnTimer > 0) return false;
    state.hp = Math.max(0, state.hp - amount);
    this.invulnTimer = 1.05;
    this.hurtTimer = 0.24;
    this.vx = (knockDir || -this.facing) * 140;
    this.vy = -145;
    if (audio) audio.playHurt();
    if (camera) camera.addShake(4.2, 0.20, knockDir, -0.3, state.settings.reducedShake);
    if (particles) {
      particles.emitBurst(this.x + this.w * 0.5, this.y + this.h * 0.5, 16, {
        r: 1.0, g: 0.30, b: 0.40, emis: 0.9, minSpd: 45, maxSpd: 130, life: 0.35, gravity: 180,
      });
    }
    return true;
  }

  getCurrentPoseName(time) {
    if (this.hurtTimer > 0.08) return 'hurt';
    if (this.shiftAnimTimer > 0) return 'shift_cast';
    if (this.dashTimer > 0) return 'dash';
    if (this.attackTimer > 0.02) {
      if (this.attackDir === 'up') return 'attack_up';
      if (this.attackDir === 'down') return 'attack_down';
      return this.comboStep === 2 ? 'attack_3' : this.comboStep === 1 ? 'attack_2' : 'attack_1';
    }
    if (this.wallDir !== 0 && !this.onGround && this.vy > 0) return 'wall_slide';
    if (!this.onGround) {
      if (this.vy < -45) return 'jump_up';
      if (this.vy > 55) return 'fall';
      return 'jump_apex';
    }
    if (this.landTimer > 0) return 'land';
    if (Math.abs(this.vx) > 20) {
      const f = Math.floor(this.runAnimTime * 9) % 4;
      return `run_${f}`;
    }
    return Math.floor(time * 2.2) % 2 === 0 ? 'idle_0' : 'idle_1';
  }

  getWaveRadius() {
    if (!this.waveActive) return 0;
    const t = clamp(this.waveTimer / this.waveDur, 0, 1);
    return 28 + easeOutQuart(t) * 760;
  }

  render(batch, sprites, reality, time) {
    const poseName = this.getCurrentPoseName(time);
    const prefix = reality === 0 ? 'drifter_v_' : 'drifter_h_';
    const slot = sprites[prefix + poseName] || sprites.drifter_v_idle_0;

    // 1. Dimensional / Phase Dash afterimages
    for (const g of this.afterimages) {
      const a = (g.life / g.maxLife) * 0.55;
      batch.draw(slot, g.x - 11, g.y - 10, 32, 36, {
        flipX: g.facing < 0, r: g.r, g: g.g, b: g.b, a, emisBoost: 0.7,
      });
    }

    // 2. Crisp Pixel-Snapped Dual-Ribbon Verlet Scarf (Dusty Teal upper + Burnt Amber inner!)
    const nodes = this.scarf.nodes;
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const steps = 3;
      const thick = i < 3 ? 3 : 2;
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const sx = Math.round(a.x + (b.x - a.x) * t);
        const sy = Math.round(a.y + (b.y - a.y) * t);
        // Dark crisp sel-out under-edge
        batch.drawRect(sprites.px, sx - 1, sy - 1, thick + 2, thick + 3, 0.08, 0.09, 0.12, 0.9);
        // Upper dusty-teal ribbon
        batch.drawRect(sprites.px, sx, sy, thick, thick, 0.34, 0.56, 0.54, 1.0);
        // Lower burnt-amber cloak ribbon
        batch.drawRect(sprites.px, sx, sy + thick - 1, thick, 2, 0.82, 0.54, 0.21, 1.0);
      }
    }

    // 3. The Drifter Sprite (centered on hitbox bottom)
    const flash = this.hurtTimer > 0.1 ? 0.95 : 0;
    const blinkAlpha = this.invulnTimer > 0 && Math.floor(time * 24) % 2 === 0 ? 0.55 : 1.0;
    batch.draw(slot, this.x - 11, this.y - 10, 32, 36, {
      flipX: this.facing < 0,
      a: blinkAlpha,
      flash,
    });

    // 4. Dimensional Blade Crescent Slash Arc
    if (this.attackTimer > 0.04 && this.attackTimer < 0.17) {
      const slashSlot = sprites[`slash_${reality}_${this.comboStep}`] || sprites.slash_0_0;
      const cx = this.x + this.w * 0.5;
      const cy = this.y + this.h * 0.5;
      if (this.attackDir === 'up') {
        batch.draw(slashSlot, cx - 18, cy - 30, 36, 28, { rot: -Math.PI * 0.5, emisBoost: 0.75 });
      } else if (this.attackDir === 'down') {
        batch.draw(slashSlot, cx - 18, cy + 2, 36, 28, { rot: Math.PI * 0.5, emisBoost: 0.75 });
      } else {
        const ox = this.facing > 0 ? cx - 4 : cx - 32;
        batch.draw(slashSlot, ox, cy - 15, 36, 28, { flipX: this.facing < 0, emisBoost: 0.8 });
      }
    }

    // 5. Shift Rejection Crimson Clash Wireframe!
    if (this.shiftRejectTimer > 0) {
      const a = Math.min(1, this.shiftRejectTimer * 4);
      batch.drawRect(sprites.px, this.x - 3, this.y - 3, this.w + 6, 2, 1.0, 0.24, 0.38, a, 1.0);
      batch.drawRect(sprites.px, this.x - 3, this.y + this.h + 1, this.w + 6, 2, 1.0, 0.24, 0.38, a, 1.0);
      batch.drawRect(sprites.px, this.x - 3, this.y - 1, 2, this.h + 2, 1.0, 0.24, 0.38, a, 1.0);
      batch.drawRect(sprites.px, this.x + this.w + 1, this.y - 1, 2, this.h + 2, 1.0, 0.24, 0.38, a, 1.0);
    }
  }
}
