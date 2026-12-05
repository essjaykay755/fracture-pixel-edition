// Interactive Dual-Reality Mechanisms, Cross-Link Causality Engine, Shrines,
// Ancient Lore Murals, Ghost Memories, Collectibles & Anchored Platforms.

import { aabbOverlap, clamp } from '../engine/math.js';
import { ABILITY } from './constants.js';

export function updateMechanisms(dt, room, player, state, input, particles, camera, audio, ui, worldTime) {
  if (!room.mechanisms) return;
  const hit = player.getAttackHitbox();
  const pBox = { x: player.x - 6, y: player.y - 4, w: player.w + 12, h: player.h + 8 };
  const reality = state.reality;
  const conv = player.convergenceTimer > 0;

  let activePrompt = null;

  // 1. Update dynamic room water levels from Sluice Valve link (Region III Grand Spillway!)
  if (room.id === 'aqu_1' && room.waterLevel) {
    const targetV = state.links.aqu_sluice_open ? 236 : 308;
    const targetH = state.links.aqu_sluice_open ? 420 : 284; // Sluice drains Hollow cistern!
    room.waterLevel[0] += (targetV - room.waterLevel[0]) * clamp(dt * 3.0, 0, 1);
    room.waterLevel[1] += (targetH - room.waterLevel[1]) * clamp(dt * 3.0, 0, 1);
  }

  for (const m of room.mechanisms) {
    // Sync persistent link state
    if (m.type === 'door') {
      m.open = evaluateLinkCondition(m.linkCondition, state);
    }
    if (m.type === 'platform') {
      m.powered = !m.requiresLink || evaluateLinkCondition(m.requiresLink, state) || m.anchored;
      const prevX = m.x;
      const prevY = m.y;
      if (m.powered && (m.moveAmpX || m.moveAmpY)) {
        const s = Math.sin(worldTime * (m.moveSpeed || 1.15) + (m.phase || 0));
        m.x = m.baseX + (m.moveAmpX || 0) * s;
        m.y = m.baseY + (m.moveAmpY || 0) * s;
      } else if (m.type === 'platform' && m.buoyant && room.waterLevel) {
        const wl = room.waterLevel[m.reality === 1 ? 1 : 0];
        const goalY = Math.min(m.baseY, wl - 10);
        m.y += (goalY - m.y) * clamp(dt * 4.0, 0, 1);
      }
      m.dx = m.x - prevX;
      m.dy = m.y - prevY;
    }

    // Linked Runestone Push-Block sync across BOTH realities!
    if (m.type === 'block' && m.linkKey) {
      m.x = state.links[m.linkKey];
    }

    const existsHere = m.reality === reality || m.reality === 2 || m.anchored || conv;
    if (!existsHere) continue;

    // --- MELEE-STRIKE ACTIVATED MECHANISMS ---
    if (hit && !player.attackHitSet.has(m.id)) {
      const mBox = { x: m.x, y: m.y, w: m.w, h: m.h };
      if (aabbOverlap(hit, mBox)) {
        if (m.type === 'conduit') {
          player.attackHitSet.add(m.id);
          state.links[m.linkKey] = true;
          m.active = true;
          if (audio) audio.playMechanism();
          if (camera) camera.addShake(2.6, 0.14, 0, 0, state.settings.reducedShake);
          particles.emitBurst(m.x + m.w * 0.5, m.y + 8, 18, {
            r: 1.0, g: 0.84, b: 0.36, emis: 1.0, minSpd: 35, maxSpd: 110, life: 0.45, gravity: 20,
          });
          ui.showBanner(m.bannerText || 'ASTRAL CONDUIT ACTIVATED — HOLLOW MECHANISM POWERED');
        } else if (m.type === 'sluice') {
          player.attackHitSet.add(m.id);
          state.links[m.linkKey] = !state.links[m.linkKey];
          m.active = state.links[m.linkKey];
          if (audio) audio.playMechanism();
          if (camera) camera.addShake(3.2, 0.22, 0, 0, state.settings.reducedShake);
          particles.emitBurst(m.x + m.w * 0.5, m.y + 12, 20, {
            r: 0.42, g: 0.90, b: 0.96, emis: 0.8, minSpd: 35, maxSpd: 110, life: 0.5, gravity: 140,
          });
          ui.showBanner(m.active ? 'SLUICE OPENED — HOLLOW CISTERN DRAINING' : 'SLUICE CLOSED — RESERVOIR REFILLED');
        } else if (m.type === 'tendril' && !state.destroyedNodes.has(m.id)) {
          player.attackHitSet.add(m.id);
          m.hp = (m.hp ?? 2) - 1;
          if (audio) audio.playHit(m.hp <= 0);
          particles.emitBurst(m.x + m.w * 0.5, m.y + m.h * 0.5, 16, {
            r: 1.0, g: 0.30, b: 0.52, emis: 1.0, minSpd: 40, maxSpd: 120, life: 0.42, gravity: 80,
          });
          if (m.hp <= 0) {
            state.destroyedNodes.add(m.id);
            state.links.can_tendrils_purged = (state.links.can_tendrils_purged || 0) + 1;
            if (camera) camera.addShake(3.8, 0.22, 0, 0, state.settings.reducedShake);
            ui.showBanner(
              state.links.can_tendrils_purged >= 3
                ? 'CORRUPTION PURGED — VERDANT SANCTUARY UNSEALED!'
                : `CORRUPTED TENDRIL PURGED (${state.links.can_tendrils_purged}/3)`
            );
          }
        } else if (m.type === 'block' && m.linkKey) {
          player.attackHitSet.add(m.id);
          const pushDir = player.facing;
          const nextX = clamp(state.links[m.linkKey] + pushDir * 32, m.minX ?? 64, m.maxX ?? 640);
          state.links[m.linkKey] = nextX;
          m.x = nextX;
          if (audio) audio.playMechanism();
          particles.emitBurst(m.x + m.w * 0.5, m.y + m.h * 0.5, 10, {
            r: 0.45, g: 0.92, b: 1.0, emis: 0.9, minSpd: 25, maxSpd: 80, life: 0.32, gravity: 40,
          });
        } else if (m.type === 'resonator') {
          player.attackHitSet.add(m.id);
          state.links[m.linkKey] = ((state.links[m.linkKey] || 0) + 1) % 3;
          if (audio) audio.playMechanism();
          particles.emitBurst(m.x + 12, m.y + 10, 12, {
            r: 1.0, g: 0.86, b: 0.42, emis: 1.0, minSpd: 30, maxSpd: 90, life: 0.35, gravity: 0,
          });
          if (state.links.cit_resonator_v === 2 && state.links.cit_resonator_h === 2) {
            ui.showBanner('DUAL RESONATORS ALIGNED — ARCHIVE VAULT UNSEALED!');
          }
        }
      }
    }

    // --- TOUCH / PROXIMITY INTERACTIONS ---
    if (!aabbOverlap(pBox, { x: m.x, y: m.y, w: m.w, h: m.h })) continue;

    if (m.type === 'ability_shrine' && !state.hasAbility(m.abilityId)) {
      state.unlockAbility(m.abilityId);
      if (audio) audio.playAbilityUnlock();
      if (camera) camera.addShake(4.0, 0.35, 0, 0, state.settings.reducedShake);
      particles.emitBurst(m.x + m.w * 0.5, m.y + 12, 34, {
        r: 0.55, g: 0.94, b: 1.0, emis: 1.0, minSpd: 45, maxSpd: 165, life: 0.72, gravity: -15,
      });
      ui.showAbilityUnlock(m.title, m.subtitle, m.keyHint);
      // Opening Observatory dramatic reveal: immediately trigger the very first Fracture Wave!
      if (m.abilityId === ABILITY.SHIFT) {
        player.tryFractureShift(
          { validateFractureShift: () => ({ ok: true, dx: 0, dy: 0 }) },
          state, room, particles, camera, audio, true
        );
      }
      state.save();
    } else if (m.type === 'shard' && !state.collectedShards.has(m.id)) {
      state.collectedShards.add(m.id);
      state.maxHp = Math.min(9, state.maxHp + 1);
      state.hp = state.maxHp;
      if (audio) audio.playAbilityUnlock();
      particles.emitBurst(m.x + 8, m.y + 8, 22, {
        r: 0.45, g: 0.96, b: 0.88, emis: 1.0, minSpd: 35, maxSpd: 120, life: 0.55, gravity: 0,
      });
      ui.showBanner('HEALTH SHARD RECOVERED — VITALITY INCREASED');
      state.save();
    } else if (m.type === 'fragment' && !state.fragments[m.fragmentKey]) {
      state.fragments[m.fragmentKey] = true;
      if (audio) audio.playAbilityUnlock();
      if (camera) camera.addShake(4.2, 0.3, 0, 0, state.settings.reducedShake);
      particles.emitBurst(m.x + 8, m.y + 8, 30, {
        r: 1.0, g: 0.84, b: 0.40, emis: 1.0, minSpd: 45, maxSpd: 150, life: 0.65, gravity: -10,
      });
      ui.showAbilityUnlock(
        `RESONANCE FRAGMENT ${state.fragmentCount()}/3`,
        m.fragmentName,
        state.fragmentCount() >= 3 ? 'THE FRACTURE CORE SEAL AWAITS IN HIGH VIADUCT' : 'SEEK THE REMAINING FRAGMENTS ACROSS AETHERIS'
      );
      if (state.fragmentCount() >= 3) state.links.core_seal_open = true;
      state.save();
    } else if (m.type === 'checkpoint') {
      activePrompt = { x: m.x + m.w * 0.5, y: m.y - 10, text: '[UP/ENTER] REST & SAVE' };
      if (!state.activatedShrines.has(m.id)) {
        state.activatedShrines.add(m.id);
        state.spawnRoomId = room.id;
        state.spawnX = m.x + 8;
        state.spawnY = m.y + m.h - player.h;
        state.hp = state.maxHp;
        if (audio) audio.playCheckpoint();
        particles.emitBurst(m.x + 14, m.y + 12, 18, {
          r: 0.46, g: 0.94, b: 1.0, emis: 1.0, minSpd: 25, maxSpd: 90, life: 0.5, gravity: -30,
        });
        ui.showBanner('RESONANCE SHRINE ATTUNED — PROGRESS SAVED');
        state.save();
      } else if (input.wasPressed('interact')) {
        state.spawnRoomId = room.id;
        state.spawnX = m.x + 8;
        state.spawnY = m.y + m.h - player.h;
        state.hp = state.maxHp;
        if (audio) audio.playCheckpoint();
        ui.showBanner('VITALITY RESTORED — PROGRESS SAVED');
        state.save();
      }
    } else if (m.type === 'mural') {
      activePrompt = { x: m.x + m.w * 0.5, y: m.y - 10, text: '[ENTER] READ INSCRIPTION' };
      if (input.wasPressed('interact')) {
        state.readMurals.add(m.id);
        ui.showInscription(m.title, m.lines);
      }
    } else if (m.type === 'shortcut_lever' && !state.links[m.linkKey]) {
      activePrompt = { x: m.x + m.w * 0.5, y: m.y - 10, text: '[ENTER] ACTIVATE SHORTCUT' };
      if (input.wasPressed('interact') || (hit && aabbOverlap(hit, { x: m.x, y: m.y, w: m.w, h: m.h }))) {
        state.links[m.linkKey] = true;
        if (audio) audio.playMechanism();
        ui.showBanner(m.bannerText || 'SHORTCUT UNLOCKED!');
        state.save();
      }
    } else if (m.type === 'loom_crown' && state.links.architect_defeated && !state.gameCompleted) {
      activePrompt = { x: m.x + m.w * 0.5, y: m.y - 12, text: '[ENTER] MEND THE FRACTURED LOOM' };
      if (input.wasPressed('interact')) {
        state.gameCompleted = true;
        state.save();
        if (audio) audio.playAbilityUnlock();
        ui.triggerEnding(state);
      }
    }
  }

  ui.activePrompt = activePrompt;
}

