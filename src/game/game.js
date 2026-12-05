// Master Fixed-Timestep Game Engine for FRACTURE — Between Two Worlds.
// Coordinates WebGL 2 Multi-Pass Renderer, Dual-Reality Simulation, 16 Interconnected Rooms,
// Safe Fracture Shift, Combat, Bosses, Procedural Audio, World Map, Title/Menus & Dev Tools.

import {
  FIXED_DT,
  LOGICAL_H,
  LOGICAL_W,
  MAX_FRAME_DT,
  PHYSICS,
  REALITY,
} from './constants.js';
import { aabbOverlap, clamp } from '../engine/math.js';
import { InputManager } from '../engine/input.js';
import { FractureRenderer } from '../engine/webgl/renderer.js';
import { ProceduralAudioEngine } from '../engine/audio/audioEngine.js';
import { WorldCollider } from '../engine/physics/collision.js';
import { buildProceduralAtlas } from '../art/atlasBuilder.js';
import { GameState } from './state.js';
import { GameCamera } from './camera.js';
import { ParticleSystem } from './particles.js';
import { Player } from './player.js';
import { renderMechanisms, updateMechanisms } from './mechanisms.js';
import { EnemyManager } from './enemies.js';
import { BossController } from './bosses.js';
import { renderRoomLayer } from './worldBuilder.js';
import { buildObservatoryRooms } from './rooms/observatory.js';
import { buildCanopyRooms } from './rooms/canopy.js';
import { buildAqueductRooms } from './rooms/aqueduct.js';
import { buildCityRooms } from './rooms/city.js';
import { buildCoreRooms } from './rooms/core.js';
import { HudOverlay } from '../ui/hud.js';
import { WorldMapUI } from '../ui/worldMap.js';
import { MenuSystem } from '../ui/menus.js';
import { DebugOverlay } from '../tools/debugOverlay.js';

export function buildAllRooms() {
  return {
    ...buildObservatoryRooms(),
    ...buildCanopyRooms(),
    ...buildAqueductRooms(),
    ...buildCityRooms(),
    ...buildCoreRooms(),
  };
}

