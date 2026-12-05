// Region IV — THE CITY OF ECHOES (4 Interconnected Rooms)
// Monumental skyline panoramic vista, Clockwork Spire & Reality Anchor Shrine,
// Archive of Two Skies (Linked Runestone Block + Dual Resonator Alignment + Story Climax),
// and High Viaduct (Shortcut back to Observatory Hub + Fracture Core Seal!).

import { ABILITY, REGION, TILE } from '../constants.js';
import { RoomBuilder } from '../worldBuilder.js';

export function buildCityRooms() {
  const rooms = {};

  // =========================================================================
  // R10: PROMENADE OF ARCHES (92x26) — Signature Panoramic Skyline Vista!
  // =========================================================================
  const cit1 = new RoomBuilder('cit_1', 'PROMENADE OF ARCHES', REGION.CITY, 92, 26, { x: 12, y: 3, w: 3, h: 1 });
  cit1.border(TILE.STONE, TILE.STONE);
  cit1.carve(2, 0, 16, 2, 6);    // West back to aqu_3
  cit1.carve(2, 90, 16, 2, 6);   // East -> Archive of Two Skies (cit_3)
  cit1.carve(2, 36, 0, 12, 2);   // Top ascent -> Clockwork Spire (cit_2)
  cit1.carve(2, 10, 0, 24, 2);   // Open soaring City of Echoes sky!
  cit1.carve(2, 50, 0, 34, 2);

  // Monumental rooftop sky-walkways alternating cleanly between Verdant & Hollow!
  cit1.fill(2, 2, 21, 18, 5, TILE.STONE);
  cit1.fill(0, 20, 20, 14, 2, TILE.STONE);       // Intact Verdant promenade span
  cit1.fill(1, 24, 19, 6, 1, TILE.ONE_WAY);      // Shattered Hollow floating slab
  cit1.fill(2, 34, 20, 16, 6, TILE.STONE);       // Central Clockwork Plaza (ascent to cit_2!)
  cit1.fill(0, 38, 14, 8, 1, TILE.ONE_WAY);
  cit1.fill(1, 40, 8, 8, 1, TILE.ONE_WAY);
  cit1.fill(0, 42, 3, 1, 17, TILE.VINE);         // Climbable Verdant banner/vine into Clockwork Spire!
  cit1.fill(1, 52, 18, 10, 1, TILE.ONE_WAY);     // Hollow rooftop jump
  cit1.fill(0, 62, 17, 10, 1, TILE.ONE_WAY);     // Verdant golden balcony
  cit1.fill(2, 66, 12, 1, 6, TILE.BARRIER);      // Phase Dash barrier across rooftops
  cit1.fill(2, 74, 21, 16, 5, TILE.STONE);

  // Soaring Gothic-Astronomical City Lancet Windows! (REF-05!)
  cit1.prop({ spriteV: 'prop_window_v', spriteH: 'prop_window_h', x: 112, y: 180, w: 36, h: 72, reality: 2, layer: 'back',
    lightV: { radius: 95, r: 1.0, g: 0.80, b: 0.36, intensity: 0.85 },
    lightH: { radius: 85, r: 0.65, g: 0.32, b: 1.0, intensity: 0.80 },
  });
  cit1.prop({ spriteV: 'prop_window_v', spriteH: 'prop_window_h', x: 560, y: 170, w: 36, h: 72, reality: 2, layer: 'back',
    lightV: { radius: 95, r: 1.0, g: 0.80, b: 0.36, intensity: 0.85 },
    lightH: { radius: 85, r: 0.65, g: 0.32, b: 1.0, intensity: 0.80 },
  });
  cit1.prop({ spriteV: 'prop_window_v', spriteH: 'prop_window_h', x: 1220, y: 180, w: 36, h: 72, reality: 2, layer: 'back' });
  cit1.colonnade(6, 9, 10, 8);
  cit1.torchAndCrystal(12, 19);
  cit1.torchAndCrystal(44, 18);
  cit1.torchAndCrystal(80, 19);

  cit1.mech({ id: 'cp_cit1', type: 'checkpoint', x: 100, y: 298, w: 28, h: 38, reality: 2 });
  cit1.vista(14, 10, 24, 12, 36, -34); // Panoramic skyline reveal!

  cit1.enemy('phase_weaver', 42, 17, 2); // Elite Dual-Reality Phase Weaver!
  cit1.enemy('rift_wisp', 58, 12, 1);
  cit1.enemy('grove_sentinel', 78, 18, 2);

  cit1.exit({ side: 'left',  x: 0, y: 15 * 16, w: 32, h: 112, toRoom: 'aqu_3', toX: 52 * 16, toY: 280 });
  cit1.exit({ side: 'top',   x: 36 * 16, y: 0, w: 192, h: 32, toRoom: 'cit_2', toX: 30 * 16, toY: 600 });
  cit1.exit({ side: 'right', x: 90 * 16, y: 15 * 16, w: 32, h: 112, toRoom: 'cit_3', toX: 44, toY: 312 });
  rooms.cit_1 = cit1.build();

  // =========================================================================
  // R11: CLOCKWORK SPIRE (64x44) — Vertical Lift Tower & REALITY ANCHOR SHRINE!
  // =========================================================================
  const cit2 = new RoomBuilder('cit_2', 'CLOCKWORK SPIRE', REGION.CITY, 64, 44, { x: 12, y: 1, w: 2, h: 2 });
  cit2.border(TILE.STONE, TILE.STONE);
  cit2.carve(2, 26, 42, 12, 2);  // Bottom back to Promenade (cit_1)
  cit2.carve(2, 0, 8, 2, 6);     // Upper-West -> High Viaduct (cit_4) — requires Reality Anchor!

  cit2.fill(2, 2, 39, 24, 5, TILE.STONE);
  cit2.fill(2, 38, 39, 24, 5, TILE.STONE);
  // Vertical clockwork tower platforms (Verdant powered moving lifts, Hollow shaft wall-jumps!)
  cit2.fill(2, 10, 32, 14, 1, TILE.WOOD);
  cit2.fill(2, 40, 26, 14, 1, TILE.WOOD);
  cit2.fill(1, 24, 16, 2, 16, TILE.STONE);      // Hollow wall-jump shaft wall
  cit2.fill(2, 38, 14, 22, 2, TILE.STONE);      // Summit Altar Terrace (Reality Anchor Shrine!)
  cit2.fill(2, 2, 14, 16, 2, TILE.STONE);       // Western High Viaduct exit balcony!
  // Giant gap between Summit (x=38) and Western Balcony (x=18):
  // In Verdant, a giant solid wall at x=22 blocks the upper bridge; in Hollow, the wall is collapsed
  // BUT the moving brass platform only exists in Verdant!
  // SOLUTION: Stand near the Anchorable Verdant platform, cast REALITY ANCHOR [R], then SHIFT to Hollow
  // so the platform stays solid while the blocking wall vanishes!
  cit2.fill(0, 22, 6, 2, 10, TILE.STONE); // Blocks Verdant crossing -> must Anchor & Shift to Hollow!

  cit2.prop({ spriteV: 'prop_window_v', spriteH: 'prop_window_h', x: 160, y: 360, w: 36, h: 72, reality: 2, layer: 'back' });
  cit2.prop({ spriteV: 'prop_window_v', spriteH: 'prop_window_h', x: 700, y: 110, w: 36, h: 72, reality: 2, layer: 'back' });
  cit2.torchAndCrystal(14, 37);
  cit2.torchAndCrystal(44, 12);
  cit2.torchAndCrystal(8, 12);

  // Moving Clockwork Lifts!
  cit2.mech({
    id: 'lift_cit2_a', type: 'platform', x: 432, y: 500, baseX: 432, baseY: 500, w: 64, h: 12,
    reality: 0, oneWay: true, moveAmpY: 95, moveSpeed: 1.1,
  });
  cit2.mech({
    id: 'lift_cit2_b', type: 'platform', x: 480, y: 310, baseX: 480, baseY: 310, w: 64, h: 12,
    reality: 2, oneWay: true, moveAmpY: 85, moveSpeed: 1.0, phase: 1.5,
  });
  // Anchorable Bridge Platform right next to Reality Anchor Shrine!
  cit2.mech({
    id: 'anchor_plat_cit2', type: 'platform', x: 356, y: 224, baseX: 356, baseY: 224, w: 80, h: 14,
    reality: 0, oneWay: true, anchorable: true, moveAmpX: 90, moveSpeed: 0.9,
  });

  // REALITY ANCHOR SHRINE!
  cit2.mech({
    id: 'shrine_anchor', type: 'ability_shrine', abilityId: ABILITY.ANCHOR,
    x: 780, y: 186, w: 28, h: 38, reality: 2,
    title: 'REALITY ANCHOR AWAKENED',
    subtitle: 'BIND OBJECTS ACROSS BOTH REALITIES FOR 7 SECONDS.',
    keyHint: 'PRESS [R] NEAR THE BRASS PLATFORM, THEN SHIFT [Q/SHIFT] TO CROSS THE HOLLOW GAP!',
  });

  cit2.enemy('amber_wasp', 20, 26, 0);
  cit2.enemy('phase_weaver', 46, 23, 2);

  cit2.exit({ side: 'bottom', x: 26 * 16, y: 42 * 16, w: 192, h: 32, toRoom: 'cit_1', toX: 41 * 16, toY: 64 });
  cit2.exit({ side: 'left',   x: 0, y: 7 * 16, w: 32, h: 112, toRoom: 'cit_4', toX: 72 * 16, toY: 312 });
  rooms.cit_2 = cit2.build();

  // =========================================================================
  // R12: ARCHIVE OF TWO SKIES (84x28) — Linked Runestone Block + Dual Resonator Puzzle + Fragment III!
  // =========================================================================
  const cit3 = new RoomBuilder('cit_3', 'ARCHIVE OF TWO SKIES', REGION.CITY, 84, 28, { x: 15, y: 3, w: 3, h: 1 });
  cit3.border(TILE.STONE, TILE.STONE);
  cit3.carve(2, 0, 16, 2, 6); // West back to Promenade (cit_1)

  cit3.fill(2, 2, 22, 80, 6, TILE.STONE);
  // Elevated balconies for Twin Resonator Statues (Verdant left-high, Hollow right-high!)
  cit3.fill(2, 16, 15, 16, 1, TILE.ONE_WAY);
  cit3.fill(2, 42, 15, 16, 1, TILE.ONE_WAY);
  // Sealed Archive Vault on far East housing Resonance Fragment III + Health Shard #4!
  cit3.fill(2, 66, 12, 16, 2, TILE.STONE);

  cit3.colonnade(6, 6, 9, 8);
  cit3.prop({ spriteV: 'prop_window_v', spriteH: 'prop_window_h', x: 280, y: 120, w: 36, h: 72, reality: 2, layer: 'back' });
  cit3.prop({ spriteV: 'prop_window_v', spriteH: 'prop_window_h', x: 740, y: 120, w: 36, h: 72, reality: 2, layer: 'back' });
  cit3.torchAndCrystal(12, 20);
  cit3.torchAndCrystal(44, 20);
  cit3.torchAndCrystal(74, 20);

  // Story Climax Murals!
  cit3.mech({
    id: 'mural_cit3_a', type: 'mural', x: 140, y: 324, w: 24, h: 28, reality: 2,
    title: 'ARCHIVE II — THE ARCHITECT\'S GAMBIT',
    lines: [
      'AETHERIS WAS DYING OF A LONG DROUGHT. THE CHIEF ARCHITECT',
      'BUILT THE LOOM TO DRAW LIFE FROM A PARALLEL TIMELINE.',
      'THE VERDANT KEPT THE BLOOM; THE HOLLOW INHERITED THE RUIN.'
    ],
  });
  // Linked Runestone Push-Block (push in either reality -> moves identically in BOTH to reach high balconies!)
  cit3.mech({
    id: 'block_cit3', type: 'block', linkKey: 'cit_block_x',
    x: 340, y: 328, w: 24, h: 24, minX: 200, maxX: 960, reality: 2,
  });
  // Dual Resonator Alignment Statues: Strike Verdant Prism & Hollow Prism until BOTH beam straight UP!
  cit3.mech({ id: 'res_v', type: 'resonator', linkKey: 'cit_resonator_v', x: 356, y: 212, w: 24, h: 28, reality: 0 });
  cit3.mech({ id: 'res_h', type: 'resonator', linkKey: 'cit_resonator_h', x: 780, y: 212, w: 24, h: 28, reality: 1 });
  cit3.mech({ id: 'door_cit3', type: 'door', linkCondition: 'cit_resonators_aligned', x: 66 * 16, y: 14 * 16, w: 16, h: 128, reality: 2 });

  cit3.mech({
    id: 'frag_city', type: 'fragment', fragmentKey: 'city', fragmentName: 'THE ASTRAL CROWN',
    x: 72 * 16, y: 20 * 16, w: 16, h: 16, reality: 2,
  });
  cit3.mech({ id: 'shard_4', type: 'shard', x: 77 * 16, y: 20 * 16, w: 16, h: 16, reality: 2 });

  cit3.enemy('phase_weaver', 52, 19, 2);
  cit3.enemy('echo_phantom', 24, 11, 1);

  cit3.exit({ side: 'left', x: 0, y: 15 * 16, w: 32, h: 112, toRoom: 'cit_1', toX: 88 * 16, toY: 296 });
  rooms.cit_3 = cit3.build();

  // =========================================================================
  // R13: HIGH VIADUCT (76x26) — Observatory Shortcut Elevator + FRACTURE CORE SEAL!
  // =========================================================================
  const cit4 = new RoomBuilder('cit_4', 'HIGH VIADUCT', REGION.CITY, 76, 26, { x: 8, y: 3, w: 4, h: 1 });
  cit4.border(TILE.STONE, TILE.STONE);
  cit4.carve(2, 0, 16, 2, 6);     // West -> Shortcut straight back to Observatory Hub (obs_3)!
  cit4.carve(2, 74, 16, 2, 6);    // East back to Clockwork Spire (cit_2)
  cit4.carve(2, 34, 24, 12, 2);   // Bottom Seal -> THE FRACTURE CORE (cor_1)!

  cit4.fill(2, 2, 22, 32, 4, TILE.STONE);
  cit4.fill(2, 46, 22, 28, 4, TILE.STONE);
  // Central Fracture Core Seal Gate (horizontal door spanning the chasm descent!)
  cit4.colonnade(6, 6, 8, 8);
  cit4.prop({ spriteV: 'prop_astrolabe_v', spriteH: 'prop_astrolabe_h', x: 590, y: 80, w: 84, h: 84, reality: 2, layer: 'back', rotSpeed: 0.28 });
  cit4.torchAndCrystal(16, 20);
  cit4.torchAndCrystal(56, 20);

  cit4.mech({ id: 'cp_cit4', type: 'checkpoint', x: 160, y: 314, w: 28, h: 38, reality: 2 });
  // Shortcut lever opening the Observatory Hub gate (rewarding full world loop!)
  cit4.mech({
    id: 'lever_obs_short', type: 'shortcut_lever', linkKey: 'cit_elevator_open',
    x: 92, y: 324, w: 24, h: 28, reality: 2,
    bannerText: 'OBSERVATORY HUB SHORTCUT ELEVATOR UNLOCKED!',
  });
  // Fracture Core horizontal seal gate (opens when >= 2 Resonance Fragments collected!)
  cit4.mech({
    id: 'door_core_seal', type: 'door', linkCondition: 'core_seal_open',
    x: 34 * 16, y: 22 * 16, w: 192, h: 16, reality: 2,
  });
  cit4.mech({
    id: 'mural_core_seal', type: 'mural', x: 472, y: 324, w: 24, h: 28, reality: 2,
    title: 'SEAL OF THE FRACTURE CORE',
    lines: [
      'GATHER AT LEAST TWO RESONANCE FRAGMENTS FROM AETHERIS',
      'TO UNSEAL THE DESCENT INTO THE FRACTURED LOOM BELOW.'
    ],
  });

  cit4.exit({ side: 'left',   x: 0, y: 15 * 16, w: 32, h: 112, toRoom: 'obs_3', toX: 60 * 16, toY: 320 });
  cit4.exit({ side: 'right',  x: 74 * 16, y: 15 * 16, w: 32, h: 112, toRoom: 'cit_2', toX: 44, toY: 168 });
  cit4.exit({ side: 'bottom', x: 34 * 16, y: 24 * 16, w: 192, h: 32, toRoom: 'cor_1', toX: 80, toY: 280 });
  rooms.cit_4 = cit4.build();

  return rooms;
}