export function evaluateLinkCondition(cond, state) {
  if (!cond) return false;
  if (cond === 'obs_bridge_power') return !!state.links.obs_bridge_power;
  if (cond === 'can_tendrils_purged') return (state.links.can_tendrils_purged || 0) >= 3;
  if (cond === 'can_shortcut_open') return !!state.links.can_shortcut_open;
  if (cond === 'aqu_boss_defeated') return !!state.links.aqu_boss_defeated;
  if (cond === 'cit_resonators_aligned') return state.links.cit_resonator_v === 2 && state.links.cit_resonator_h === 2;
  if (cond === 'cit_elevator_open') return !!state.links.cit_elevator_open;
  if (cond === 'core_seal_open') return !!state.links.core_seal_open || state.fragmentCount() >= 2;
  if (cond === 'cor_bridge_power') return !!state.links.cor_bridge_power;
  if (cond === 'architect_defeated') return !!state.links.architect_defeated;
  return !!state.links[cond];
}

export function renderMechanisms(batch, sprites, room, state, reality, time, lights) {
  if (!room.mechanisms) return;
  for (const m of room.mechanisms) {
    if (m.type === 'tendril' && state.destroyedNodes.has(m.id)) continue;
    if (m.type === 'shard' && state.collectedShards.has(m.id)) continue;
    if (m.type === 'fragment' && state.fragments[m.fragmentKey]) continue;

    const showHere = m.reality === reality || m.reality === 2 || m.anchored;
    if (!showHere) continue;

    const bob = Math.sin(time * 3.5 + m.x * 0.05) * 2.5;

    if (m.type === 'checkpoint') {
      const lit = state.activatedShrines.has(m.id);
      batch.draw(lit ? sprites.shrine_check_1 : sprites.shrine_check_0, m.x, m.y, 28, 38);
      if (lit && lights) {
        lights.push({ x: m.x + 14, y: m.y + 12, radius: 75, r: 0.42, g: 0.92, b: 1.0, intensity: 0.95 });
      }
    } else if (m.type === 'ability_shrine') {
      const unlocked = state.hasAbility(m.abilityId);
      batch.draw(unlocked ? sprites.shrine_ability_0 : sprites.shrine_ability_1, m.x, m.y, 28, 38);
      if (!unlocked && lights) {
        lights.push({ x: m.x + 14, y: m.y + 10, radius: 95, r: 1.0, g: 0.84, b: 0.42, intensity: 1.1 });
      }
    } else if (m.type === 'conduit') {
      const active = !!state.links[m.linkKey];
      batch.draw(active ? sprites.mech_conduit_1 : sprites.mech_conduit_0, m.x, m.y, 24, 28);
      if (lights) {
        lights.push({ x: m.x + 12, y: m.y + 8, radius: active ? 80 : 42, r: 1.0, g: 0.80, b: 0.34, intensity: active ? 1.0 : 0.45 });
      }
    } else if (m.type === 'sluice') {
      const active = !!state.links[m.linkKey];
      batch.draw(active ? sprites.mech_sluice_1 : sprites.mech_sluice_0, m.x, m.y, 24, 28);
    } else if (m.type === 'tendril') {
      batch.draw(sprites.mech_tendril, m.x, m.y + Math.sin(time * 6 + m.x) * 1.2, 24, 28);
      if (lights) {
        lights.push({ x: m.x + 12, y: m.y + 14, radius: 64, r: 1.0, g: 0.28, b: 0.52, intensity: 0.9 });
      }
    } else if (m.type === 'block') {
      batch.draw(reality === 0 ? sprites.mech_block_v : sprites.mech_block_h, m.x, m.y - 4, 24, 28);
    } else if (m.type === 'resonator') {
      const val = state.links[m.linkKey] || 0;
      batch.draw(reality === 0 ? sprites.mech_resonator_v : sprites.mech_resonator_h, m.x, m.y, 24, 28);
      // Draw alignment light beam showing current angle (0=left, 1=right, 2=upward aligned!)
      const aligned = val === 2;
      const bx = m.x + 12;
      const by = m.y + 8;
      if (aligned) {
        batch.drawRect(sprites.px, bx - 1, by - 46, 3, 46, 1.0, 0.88, 0.45, 0.85, 1.0);
      } else {
        const dir = val === 0 ? -1 : 1;
        batch.drawRect(sprites.px, dir > 0 ? bx : bx - 36, by, 36, 2, 0.72, 0.45, 1.0, 0.75, 0.9);
      }
    } else if (m.type === 'mural') {
      batch.draw(sprites.prop_mural, m.x, m.y, 24, 28);
      if (lights) {
        lights.push({ x: m.x + 12, y: m.y + 12, radius: 52, r: 0.95, g: 0.80, b: 0.42, intensity: 0.5 });
      }
    } else if (m.type === 'shortcut_lever') {
      const open = !!state.links[m.linkKey];
      batch.draw(open ? sprites.mech_conduit_1 : sprites.mech_conduit_0, m.x, m.y, 24, 28);
    } else if (m.type === 'shard') {
      batch.draw(sprites.icon_shard, m.x, m.y + bob, 16, 16, { emisBoost: 0.45 });
      if (lights) lights.push({ x: m.x + 8, y: m.y + 8, radius: 55, r: 0.42, g: 0.96, b: 0.88, intensity: 0.85 });
    } else if (m.type === 'fragment') {
      batch.draw(sprites.icon_fragment, m.x, m.y + bob, 16, 16, { emisBoost: 0.6 });
      if (lights) lights.push({ x: m.x + 8, y: m.y + 8, radius: 85, r: 1.0, g: 0.84, b: 0.40, intensity: 1.1 });
    } else if (m.type === 'door') {
      if (!m.open) {
        const slot = reality === 0 ? sprites.v_metal : sprites.h_metal;
        for (let dy = 0; dy < m.h; dy += 16) {
          for (let dx = 0; dx < m.w; dx += 16) {
            batch.draw(slot, m.x + dx, m.y + dy, Math.min(16, m.w - dx), Math.min(16, m.h - dy));
          }
        }
        // Locked glowing seal bar
        batch.drawRect(sprites.px, m.x + m.w * 0.5 - 1, m.y + 4, 2, m.h - 8, 1.0, 0.32, 0.48, 0.9, 0.95);
      }
    } else if (m.type === 'platform') {
      if (!m.powered && m.requiresLink && !m.anchored) {
        // Faint dormant ghost outline so player sees where the powered platform will materialize!
        batch.drawRect(sprites.px, m.x, m.y, m.w, 2, 0.48, 0.44, 0.72, 0.45, 0.4);
      } else {
        const slot = m.anchorable
          ? (reality === 0 ? sprites.v_anchor : sprites.h_anchor)
          : (reality === 0 ? sprites.v_metal : sprites.h_metal);
        for (let dx = 0; dx < m.w; dx += 16) {
          batch.draw(slot, m.x + dx, m.y, Math.min(16, m.w - dx), m.h);
        }
      }
    } else if (m.type === 'loom_crown' && state.links.architect_defeated) {
      batch.draw(sprites.shrine_ability_1, m.x, m.y, 28, 38, { emisBoost: 0.55 });
      if (lights) lights.push({ x: m.x + 14, y: m.y + 10, radius: 130, r: 1.0, g: 0.92, b: 0.65, intensity: 1.35 });
    }

    // Visual Anchor Octagram Halo & Countdown Ring on Reality-Anchored objects!
    if (m.anchored) {
      const pulse = 0.7 + 0.3 * Math.sin(time * 10);
      batch.drawRect(sprites.px, m.x - 2, m.y - 2, m.w + 4, 2, 1.0, 0.85, 0.36, pulse, 1.0);
      batch.drawRect(sprites.px, m.x - 2, m.y + m.h, m.w + 4, 2, 0.44, 0.92, 1.0, pulse, 1.0);
    } else if (m.anchorable && state.hasAbility(ABILITY.ANCHOR)) {
      // Subtle twinkling anchorable indicator corner dots
      batch.drawRect(sprites.px, m.x + 2, m.y - 3, 3, 2, 1.0, 0.88, 0.44, 0.75, 0.8);
      batch.drawRect(sprites.px, m.x + m.w - 5, m.y - 3, 3, 2, 0.45, 0.92, 1.0, 0.75, 0.8);
    }
  }
}