export class FractureGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.atlas = buildProceduralAtlas();
    this.renderer = new FractureRenderer(canvas, this.atlas);
    this.input = new InputManager(canvas);
    this.audio = new ProceduralAudioEngine();
    this.input.onFirstGesture(() => this.audio.unlock());

    this.state = new GameState();
    this.rooms = buildAllRooms();
    this.camera = new GameCamera();
    this.particles = new ParticleSystem();
    this.player = new Player(88, 272);
    this.enemies = new EnemyManager();
    this.boss = new BossController();
    this.hud = new HudOverlay();
    this.worldMap = new WorldMapUI();
    this.menus = new MenuSystem();
    this.debug = new DebugOverlay();

    this.worldTime = 0;
    this.hitStopTimer = 0;
    this.damageFlash = 0;
    this.roomTransitionCooldown = 0;
    this._accum = 0;
    this._lastTs = 0;
    this._rafId = 0;

    // Load Awakening Chamber as live scenic backdrop behind animated Title Screen!
    this.loadRoom('obs_1', 210, 290, true);
    this.camera.snapTo(436, 178, this.room.cols * 16, this.room.rows * 16);

    window.addEventListener('resize', () => this.renderer.resize());

    // Expose clean runtime API for QA verification & developer scripting
    window.__FRACTURE__ = this;
  }

  startNewGame() {
    this.state.reset();
    this.audio.setReality(REALITY.VERDANT, 0.15);
    this.hud.endingData = null;
    this.loadRoom('obs_1', 88, 290);
    this.hud.showBanner('AWAKEN IN THE FORGOTTEN OBSERVATORY');
  }

  continueGame() {
    if (!this.state.load()) {
      this.startNewGame();
      return;
    }
    this.audio.settings.master = this.state.settings.masterVol;
    this.audio.settings.music = this.state.settings.musicVol;
    this.audio.settings.sfx = this.state.settings.sfxVol;
    this.audio.applyVolumes();
    this.audio.setReality(this.state.reality, 0.15);
    this.loadRoom(this.state.spawnRoomId, this.state.spawnX, this.state.spawnY);
  }

  respawnAtShrine() {
    this.state.hp = this.state.maxHp;
    this.loadRoom(this.state.spawnRoomId, this.state.spawnX, this.state.spawnY);
  }

  loadRoom(roomId, spawnX, spawnY, silent = false) {
    const room = this.rooms[roomId];
    if (!room) return;
    this.room = room;
    this.state.currentRoomId = roomId;
    this.state.visitedRooms.add(roomId);
    this.collider = new WorldCollider(room, this.state);
    this.player.resetAt(spawnX, spawnY, this.state.reality);
    // Ensure spawn position is guaranteed clear in current reality
    const safe = this.collider.validateFractureShift(this.player, this.state.reality, {});
    if (safe.ok) {
      this.player.x += safe.dx;
      this.player.y += safe.dy;
    }
    this.enemies.loadFromRoom(room);
    this.boss.spawnForRoom(room, this.state);
    this.particles.clear();
    this.camera.snapTo(this.player.x, this.player.y, room.cols * 16, room.rows * 16);
    this.roomTransitionCooldown = 0.25;
    if (!silent) {
      this.hud.showRoomName(room.name);
      if (this.boss.active) {
        this.hud.showBanner(`${this.boss.active.name} — ${this.boss.active.subtitle}`, 3.8);
      }
    }
  }

  triggerHitStop(sec) {
    this.hitStopTimer = Math.max(this.hitStopTimer, sec);
  }

  start() {
    this._lastTs = performance.now();
    const tick = (ts) => {
      const rawDt = Math.min(MAX_FRAME_DT, Math.max(0, (ts - this._lastTs) / 1000));
      this._lastTs = ts;
      this.debug.sampleFrame(rawDt);

      this._accum += rawDt;
      while (this._accum >= FIXED_DT) {
        this.fixedUpdate(FIXED_DT);
        this._accum -= FIXED_DT;
      }
      this.renderFrame();
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  fixedUpdate(dt) {
    this.input.poll();
    this.worldTime += dt;
    this.debug.handleKeys(this.input, this);

    if (this.menus.screen !== 'playing') {
      // Animate living background world during Title Screen!
      if (this.menus.screen === 'title') {
        this.particles.update(dt, this.camera.renderX, this.camera.renderY, this.room.region, REALITY.VERDANT, null, true);
        this.particles.update(dt, this.camera.renderX, this.camera.renderY, this.room.region, REALITY.HOLLOW, null, true);
      }
      this.menus.update(this.input, this);
      this.input.clearTransient();
      return;
    }

    // Check ending trigger
    if (this.hud.endingData) {
      this.menus.screen = 'ending';
      this.input.clearTransient();
      return;
    }

    // Map toggle (avoid closing on the exact same tick it opens!)
    if (this.worldMap.open) {
      this.worldMap.update(this.input);
      this.input.clearTransient();
      return;
    }
    if (this.input.wasPressed('map') && !this.hud.inscription) {
      this.worldMap.toggle();
      this.input.clearTransient();
      return;
    }

    // Pause toggle
    if (this.input.wasPressed('pause') && !this.hud.inscription) {
      this.menus.screen = 'pause';
      this.menus.cursor = 0;
      this.input.clearTransient();
      return;
    }

    this.hud.update(dt, this.input);
    if (this.hud.inscription) {
      this.input.clearTransient();
      return;
    }

    // Combat Hit-Stop freeze frames for tactile punch!
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      this.input.clearTransient();
      return;
    }

    this.state.playTime += dt;
    this.roomTransitionCooldown = Math.max(0, this.roomTransitionCooldown - dt);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.5);

    const prevHp = this.state.hp;

    // 1. Update Mechanisms & Cross-Link Causality
    updateMechanisms(dt, this.room, this.player, this.state, this.input, this.particles, this.camera, this.audio, this.hud, this.worldTime);

    // 2. Update Player (Movement, Abilities, Safe Fracture Shift, Combat, Verlet Scarf)
    this.player.update(dt, this.input, this.collider, this.state, this.room, this.particles, this.camera, this.audio, this.worldTime);

    // 3. Update Enemies & Bosses
    this.enemies.update(dt, this.player, this.collider, this.state, this.particles, this.camera, this.audio, this);
    this.boss.update(dt, this.player, this.collider, this.state, this.room, this.particles, this.camera, this.audio, this.hud, this);

    if (this.state.hp < prevHp) this.damageFlash = 1.0;

    // 4. Bottom pit fall safety -> damage & return to last safe floor OR death respawn at Shrine!
    if (this.player.y > this.room.rows * 16 + 32) {
      // Check if falling through a valid bottom room exit first!
      const tookExit = this._checkRoomExits();
      if (!tookExit) {
        this.player.takeDamage(1, 0, this.state, this.particles, this.camera, this.audio);
        if (this.state.hp > 0) {
          this.player.x = this.player.lastSafeX;
          this.player.y = this.player.lastSafeY - 4;
          this.player.vx = 0;
          this.player.vy = -60;
        }
      }
    } else {
      this._checkRoomExits();
    }

    // 5. Player Death -> Clean Respawn at last attuned Resonance Shrine!
    if (this.state.hp <= 0) {
      this.state.deaths++;
      this.state.hp = this.state.maxHp;
      this.loadRoom(this.state.spawnRoomId, this.state.spawnX, this.state.spawnY);
      this.hud.showBanner('RESTORED AT RESONANCE SHRINE');
    }

    // 6. Camera, Atmospheric Ecosystem & Procedural Audio
    this.camera.update(dt, this.player, this.room, this.state.settings.reducedShake);
    this.particles.update(
      dt, this.camera.renderX, this.camera.renderY,
      this.room.region, this.state.reality, this.audio, this.state.settings.reducedFlash
    );
    this.audio.update(dt, !!(this.boss.active && !this.boss.active.defeated), this.player.inWater);

    this.input.clearTransient();
  }

  _checkRoomExits() {
    if (this.roomTransitionCooldown > 0 || !this.room.exits) return false;
    const pBox = { x: this.player.x, y: this.player.y, w: this.player.w, h: this.player.h };
    for (const ex of this.room.exits) {
      if (aabbOverlap(pBox, ex)) {
        this.loadRoom(ex.toRoom, ex.toX, ex.toY);
        return true;
      }
    }
    return false;
  }

  renderFrame() {
    this.renderer.resetStats();
    const isTitle = this.menus.screen === 'title';
    const isDevSplit = this.debug.enabled && this.debug.sideBySide;
    const waveOn = this.player.waveActive;
    const echoOn = this.player.echoTimer > 0;
    const convOn = this.player.convergenceTimer > 0;
    const coreSeam = this.room.coreInstability || 0;

    // Performance Win: Render BOTH realities ONLY when visible simultaneously!
    const needBoth = isTitle || isDevSplit || waveOn || echoOn || convOn || coreSeam > 0.01;
    this.renderer.stats.dualRendered = needBoth;

    const camX = this.camera.renderX;
    const camY = this.camera.renderY;
    const shadowQ = this.state.settings.shadowQuality;

    const renderOneReality = (reality) => {
      const lights = [];
      // Player Arm-Device Dynamic Light (casts real 2D raymarched shadows!)
      if (!isTitle) {
        const pc = this.player.getCenter();
        lights.push({
          x: pc.x, y: pc.y - 2, radius: reality === 0 ? 96 : 115,
          r: reality === 0 ? 1.0 : 0.44,
          g: reality === 0 ? 0.86 : 0.90,
          b: reality === 0 ? 0.50 : 1.0,
          intensity: reality === 0 ? 0.72 : 1.05,
        });
      }

      const drawWorld = (batch, r) => {
        renderRoomLayer(batch, this.atlas.sprites, this.room, r, camX, camY, this.worldTime, lights, 'back');
        renderRoomLayer(batch, this.atlas.sprites, this.room, r, camX, camY, this.worldTime, lights, 'tiles');
        renderMechanisms(batch, this.atlas.sprites, this.room, this.state, r, this.worldTime, lights);
        if (!isTitle) {
          this.enemies.render(batch, this.atlas.sprites, r, this.player, this.worldTime, lights);
          this.boss.render(batch, this.atlas.sprites, r, this.worldTime, lights);
          this.player.render(batch, this.atlas.sprites, r, this.worldTime);
        }
        this.particles.render(batch, this.atlas.sprites.px, r, this.worldTime);
        if (!isTitle) {
          this.debug.renderWorldHitboxes(batch, this.atlas.sprites.px, this.player, this.enemies, this.boss.active);
        }
      };

      const drawOccluders = (batch, r) => {
        renderRoomLayer(batch, this.atlas.sprites, this.room, r, camX, camY, this.worldTime, null, 'occluders');
      };

      let doorHash = this.room.id;
      if (this.room.mechanisms) {
        for (const m of this.room.mechanisms) {
          if (m.type === 'door') doorHash += m.open ? '1' : '0';
        }
      }
      this.renderer.renderReality(reality, {
        regionId: this.room.region,
        camX,
        camY,
        time: this.worldTime,
        lightning: this.particles.lightningFlash,
        lights,
        shadowQuality: shadowQ,
        doorHash,
      }, drawWorld, drawOccluders);
    };

    if (needBoth) {
      renderOneReality(REALITY.VERDANT);
      renderOneReality(REALITY.HOLLOW);
    } else {
      renderOneReality(this.state.reality);
    }

    // Determine Compositor Mode
    let mode = 0;
    let originX = this.player.x + this.player.w * 0.5 - camX;
    let originY = this.player.y + this.player.h * 0.5 - camY;
    let waveRadius = 0;
    let waveProgress = 0;
    let effectRadius = 0;
    let effectAlpha = 0;

    if (isTitle) {
      mode = 4;
      originX = 320 + Math.sin(this.worldTime * 0.55) * 42;
      originY = 180;
    } else if (isDevSplit) {
      mode = 5;
    } else if (waveOn) {
      mode = 1;
      originX = this.player.waveOriginX - camX;
      originY = this.player.waveOriginY - camY;
      waveRadius = this.player.getWaveRadius();
      waveProgress = clamp(this.player.waveTimer / this.player.waveDur, 0, 1);
    } else if (convOn) {
      mode = 3;
      effectRadius = PHYSICS.CONVERGENCE_RADIUS;
      effectAlpha = clamp(Math.min(this.player.convergenceTimer * 2.5, (PHYSICS.CONVERGENCE_DUR - this.player.convergenceTimer) * 4 + 0.25), 0, 1);
    } else if (echoOn) {
      mode = 2;
      effectRadius = PHYSICS.ECHO_RADIUS;
      effectAlpha = clamp(Math.min(this.player.echoTimer * 3.0, (PHYSICS.ECHO_DUR - this.player.echoTimer) * 5 + 0.25), 0, 1);
    }

    const lowHpPulse = this.state.hp === 1 && !isTitle ? (0.35 + 0.25 * Math.sin(this.worldTime * 6)) : 0;

    this.renderer.compositeAndPresent({
      time: this.worldTime,
      mode,
      activeReality: this.state.reality,
      originX,
      originY,
      waveRadius,
      waveProgress,
      effectRadius,
      effectAlpha,
      reducedDistort: this.state.settings.reducedDistortion,
      damagePulse: Math.max(this.damageFlash, lowHpPulse),
      coreSeam,
    }, (batch) => {
      if (this.menus.screen === 'playing') {
        this.hud.render(batch, this.atlas, this.state, this.player, this.boss.active, camX, camY, this.worldTime);
        this.worldMap.render(batch, this.atlas, this.rooms, this.state, this.worldTime);
      } else {
        this.menus.render(batch, this.atlas, this.state, this.hud, this.worldTime);
      }
      this.debug.renderOverlay(batch, this.atlas, this);
    });
  }
}
