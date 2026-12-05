// Persistent Dual-World Game State, CrossLink Causality Registry & Save Manager.
// All cross-reality causality is explicitly modeled here — zero hidden spaghetti flags!

import { ABILITY, REALITY } from './constants.js';

const SAVE_KEY = 'fracture_between_two_worlds_save_v1';

export class GameState {
  constructor() {
    this.reset();
  }

  reset() {
    this.reality = REALITY.VERDANT;
    this.currentRoomId = 'obs_1';
    this.spawnRoomId = 'obs_1';
    this.spawnX = 88;
    this.spawnY = 272;

    this.maxHp = 5;
    this.hp = 5;

    this.abilities = {
      [ABILITY.SHIFT]: false,       // Unlocked ~20s into obs_1!
      [ABILITY.ECHO]: false,        // Unlocked in can_2 (Living Canopy)
      [ABILITY.DASH]: false,        // Unlocked in aqu_2 (Sunken Aqueduct)
      [ABILITY.ANCHOR]: false,      // Unlocked in cit_2 (City of Echoes)
      [ABILITY.CONVERGENCE]: false, // Unlocked in cor_2 (Fracture Core)
    };

    // Three Resonance Fragments unlocking the Fracture Core Seal
    this.fragments = {
      canopy: false,
      aqueduct: false,
      city: false,
    };

    // Explicit Cross-Reality Causality State Registry (DIMENSION_RULES.md §4)
    this.links = {
      obs_bridge_power: false,    // Verdant Solar Conduit -> powers Hollow drawbridge in obs_2
      can_tendrils_purged: 0,     // 3 Hollow tendrils destroyed -> unseals Verdant gate in can_3
      can_shortcut_open: false,   // Shortcut from can_3 back to obs_3
      aqu_sluice_open: false,     // Verdant Sluice Valve -> drains Hollow cistern & floats Verdant raft in aqu_1
      aqu_boss_defeated: false,   // Twin Sentinel defeated -> opens ascent to City of Echoes
      cit_block_x: 340,           // Linked Runestone Block shared x-coordinate in cit_3
      cit_resonator_v: 0,         // Verdant Resonator alignment angle (0..2, target=2) in cit_3
      cit_resonator_h: 1,         // Hollow Resonator alignment angle (0..2, target=2) in cit_3
      cit_elevator_open: false,   // Shortcut elevator linking cit_4 back to obs_3!
      core_seal_open: false,      // Opens descent from cit_4 to cor_1
      cor_bridge_power: false,    // Convergence puzzle bridge in cor_2
      architect_defeated: false,  // Final Boss defeated -> Loom Reconstruction Finale!
    };

    // Discovery & progress sets
    this.visitedRooms = new Set(['obs_1']);
    this.activatedShrines = new Set();
    this.collectedShards = new Set();
    this.readMurals = new Set();
    this.destroyedNodes = new Set();

    // Run telemetry (shown in Completion Ending sequence)
    this.playTime = 0;
    this.shiftCount = 0;
    this.deaths = 0;
    this.gameCompleted = false;

    // Accessibility & quality preferences
    this.settings = {
      masterVol: 0.72,
      musicVol: 0.58,
      sfxVol: 0.80,
      reducedShake: false,
      reducedFlash: false,
      reducedDistortion: false,
      highContrastBadge: false,
      shadowQuality: 2, // 2=High, 1=Medium, 0=Low
    };
  }

  hasAbility(id) {
    return !!this.abilities[id];
  }

  unlockAbility(id) {
    this.abilities[id] = true;
  }

  fragmentCount() {
    return (this.fragments.canopy ? 1 : 0) + (this.fragments.aqueduct ? 1 : 0) + (this.fragments.city ? 1 : 0);
  }

  hasSave() {
    try {
      return typeof localStorage !== 'undefined' && !!localStorage.getItem(SAVE_KEY);
    } catch (_) {
      return false;
    }
  }

  save() {
    try {
      if (typeof localStorage === 'undefined') return false;
      const payload = {
        reality: this.reality,
        currentRoomId: this.currentRoomId,
        spawnRoomId: this.spawnRoomId,
        spawnX: this.spawnX,
        spawnY: this.spawnY,
        maxHp: this.maxHp,
        hp: this.hp,
        abilities: this.abilities,
        fragments: this.fragments,
        links: this.links,
        visitedRooms: [...this.visitedRooms],
        activatedShrines: [...this.activatedShrines],
        collectedShards: [...this.collectedShards],
        readMurals: [...this.readMurals],
        destroyedNodes: [...this.destroyedNodes],
        playTime: this.playTime,
        shiftCount: this.shiftCount,
        deaths: this.deaths,
        gameCompleted: this.gameCompleted,
        settings: this.settings,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      return true;
    } catch (_) {
      return false;
    }
  }

  load() {
    try {
      if (typeof localStorage === 'undefined') return false;
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      this.reset();
      this.reality = data.reality ?? 0;
      this.currentRoomId = data.spawnRoomId || data.currentRoomId || 'obs_1';
      this.spawnRoomId = data.spawnRoomId || 'obs_1';
      this.spawnX = data.spawnX ?? 88;
      this.spawnY = data.spawnY ?? 272;
      this.maxHp = data.maxHp ?? 5;
      this.hp = Math.max(1, data.hp ?? this.maxHp);
      Object.assign(this.abilities, data.abilities || {});
      Object.assign(this.fragments, data.fragments || {});
      Object.assign(this.links, data.links || {});
      this.visitedRooms = new Set(data.visitedRooms || ['obs_1']);
      this.activatedShrines = new Set(data.activatedShrines || []);
      this.collectedShards = new Set(data.collectedShards || []);
      this.readMurals = new Set(data.readMurals || []);
      this.destroyedNodes = new Set(data.destroyedNodes || []);
      this.playTime = data.playTime || 0;
      this.shiftCount = data.shiftCount || 0;
      this.deaths = data.deaths || 0;
      this.gameCompleted = !!data.gameCompleted;
      Object.assign(this.settings, data.settings || {});
      return true;
    } catch (_) {
      return false;
    }
  }
}
