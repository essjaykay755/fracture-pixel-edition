// Region II — THE LIVING CANOPY (3 Interconnected Rooms)
// Vertical vine/wall-jump traversal, Echo Sight Shrine, hidden Echo platforms & Echo Phantoms,
// Corrupted Tendril cross-reality purge puzzle, Resonance Fragment I, and Canopy->Hub shortcut!

import { ABILITY, REGION, TILE } from '../constants.js';
import { RoomBuilder } from '../worldBuilder.js';

export function buildCanopyRooms() {
  const rooms = {};

  // =========================================================================
  // R04: SUNLIT BOUGHS (68x40) — Vertical Vine (Verdant) <-> Wall-Jump (Hollow) Climb!
  // =========================================================================
  const can1 = new RoomBuilder('can_1', 'SUNLIT BOUGHS', REGION.CANOPY, 68, 40, { x: 8, y: 1, w: 2, h: 2 });
  can1.border(TILE.MOSS_STONE, TILE.STONE);
  can1.carve(2, 0, 30, 2, 6);    // West back to obs_3
  can1.carve(2, 66, 8, 2, 6);    // Upper-East -> Whispering Hollow (can_2)
  can1.carve(2, 66, 30, 2, 6);   // Lower-East -> Root-Bound Crossing (can_3)
  can1.carve(2, 12, 0, 44, 2);   // Open emerald canopy skylight!

  // Ground forest floor
  can1.fill(2, 2, 36, 64, 4, TILE.MOSS_STONE);

  // Monumental Vertical Climb Shaft:
  // Climb Verdant living vines -> shift to Hollow to wall-jump off exposed petrified stone pillars -> timber boughs!
  can1.fill(2, 10, 31, 14, 1, TILE.ONE_WAY);
  can1.fill(0, 22, 18, 1, 18, TILE.VINE);          // Tall living Verdant vine #1
  can1.fill(1, 20, 20, 2, 14, TILE.STONE);         // Exposed Hollow wall-jump cliff!
  can1.fill(1, 27, 16, 2, 16, TILE.STONE);         // Opposite Hollow wall-jump face!
  can1.fill(2, 28, 24, 12, 1, TILE.WOOD);          // Mid-canopy timber bridge
  can1.fill(0, 38, 10, 1, 15, TILE.VINE);          // Verdant vine #2 up to upper crown!
  can1.fill(1, 44, 12, 2, 14, TILE.CRYSTAL_WALL);  // Hollow crystalline pillar
  can1.fill(2, 34, 14, 32, 2, TILE.WOOD);          // Upper bough terrace leading to can_2!
  can1.fill(0, 14, 18, 10, 1, TILE.ONE_WAY);       // Bonus side perch
  can1.fill(1, 46, 29, 10, 1, TILE.ONE_WAY);       // Lower-right Hollow approach

  // Giant Ancient Trees (Lush Verdant vs Petrified Bone-Wood Hollow!)
  can1.prop({ spriteV: 'prop_tree_v', spriteH: 'prop_tree_h', x: 96, y: 472, w: 80, h: 112, reality: 2, layer: 'back' });
  can1.prop({ spriteV: 'prop_tree_v', spriteH: 'prop_tree_h', x: 460, y: 472, w: 84, h: 118, reality: 2, layer: 'back' });
  can1.prop({ spriteV: 'prop_tree_v', spriteH: 'prop_tree_h', x: 760, y: 120, w: 72, h: 104, reality: 2, layer: 'back' });
  can1.torchAndCrystal(15, 34);
  can1.torchAndCrystal(32, 22);
  can1.torchAndCrystal(54, 12);

  can1.enemy('moss_strider', 28, 34, 0);
  can1.enemy('ash_stalker', 36, 34, 1);
  can1.enemy('amber_wasp', 48, 20, 0);
  can1.enemy('rift_wisp', 50, 11, 1);

  can1.exit({ side: 'left',  x: 0, y: 29 * 16, w: 32, h: 112, toRoom: 'obs_3', toX: 60 * 16, toY: 168 });
  can1.exit({ side: 'right', x: 66 * 16, y: 7 * 16, w: 32, h: 112, toRoom: 'can_2', toX: 40, toY: 280 });
  can1.exit({ side: 'right', x: 66 * 16, y: 29 * 16, w: 32, h: 112, toRoom: 'can_3', toX: 40, toY: 280 });
  rooms.can_1 = can1.build();

  // =========================================================================
  // R05: WHISPERING HOLLOW (76x26) — ECHO SIGHT SHRINE & Hidden Echo Path!
  // =========================================================================
  const can2 = new RoomBuilder('can_2', 'WHISPERING HOLLOW', REGION.CANOPY, 76, 26, { x: 10, y: 1, w: 3, h: 1 });
  can2.border(TILE.MOSS_STONE, TILE.STONE);
  can2.carve(2, 0, 15, 2, 6);    // West back to can_1
  can2.carve(2, 34, 24, 10, 2);  // Drop-down shaft into can_3!

  can2.fill(2, 2, 21, 20, 5, TILE.MOSS_STONE);
  can2.fill(2, 48, 21, 26, 5, TILE.MOSS_STONE);
  // Central chasm crossed via ECHO PLATFORMS once Echo Sight is awakened!
  can2.fill(2, 25, 19, 5, 1, TILE.ECHO_PLAT);
  can2.fill(2, 34, 17, 5, 1, TILE.ECHO_PLAT);
  can2.fill(2, 42, 19, 5, 1, TILE.ECHO_PLAT);
  // Upper hidden Echo secret bridge leading to Health Shard #2!
  can2.fill(2, 52, 14, 5, 1, TILE.ECHO_PLAT);
  can2.fill(2, 60, 11, 12, 2, TILE.MOSS_STONE);

  can2.prop({ spriteV: 'prop_tree_v', spriteH: 'prop_tree_h', x: 110, y: 232, w: 72, h: 104, reality: 2, layer: 'back' });
  can2.prop({ spriteV: 'prop_tree_v', spriteH: 'prop_tree_h', x: 900, y: 232, w: 72, h: 104, reality: 2, layer: 'back' });
  can2.torchAndCrystal(16, 19);
  can2.torchAndCrystal(56, 19);

  // ECHO SIGHT ABILITY SHRINE!
  can2.mech({
    id: 'shrine_echo', type: 'ability_shrine', abilityId: ABILITY.ECHO,
    x: 200, y: 298, w: 28, h: 38, reality: 2,
    title: 'ECHO SIGHT AWAKENED',
    subtitle: 'PEEK THROUGH THE VEIL WITHOUT SHIFTING REALMS.',
    keyHint: 'PRESS [E] OR [TAB] TO SOLIDIFY ECHO PLATFORMS & REVEAL ECHO PHANTOMS!',
  });
  can2.mech({ id: 'shard_2', type: 'shard', x: 1040, y: 148, w: 16, h: 16, reality: 2 });
  can2.mech({
    id: 'mural_can2', type: 'mural', x: 840, y: 308, w: 24, h: 28, reality: 2,
    title: 'GHOST MEMORY I — THE ROOT KEEPERS',
    lines: [
      '"THE TREES REMEMBER BOTH SKIES. WHEN THE FALL CAME,',
      'OUR ROOTS DRANK THE RIFT AND TURNED TO PALE BONE."',
      'USE ECHO SIGHT TO WALK WHERE MEMORY STILL HOLDS.'
    ],
  });

  can2.enemy('echo_phantom', 35, 13, 1);
  can2.enemy('echo_phantom', 55, 16, 1);
  can2.enemy('amber_wasp', 62, 16, 0);

  can2.exit({ side: 'left',   x: 0, y: 14 * 16, w: 32, h: 112, toRoom: 'can_1', toX: 64 * 16, toY: 168 });
  can2.exit({ side: 'bottom', x: 34 * 16, y: 24 * 16, w: 160, h: 32, toRoom: 'can_3', toX: 38 * 16, toY: 56 });
  rooms.can_2 = can2.build();

  // =========================================================================
  // R06: ROOT-BOUND CROSSING (72x26) — 3-Tendril Cross-Reality Purge Puzzle + Fragment I!
  // =========================================================================
  const can3 = new RoomBuilder('can_3', 'ROOT-BOUND CROSSING', REGION.CANOPY, 72, 26, { x: 10, y: 2, w: 3, h: 1 });
  can3.border(TILE.MOSS_STONE, TILE.STONE);
  can3.carve(2, 0, 15, 2, 6);    // West back to can_1
  can3.carve(2, 34, 0, 10, 2);   // Top opening from can_2

  can3.fill(2, 2, 21, 68, 5, TILE.MOSS_STONE);
  // Dual-world tiered root canopy holding 3 Hollow Corrupted Tendrils!
  can3.fill(2, 12, 16, 12, 1, TILE.WOOD);
  can3.fill(1, 28, 12, 12, 1, TILE.ONE_WAY);
  can3.fill(0, 22, 10, 1, 11, TILE.VINE);
  can3.fill(2, 44, 15, 10, 1, TILE.WOOD);
  // Sealed Verdant Sanctuary Vault housing Resonance Fragment I (Verdant Seed)
  can3.fill(2, 56, 11, 14, 2, TILE.STONE);
  can3.fill(1, 56, 13, 2, 8, TILE.CRYSTAL_WALL); // Solid crystal in Hollow -> enter in Verdant once purged!

  can3.colonnade(8, 7, 6, 9);
  can3.prop({ spriteV: 'prop_tree_v', spriteH: 'prop_tree_h', x: 240, y: 232, w: 72, h: 104, reality: 2, layer: 'back' });
  can3.torchAndCrystal(12, 19);
  can3.torchAndCrystal(42, 19);
  can3.torchAndCrystal(64, 19);

  can3.mech({ id: 'cp_can3', type: 'checkpoint', x: 112, y: 298, w: 28, h: 38, reality: 2 });
  // 3 Corrupted Tendril Nodes in Hollow -> Destroying all 3 opens the Verdant Sanctuary Door!
  can3.mech({ id: 'tendril_1', type: 'tendril', x: 240, y: 228, w: 24, h: 28, reality: 1, hp: 2 });
  can3.mech({ id: 'tendril_2', type: 'tendril', x: 512, y: 164, w: 24, h: 28, reality: 1, hp: 2 });
  can3.mech({ id: 'tendril_3', type: 'tendril', x: 744, y: 212, w: 24, h: 28, reality: 1, hp: 2 });
  can3.mech({ id: 'door_can3', type: 'door', linkCondition: 'can_tendrils_purged', x: 56 * 16, y: 13 * 16, w: 16, h: 128, reality: 0 });
  can3.mech({
    id: 'frag_canopy', type: 'fragment', fragmentKey: 'canopy', fragmentName: 'THE VERDANT SEED',
    x: 63 * 16, y: 19 * 16, w: 16, h: 16, reality: 2,
  });

  can3.enemy('grove_sentinel', 34, 18, 2);
  can3.enemy('ash_stalker', 48, 19, 1);

  can3.exit({ side: 'left', x: 0, y: 14 * 16, w: 32, h: 112, toRoom: 'can_1', toX: 64 * 16, toY: 512 });
  rooms.can_3 = can3.build();

  return rooms;
}
