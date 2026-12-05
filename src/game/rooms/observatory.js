// Region I — THE FORGOTTEN OBSERVATORY (3 Interconnected Rooms)
// Opening reveal within 30s, first Fracture Shift Pedestal, iconic Astrolabe Bridge,
// first Cross-Reality Astral Conduit puzzle, and Central Hub Junction.

import { ABILITY, REGION, TILE } from '../constants.js';
import { RoomBuilder } from '../worldBuilder.js';

export function buildObservatoryRooms() {
  const rooms = {};

  // =========================================================================
  // R01: AWAKENING CHAMBER (72x24) — Iconic REF-01 Observatory Vista!
  // =========================================================================
  const obs1 = new RoomBuilder('obs_1', 'AWAKENING CHAMBER', REGION.OBSERVATORY, 72, 24, { x: 0, y: 2, w: 3, h: 1 });
  obs1.border(TILE.STONE, TILE.STONE);
  // Open right doorway into Astrolabe Bridge (both realities open in Verdant, rubble-blocked in Hollow!)
  obs1.carve(0, 70, 14, 2, 6);
  obs1.carve(1, 70, 14, 2, 6);
  // Hollow rubble blocks exit at x=66..68 so right after first involuntary shift into Hollow,
  // player immediately discovers shifting BACK to Verdant clears the collapsed wall!
  obs1.fill(1, 65, 14, 2, 6, TILE.STONE);

  // Monumental Observatory Floor & Terraces (exact architectural DNA across both realities!)
  obs1.fill(0, 2, 20, 68, 4, TILE.MOSS_STONE);
  obs1.fill(1, 2, 20, 68, 4, TILE.MOSS_STONE);
  // Central arched bridge abyss under the Astrolabe!
  // Intact sandstone bridge in Verdant, SHATTERED chasm with 2 floating chunks in Hollow! (REF-01!)
  obs1.carve(2, 24, 21, 14, 3);
  obs1.fill(0, 24, 20, 14, 1, TILE.STONE);      // Intact Verdant bridge
  obs1.carve(1, 25, 20, 12, 4);                 // Shattered Hollow gap!
  obs1.fill(1, 29, 19, 3, 1, TILE.ONE_WAY);     // Floating Hollow stone chunk!
  // Left raised ruin balcony & right stepped terrace
  obs1.fill(2, 4, 16, 8, 1, TILE.ONE_WAY);
  obs1.fill(2, 16, 18, 5, 2, TILE.STONE);
  obs1.fill(2, 48, 18, 6, 2, TILE.MOSS_STONE);
  // Dome roof skylight opening so Verdant golden sunbeams pour down onto the Astrolabe!
  obs1.carve(2, 24, 0, 16, 2);

  // Monumental Architectural Props matching REF-01V & REF-01H!
  obs1.colonnade(6, 5, 8, 8);
  obs1.prop({
    spriteV: 'prop_astrolabe_v', spriteH: 'prop_astrolabe_h',
    x: 420, y: 74, w: 92, h: 92, reality: 2, layer: 'back', rotSpeed: 0.14, bobAmp: 3,
    lightV: { radius: 135, r: 1.0, g: 0.85, b: 0.45, intensity: 1.05 },
    lightH: { radius: 145, r: 0.62, g: 0.36, b: 1.0, intensity: 1.25 },
  });
  obs1.prop({ spriteV: 'prop_tree_v', spriteH: 'prop_tree_h', x: 76, y: 152, w: 72, h: 104, reality: 2, layer: 'back' });
  obs1.prop({ spriteV: 'prop_tree_v', spriteH: 'prop_tree_h', x: 780, y: 212, w: 72, h: 104, reality: 2, layer: 'back' });
  obs1.prop({ spriteV: null, spriteH: 'rubble_0', x: 432, y: 280, w: 24, h: 18, reality: 1, layer: 'mid', bobAmp: 4 });
  obs1.prop({ spriteV: null, spriteH: 'rubble_1', x: 520, y: 132, w: 24, h: 18, reality: 1, layer: 'mid', bobAmp: 3 });
  obs1.torchAndCrystal(14, 18);
  obs1.torchAndCrystal(42, 18);
  obs1.torchAndCrystal(60, 18);

  // First Checkpoint, Lore Inscription, and THE FRACTURE SHIFT PEDESTAL (~20 seconds in!)
  obs1.mech({ id: 'cp_obs1', type: 'checkpoint', x: 112, y: 282, w: 28, h: 38, reality: 2 });
  obs1.mech({
    id: 'mural_obs1', type: 'mural', x: 256, y: 260, w: 24, h: 28, reality: 2,
    title: 'OBSERVATORY LOG I — THE SEPARATION',
    lines: [
      'AETHERIS BUILT THE LOOM TO WEAVE TWO SKIES INTO ONE.',
      'INSTEAD, REALITY TORE IN TWO: THE VERDANT AND THE HOLLOW.',
      'YOUR GAUNTLET BINDS BOTH. TOUCH THE ALTAR AHEAD TO SHIFT.'
    ],
  });
  obs1.mech({
    id: 'shrine_shift', type: 'ability_shrine', abilityId: ABILITY.SHIFT,
    x: 640, y: 282, w: 28, h: 38, reality: 2,
    title: 'FRACTURE SHIFT AWAKENED',
    subtitle: 'ONE WORLD FLOURISHED. ONE WORLD FELL. STEP BETWEEN THEM.',
    keyHint: 'PRESS [SHIFT] OR [Q] TO SHIFT REALITIES — PASS THE COLLAPSED WALL IN VERDANT!',
  });

  obs1.vista(20, 12, 18, 10, 28, -24);
  obs1.exit({ side: 'right', x: 70 * 16, y: 13 * 16, w: 32, h: 112, toRoom: 'obs_2', toX: 40, toY: 280 });
  rooms.obs_1 = obs1.build();

  // =========================================================================
  // R02: ASTROLABE BRIDGE (80x24) — Alternating Bridge & First Cross-Reality Conduit!
  // =========================================================================
  const obs2 = new RoomBuilder('obs_2', 'ASTROLABE BRIDGE', REGION.OBSERVATORY, 80, 24, { x: 3, y: 2, w: 3, h: 1 });
  obs2.border(TILE.STONE, TILE.STONE);
  obs2.carve(2, 0, 14, 2, 6);    // West back to obs_1
  obs2.carve(2, 78, 14, 2, 6);   // East to obs_3 (Hub)
  obs2.carve(2, 20, 0, 40, 2);   // Open sky over monumental bridge!

  // Left abutment (both realities)
  obs2.fill(2, 2, 20, 14, 4, TILE.MOSS_STONE);
  // Span 1 (x=16..27): Intact in VERDANT, collapsed abyss in HOLLOW!
  obs2.fill(0, 16, 20, 12, 2, TILE.STONE);
  obs2.carve(1, 16, 20, 12, 4);
  // Central Pier (x=28..35): Exists in BOTH, with tall Verdant fallen trunk blocking path -> shift to Hollow!
  obs2.fill(2, 28, 20, 8, 4, TILE.MOSS_STONE);
  obs2.fill(0, 31, 14, 2, 6, TILE.WOOD); // Giant fallen log blocks Verdant path!
  // Span 2 (x=36..49): Collapsed in VERDANT, bridged by floating Hollow debris + powered platform!
  obs2.carve(0, 36, 20, 14, 4);
  obs2.fill(1, 37, 19, 4, 1, TILE.ONE_WAY);
  obs2.fill(1, 44, 18, 4, 1, TILE.ONE_WAY);
  // Upper Verdant alcove housing the First Cross-Reality Solar Conduit!
  obs2.fill(0, 28, 11, 10, 1, TILE.ONE_WAY);
  obs2.fill(0, 21, 15, 5, 1, TILE.ONE_WAY);
  // Right Bridge & Locked Gate (Door opens when Verdant Solar Conduit is struck!)
  obs2.fill(2, 50, 20, 28, 4, TILE.MOSS_STONE);
  obs2.fill(2, 56, 15, 6, 1, TILE.ONE_WAY);

  obs2.colonnade(6, 5, 9, 8);
  obs2.prop({ spriteV: 'prop_astrolabe_v', spriteH: 'prop_astrolabe_h', x: 520, y: 64, w: 84, h: 84, reality: 2, layer: 'back', rotSpeed: -0.18 });
  obs2.prop({ spriteV: null, spriteH: 'rubble_0', x: 604, y: 260, w: 24, h: 18, reality: 1, layer: 'mid', bobAmp: 4 });
  obs2.torchAndCrystal(12, 18);
  obs2.torchAndCrystal(33, 18);
  obs2.torchAndCrystal(62, 18);

  // First Cross-Reality Puzzle: Strike Verdant Solar Conduit -> Powers Hollow Bridge & Opens Eastern Gate!
  obs2.mech({
    id: 'conduit_obs2', type: 'conduit', linkKey: 'obs_bridge_power',
    x: 496, y: 148, w: 24, h: 28, reality: 0,
    bannerText: 'SOLAR CONDUIT LIT — OBSERVATORY EASTERN GATE UNSEALED!',
  });
  obs2.mech({
    id: 'door_obs2', type: 'door', linkCondition: 'obs_bridge_power',
    x: 72 * 16, y: 14 * 16, w: 16, h: 96, reality: 2,
  });

  obs2.enemy('moss_strider', 20, 18, 0);
  obs2.enemy('ash_stalker', 55, 18, 1);
  obs2.enemy('grove_sentinel', 63, 17, 2); // Paired Verdant Shield / Hollow Open-Core tutorial!

  obs2.exit({ side: 'left',  x: 0, y: 13 * 16, w: 32, h: 112, toRoom: 'obs_1', toX: 68 * 16, toY: 280 });
  obs2.exit({ side: 'right', x: 78 * 16, y: 13 * 16, w: 32, h: 112, toRoom: 'obs_3', toX: 40, toY: 168 });
  rooms.obs_2 = obs2.build();

  // =========================================================================
  // R03: OBSERVATORY DESCENT (64x36) — Central Interconnected HUB Junction!
  // Connects: West (obs_2), East-Top (can_1 Living Canopy), Bottom (aqu_1 Sunken Aqueduct),
  // East-Mid Shortcut Elevator (from cit_4 City of Echoes!), West-Lower Phase Dash Secret!
  // =========================================================================
  const obs3 = new RoomBuilder('obs_3', 'OBSERVATORY DESCENT', REGION.OBSERVATORY, 64, 36, { x: 6, y: 2, w: 2, h: 2 });
  obs3.border(TILE.STONE, TILE.STONE);
  obs3.carve(2, 0, 8, 2, 5);      // West from obs_2
  obs3.carve(2, 62, 8, 2, 5);     // East-Upper -> Living Canopy (can_1)
  obs3.carve(2, 62, 18, 2, 5);    // East-Mid -> Shortcut from City of Echoes (cit_4)
  obs3.carve(2, 26, 34, 12, 2);   // Bottom shaft -> Sunken Aqueduct (aqu_1)

  // Multi-tiered hub platforms
  obs3.fill(2, 2, 13, 22, 2, TILE.MOSS_STONE);
  obs3.fill(2, 42, 13, 20, 2, TILE.MOSS_STONE);
  obs3.fill(0, 24, 13, 18, 1, TILE.ONE_WAY);    // Verdant central bridge
  obs3.fill(1, 28, 16, 10, 1, TILE.ONE_WAY);    // Hollow staggered drop ledge
  obs3.fill(2, 14, 21, 14, 1, TILE.ONE_WAY);
  obs3.fill(2, 38, 23, 24, 2, TILE.STONE);      // City Shortcut balcony
  obs3.fill(2, 2, 28, 24, 2, TILE.STONE);       // Lower-left Phase Dash Secret Chamber!
  obs3.fill(2, 18, 24, 1, 4, TILE.BARRIER);     // Phase Dash dimensional barrier protecting Shard #1!
  obs3.fill(2, 38, 30, 16, 1, TILE.ONE_WAY);
  obs3.fill(0, 14, 14, 1, 14, TILE.VINE);       // Easy climbable Verdant vine back up the hub!

  obs3.colonnade(8, 3, 6, 8);
  obs3.prop({ spriteV: 'prop_astrolabe_v', spriteH: 'prop_astrolabe_h', x: 460, y: 90, w: 84, h: 84, reality: 2, layer: 'back', rotSpeed: 0.12 });
  obs3.torchAndCrystal(10, 11);
  obs3.torchAndCrystal(52, 11);
  obs3.torchAndCrystal(44, 21);

  obs3.mech({ id: 'cp_obs3', type: 'checkpoint', x: 140, y: 170, w: 28, h: 38, reality: 2 });
  obs3.mech({
    id: 'mural_hub', type: 'mural', x: 740, y: 180, w: 24, h: 28, reality: 2,
    title: 'THE THREE RESONANCE FRAGMENTS',
    lines: [
      'EAST LIES THE LIVING CANOPY. BELOW FLOWS THE SUNKEN AQUEDUCT.',
      'BEYOND THE AQUEDUCT SOARS THE CITY OF ECHOES.',
      'RECOVER THE FRAGMENTS TO UNSEAL THE FRACTURE CORE.'
    ],
  });
  obs3.mech({ id: 'shard_1', type: 'shard', x: 96, y: 422, w: 16, h: 16, reality: 2 });
  obs3.mech({
    id: 'door_city_short', type: 'door', linkCondition: 'cit_elevator_open',
    x: 59 * 16, y: 18 * 16, w: 16, h: 80, reality: 2,
  });

  obs3.enemy('amber_wasp', 30, 9, 0);
  obs3.enemy('rift_wisp', 32, 24, 1);

  obs3.exit({ side: 'left',   x: 0, y: 7 * 16, w: 32, h: 96, toRoom: 'obs_2', toX: 76 * 16, toY: 280 });
  obs3.exit({ side: 'right',  x: 62 * 16, y: 7 * 16, w: 32, h: 96, toRoom: 'can_1', toX: 40, toY: 512 });
  obs3.exit({ side: 'right',  x: 62 * 16, y: 17 * 16, w: 32, h: 96, toRoom: 'cit_4', toX: 44, toY: 312 });
  obs3.exit({ side: 'bottom', x: 26 * 16, y: 34 * 16, w: 192, h: 32, toRoom: 'aqu_1', toX: 160, toY: 52 });
  rooms.obs_3 = obs3.build();

  return rooms;
}
