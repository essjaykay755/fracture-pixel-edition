// Region III — THE SUNKEN AQUEDUCT (3 Interconnected Rooms)
// Reflective animated water, Sluice Valve cross-reality water-level puzzle,
// Phase Dash Shrine + Dimensional Barrier Gates, and BOSS 1: THE TWIN SENTINEL!

import { ABILITY, REGION, TILE } from '../constants.js';
import { RoomBuilder } from '../worldBuilder.js';

export function buildAqueductRooms() {
  const rooms = {};

  // =========================================================================
  // R07: GRAND SPILLWAY (84x28) — Sluice Valve Water-Level Cross-Reality Puzzle!
  // =========================================================================
  const aqu1 = new RoomBuilder('aqu_1', 'GRAND SPILLWAY', REGION.AQUEDUCT, 84, 28, { x: 6, y: 4, w: 3, h: 1 });
  aqu1.border(TILE.BRICK, TILE.BRICK);
  aqu1.carve(2, 6, 0, 12, 2);     // Top entry from Observatory Descent (obs_3)
  aqu1.carve(2, 82, 16, 2, 6);    // East -> Drained Cistern (aqu_2)
  aqu1.carve(2, 24, 0, 40, 2);    // Open sunlit aqueduct arcade sky!

  // Dynamic dual-reality water level controlled by the Verdant Sluice Valve!
  aqu1.room.waterLevel = [308, 284]; // [Verdant Y, Hollow Y] — Valve drains Hollow cistern & raises Verdant!
  aqu1.room.hollowWaterToxic = true; // Corrupted Hollow sludge hurts until drained via Verdant sluice!

  // Entry balcony & stepped stone arches
  aqu1.fill(2, 2, 16, 16, 2, TILE.BRICK);
  aqu1.fill(2, 18, 12, 12, 1, TILE.ONE_WAY); // Upper sluice platform
  aqu1.fill(0, 12, 4, 1, 12, TILE.VINE);     // Climb back up to obs_3!
  aqu1.fill(2, 2, 24, 80, 4, TILE.BRICK);    // Basin floor
  // Mid-reservoir stone piers
  aqu1.fill(2, 34, 18, 6, 6, TILE.BRICK);
  aqu1.fill(2, 54, 18, 6, 6, TILE.BRICK);
  // Eastern exit gallery (accessible by crossing drained Hollow channel OR floating Verdant raft!)
  aqu1.fill(2, 68, 22, 14, 2, TILE.BRICK);
  aqu1.fill(0, 68, 13, 14, 1, TILE.ONE_WAY); // High Verdant walkway

  // Monumental Aqueduct Arcade & Giant Spinning Waterwheels! (REF-05!)
  aqu1.colonnade(4, 6, 10, 8);
  aqu1.prop({
    spriteV: 'prop_waterwheel_v', spriteH: 'prop_waterwheel_h',
    x: 420, y: 204, w: 72, h: 72, reality: 2, layer: 'back', rotSpeed: 0.45,
  });
  aqu1.prop({
    spriteV: 'prop_waterwheel_v', spriteH: 'prop_waterwheel_h',
    x: 780, y: 204, w: 72, h: 72, reality: 2, layer: 'back', rotSpeed: -0.38,
  });
  aqu1.torchAndCrystal(10, 14);
  aqu1.torchAndCrystal(36, 16);
  aqu1.torchAndCrystal(72, 20);

  aqu1.mech({ id: 'cp_aqu1', type: 'checkpoint', x: 84, y: 218, w: 28, h: 38, reality: 2 });
  // Cross-Reality Sluice Valve in Verdant -> Drains toxic Hollow water & lifts Verdant buoyant timber raft!
  aqu1.mech({ id: 'sluice_aqu1', type: 'sluice', linkKey: 'aqu_sluice_open', x: 356, y: 164, w: 24, h: 28, reality: 0 });
  aqu1.mech({
    id: 'raft_aqu1', type: 'platform', x: 640, y: 316, baseX: 640, baseY: 316, w: 64, h: 12,
    reality: 0, oneWay: true, buoyant: true,
  });
  aqu1.mech({
    id: 'mural_aqu1', type: 'mural', x: 220, y: 228, w: 24, h: 28, reality: 2,
    title: 'AQUEDUCT INSCRIPTION — FLOWING WATERS',
    lines: [
      'WHAT FLOWS IN THE VERDANT DRAINS THE HOLLOW BASINS.',
      'STRIKE THE SLUICE WHEEL TO DIVERT THE RESERVOIR.'
    ],
  });

  aqu1.enemy('amber_wasp', 44, 13, 0);
  aqu1.enemy('rift_wisp', 48, 15, 1);
  aqu1.enemy('moss_strider', 72, 20, 0);

  aqu1.exit({ side: 'top',   x: 6 * 16, y: 0, w: 192, h: 32, toRoom: 'obs_3', toX: 31 * 16, toY: 500 });
  aqu1.exit({ side: 'right', x: 82 * 16, y: 15 * 16, w: 32, h: 112, toRoom: 'aqu_2', toX: 40, toY: 312 });
  rooms.aqu_1 = aqu1.build();

  // =========================================================================
  // R08: DRAINED CISTERN (80x28) — PHASE DASH SHRINE & Dimensional Barrier Gates!
  // =========================================================================
  const aqu2 = new RoomBuilder('aqu_2', 'DRAINED CISTERN', REGION.AQUEDUCT, 80, 28, { x: 9, y: 4, w: 3, h: 1 });
  aqu2.border(TILE.BRICK, TILE.BRICK);
  aqu2.carve(2, 0, 16, 2, 6);    // West back to aqu_1
  aqu2.carve(2, 78, 16, 2, 6);   // East -> Sentinel Vault (BOSS 1: aqu_3)

  aqu2.fill(2, 2, 22, 24, 6, TILE.BRICK);
  // Dimensional Barrier Gate #1 immediately after Phase Dash Shrine (teaches Phase Dash cleanly!)
  aqu2.fill(2, 28, 15, 1, 7, TILE.BARRIER);
  aqu2.fill(2, 26, 22, 14, 6, TILE.BRICK);
  // Aerial Shift + Phase Dash Gauntlet across cistern pits!
  aqu2.fill(0, 40, 24, 22, 4, TILE.WATER);
  aqu2.fill(1, 40, 25, 22, 1, TILE.SPIKE);
  aqu2.fill(0, 43, 19, 5, 1, TILE.ONE_WAY);
  aqu2.fill(1, 51, 18, 5, 1, TILE.ONE_WAY);
  aqu2.fill(2, 57, 13, 1, 8, TILE.BARRIER); // Mid-air Phase Dash gate!
  aqu2.fill(2, 62, 22, 16, 6, TILE.BRICK);
  // Hidden upper Echo alcove with Health Shard #3!
  aqu2.fill(2, 42, 12, 6, 1, TILE.ECHO_PLAT);
  aqu2.fill(2, 50, 9, 12, 2, TILE.BRICK);

  aqu2.colonnade(6, 6, 9, 8);
  aqu2.torchAndCrystal(12, 20);
  aqu2.torchAndCrystal(34, 20);
  aqu2.torchAndCrystal(68, 20);

  // PHASE DASH SHRINE!
  aqu2.mech({
    id: 'shrine_dash', type: 'ability_shrine', abilityId: ABILITY.DASH,
    x: 240, y: 314, w: 28, h: 38, reality: 2,
    title: 'PHASE DASH AWAKENED',
    subtitle: 'STEP THROUGH SPACE AND DIMENSIONAL BARRIERS.',
    keyHint: 'PRESS [L] OR [C] (OR RIGHT-CLICK) TO DASH THROUGH RIFT BARRIER GATES!',
  });
  aqu2.mech({ id: 'shard_3', type: 'shard', x: 864, y: 120, w: 16, h: 16, reality: 2 });

  aqu2.enemy('grove_sentinel', 33, 19, 2);
  aqu2.enemy('ash_stalker', 68, 20, 1);

  aqu2.exit({ side: 'left',  x: 0, y: 15 * 16, w: 32, h: 112, toRoom: 'aqu_1', toX: 80 * 16, toY: 312 });
  aqu2.exit({ side: 'right', x: 78 * 16, y: 15 * 16, w: 32, h: 112, toRoom: 'aqu_3', toX: 44, toY: 280 });
  rooms.aqu_2 = aqu2.build();

  // =========================================================================
  // R09: SENTINEL VAULT (56x24) — BOSS 1: THE TWIN SENTINEL!
  // Monumental Dual-State Amphitheater -> Opens Ascent to City of Echoes!
  // =========================================================================
  const aqu3 = new RoomBuilder('aqu_3', 'SENTINEL VAULT', REGION.AQUEDUCT, 56, 24, { x: 12, y: 4, w: 2, h: 1 });
  aqu3.border(TILE.BRICK, TILE.BRICK);
  aqu3.carve(2, 0, 14, 2, 6);    // West back to aqu_2
  aqu3.carve(2, 54, 14, 2, 6);   // East -> City of Echoes (cit_1) once Twin Sentinel is vanquished!

  // Arena Floor (solid across both realities for fair boss combat!)
  aqu3.fill(2, 2, 20, 52, 4, TILE.BRICK);
  // Strategic Dual-World Arena Platforms:
  // Verdant: Low central dais & twin flanking shields!
  aqu3.fill(0, 21, 16, 14, 1, TILE.ONE_WAY);
  // Hollow: High outer elevated ledges to jump over Rift Laser & punish exposed Hollow core!
  aqu3.fill(1, 10, 14, 10, 1, TILE.ONE_WAY);
  aqu3.fill(1, 36, 14, 10, 1, TILE.ONE_WAY);

  aqu3.colonnade(4, 4, 6, 8);
  aqu3.prop({ spriteV: 'prop_waterwheel_v', spriteH: 'prop_waterwheel_h', x: 408, y: 132, w: 72, h: 72, reality: 2, layer: 'back', rotSpeed: 0.25 });
  aqu3.torchAndCrystal(8, 18);
  aqu3.torchAndCrystal(28, 18);
  aqu3.torchAndCrystal(46, 18);

  aqu3.mech({ id: 'cp_aqu3', type: 'checkpoint', x: 64, y: 282, w: 28, h: 38, reality: 2 });
  aqu3.mech({ id: 'door_aqu3_exit', type: 'door', linkCondition: 'aqu_boss_defeated', x: 52 * 16, y: 14 * 16, w: 16, h: 96, reality: 2 });

  aqu3.exit({ side: 'left',  x: 0, y: 13 * 16, w: 32, h: 112, toRoom: 'aqu_2', toX: 76 * 16, toY: 312 });
  aqu3.exit({ side: 'right', x: 54 * 16, y: 13 * 16, w: 32, h: 112, toRoom: 'cit_1', toX: 44, toY: 296 });
  rooms.aqu_3 = aqu3.build();

  return rooms;
}
