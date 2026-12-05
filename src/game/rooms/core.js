// Region V — THE FRACTURE CORE (3 Interconnected Rooms)
// Unstable reality seams, Master Multi-Ability Gauntlet, CONVERGENCE SHRINE,
// FINAL BOSS: THE FRACTURED ARCHITECT (3 Phases) & Loom Reconstruction Ending!

import { ABILITY, REGION, TILE } from '../constants.js';
import { RoomBuilder } from '../worldBuilder.js';

export function buildCoreRooms() {
  const rooms = {};

  // =========================================================================
  // R14: THE SEAM (88x28) — Master Traversal Gauntlet (Shift + Dash + Anchor!)
  // =========================================================================
  const cor1 = new RoomBuilder('cor_1', 'THE SEAM', REGION.CORE, 88, 28, { x: 8, y: 5, w: 3, h: 1 });
  cor1.border(TILE.CRYSTAL_WALL, TILE.CRYSTAL_WALL);
  cor1.carve(2, 4, 0, 10, 2);    // Top return back to High Viaduct (cit_4)
  cor1.carve(2, 86, 15, 2, 6);   // East -> Convergence Sanctum (cor_2)
  cor1.room.coreInstability = 0.85;

  cor1.fill(2, 2, 22, 16, 6, TILE.STONE);
  cor1.fill(0, 6, 3, 1, 19, TILE.VINE); // Climb back up to High Viaduct if desired!
  // Interwoven Verdant/Hollow unstable floating bridge sequence!
  cor1.fill(0, 21, 20, 7, 1, TILE.STONE);
  cor1.fill(1, 31, 18, 7, 1, TILE.CRYSTAL_WALL);
  cor1.fill(2, 39, 13, 1, 7, TILE.BARRIER);       // Phase Dash through barrier!
  cor1.fill(0, 44, 18, 7, 1, TILE.ONE_WAY);
  cor1.fill(1, 56, 16, 8, 1, TILE.ONE_WAY);
  cor1.fill(2, 70, 21, 16, 7, TILE.STONE);

  cor1.prop({ spriteV: 'prop_loom_rings', spriteH: 'prop_loom_rings', x: 640, y: 66, w: 112, h: 112, reality: 2, layer: 'back', rotSpeed: 0.22 });
  cor1.prop({ spriteV: 'prop_astrolabe_v', spriteH: 'prop_astrolabe_h', x: 260, y: 90, w: 84, h: 84, reality: 2, layer: 'back', rotSpeed: -0.3 });
  cor1.torchAndCrystal(10, 20);
  cor1.torchAndCrystal(76, 19);

  cor1.mech({ id: 'cp_cor1', type: 'checkpoint', x: 140, y: 314, w: 28, h: 38, reality: 2 });
  // Anchorable platform bridging the huge central Core rift!
  cor1.mech({
    id: 'anchor_cor1', type: 'platform', x: 840, y: 280, baseX: 840, baseY: 280, w: 72, h: 12,
    reality: 0, oneWay: true, anchorable: true, moveAmpX: 60, moveSpeed: 1.0,
  });

  cor1.enemy('phase_weaver', 46, 15, 2);
  cor1.enemy('rift_wisp', 58, 11, 1);

  cor1.exit({ side: 'top',   x: 4 * 16, y: 0, w: 160, h: 32, toRoom: 'cit_4', toX: 40 * 16, toY: 312 });
  cor1.exit({ side: 'right', x: 86 * 16, y: 14 * 16, w: 32, h: 112, toRoom: 'cor_2', toX: 44, toY: 296 });
  rooms.cor_1 = cor1.build();

  // =========================================================================
  // R15: CONVERGENCE SANCTUM (72x26) — CONVERGENCE SHRINE & Coexistence Puzzle!
  // =========================================================================
  const cor2 = new RoomBuilder('cor_2', 'CONVERGENCE SANCTUM', REGION.CORE, 72, 26, { x: 11, y: 5, w: 3, h: 1 });
  cor2.border(TILE.CRYSTAL_WALL, TILE.CRYSTAL_WALL);
  cor2.carve(2, 0, 15, 2, 6);    // West back to The Seam (cor_1)
  cor2.carve(2, 70, 15, 2, 6);   // East -> THE FRACTURED LOOM (FINAL BOSS: cor_3!)
  cor2.room.coreInstability = 1.0;

  cor2.fill(2, 2, 21, 22, 5, TILE.STONE);
  // Convergence Puzzle: Verdant standing arch at x=28..36, Hollow floating conduit perch at x=40..48!
  // Activating CONVERGENCE [F] merges both worlds so you walk cleanly across the unified bridge & unlock final gate!
  cor2.fill(0, 26, 19, 8, 1, TILE.STONE);
  cor2.fill(1, 34, 17, 8, 1, TILE.CRYSTAL_WALL);
  cor2.fill(0, 42, 19, 8, 1, TILE.STONE);
  cor2.fill(2, 52, 21, 18, 5, TILE.STONE);

  cor2.colonnade(6, 5, 7, 9);
  cor2.prop({ spriteV: 'prop_loom_rings', spriteH: 'prop_loom_rings', x: 520, y: 62, w: 112, h: 112, reality: 2, layer: 'back', rotSpeed: -0.25 });
  cor2.torchAndCrystal(16, 19);
  cor2.torchAndCrystal(62, 19);

  // CONVERGENCE SHRINE!
  cor2.mech({
    id: 'shrine_conv', type: 'ability_shrine', abilityId: ABILITY.CONVERGENCE,
    x: 240, y: 298, w: 28, h: 38, reality: 2,
    title: 'CONVERGENCE AWAKENED',
    subtitle: 'UNITE THE VERDANT AND THE HOLLOW IN ONE LIVING FIELD.',
    keyHint: 'PRESS [F] TO MERGE BOTH REALITIES — ESSENTIAL AGAINST THE FRACTURED ARCHITECT!',
  });
  cor2.mech({
    id: 'conduit_cor2', type: 'conduit', linkKey: 'cor_bridge_power',
    x: 590, y: 244, w: 24, h: 28, reality: 1,
    bannerText: 'THE LOOM GATE UNSEALS — FACE THE FRACTURED ARCHITECT!',
  });
  cor2.mech({ id: 'door_cor2', type: 'door', linkCondition: 'cor_bridge_power', x: 66 * 16, y: 15 * 16, w: 16, h: 96, reality: 2 });
  cor2.mech({ id: 'cp_cor2', type: 'checkpoint', x: 880, y: 298, w: 28, h: 38, reality: 2 });
  cor2.mech({
    id: 'mural_cor2', type: 'mural', x: 960, y: 308, w: 24, h: 28, reality: 2,
    title: 'FINAL MEMORY — THE ARCHITECT\'S PLEA',
    lines: [
      '"I CANNOT HOLD THE BOUNDARY ALONE ANY LONGER, DRIFTER.',
      'STEP INTO THE LOOM. BREAK MY SEAL WITH CONVERGENCE,',
      'AND WEAVE AETHERIS WHOLE ONCE MORE."'
    ],
  });

  cor2.exit({ side: 'left',  x: 0, y: 14 * 16, w: 32, h: 112, toRoom: 'cor_1', toX: 84 * 16, toY: 296 });
  cor2.exit({ side: 'right', x: 70 * 16, y: 14 * 16, w: 32, h: 112, toRoom: 'cor_3', toX: 52, toY: 312 });
  rooms.cor_2 = cor2.build();

  // =========================================================================
  // R16: THE FRACTURED LOOM (60x26) — FINAL BOSS: THE FRACTURED ARCHITECT
  // + PLAYABLE FINAL LOOM RECONSTRUCTION ENDING SEQUENCE!
  // =========================================================================
  const cor3 = new RoomBuilder('cor_3', 'THE FRACTURED LOOM', REGION.CORE, 60, 26, { x: 14, y: 5, w: 2, h: 1 });
  cor3.border(TILE.CRYSTAL_WALL, TILE.CRYSTAL_WALL);
  cor3.carve(2, 0, 16, 2, 6); // West return to Sanctum checkpoint
  cor3.room.coreInstability = 1.0;

  // Grand Boss Arena Floor
  cor3.fill(2, 2, 22, 56, 4, TILE.STONE);
  // Dual-Reality Strategic Combat Platforms (merge seamlessly under Convergence!)
  cor3.fill(0, 10, 17, 10, 1, TILE.ONE_WAY);
  cor3.fill(0, 40, 17, 10, 1, TILE.ONE_WAY);
  cor3.fill(1, 22, 15, 16, 1, TILE.ONE_WAY);
  cor3.fill(2, 26, 10, 8, 1, TILE.ONE_WAY); // High Loom Crown Pedestal dais!

  // Colossal spinning Loom Centerpiece!
  cor3.prop({
    spriteV: 'prop_loom_rings', spriteH: 'prop_loom_rings',
    x: 416, y: 74, w: 128, h: 128, reality: 2, layer: 'back', rotSpeed: 0.32,
    lightV: { radius: 185, r: 1.0, g: 0.86, b: 0.50, intensity: 1.25 },
    lightH: { radius: 185, r: 0.78, g: 0.42, b: 1.0, intensity: 1.30 },
  });
  cor3.colonnade(4, 4, 7, 8);
  cor3.torchAndCrystal(8, 20);
  cor3.torchAndCrystal(30, 20);
  cor3.torchAndCrystal(50, 20);

  // Anchorable Golden Sky-Dais helpful in Phase II & Finale climb!
  cor3.mech({
    id: 'anchor_loom', type: 'platform', x: 240, y: 210, baseX: 240, baseY: 210, w: 64, h: 12,
    reality: 0, oneWay: true, anchorable: true, moveAmpX: 48, moveSpeed: 0.9,
  });
  // Final Loom Crown Altar (materializes atop the center dais once The Fractured Architect is released!)
  cor3.mech({
    id: 'loom_crown', type: 'loom_crown', x: 466, y: 122, w: 28, h: 38, reality: 2,
  });

  cor3.exit({ side: 'left', x: 0, y: 15 * 16, w: 32, h: 112, toRoom: 'cor_2', toX: 68 * 16, toY: 296 });
  rooms.cor_3 = cor3.build();

  return rooms;
}
