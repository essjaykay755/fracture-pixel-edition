// Core engine, gameplay, reality, tile, and ability constants for FRACTURE.

export const LOGICAL_W = 640;
export const LOGICAL_H = 360;
export const TILE_SIZE = 16;
export const FIXED_DT = 1 / 60;
export const MAX_FRAME_DT = 0.05;

export const REALITY = {
  VERDANT: 0,
  HOLLOW: 1,
};

export const REGION = {
  OBSERVATORY: 'observatory',
  CANOPY: 'canopy',
  AQUEDUCT: 'aqueduct',
  CITY: 'city',
  CORE: 'core',
};

export const ABILITY = {
  SHIFT: 'shift',
  ECHO: 'echo',
  DASH: 'dash',
  ANCHOR: 'anchor',
  CONVERGENCE: 'convergence',
};

// Tile collision & material categories
export const TILE = {
  EMPTY: 0,
  STONE: 1,         // Carved sandstone (Verdant) / cracked ash stone (Hollow)
  BRICK: 2,         // Temple masonry / aqueduct block
  WOOD: 3,          // Ancient timber bridge / scaffold
  MOSS_STONE: 4,    // Overgrown sandstone (Verdant) / ash-crystal ledge (Hollow)
  CRYSTAL_WALL: 5,  // Solid crystal / corrupted stone
  ONE_WAY: 6,       // Thin bridge / ledge passable from below
  VINE: 7,          // Climbable living vine (Verdant) / hanging chain
  SPIKE: 8,         // Thorns (Verdant) / rift crystal spikes (Hollow)
  WATER: 9,         // Swimmable reflective water (Verdant) / corrupted fluid (Hollow)
  BARRIER: 10,      // Dimensional barrier gate (passable only via Phase Dash)
  ECHO_PLAT: 11,    // Semi-phase platform (solid while Echo Sight or Convergence active)
  METAL: 12,        // Brass/bronze machinery block / elevator casing
  ANCHOR_PLAT: 13,  // Designated anchorable stone/brass bridge block
};

export function isSolidTile(t) {
  return (
    t === TILE.STONE ||
    t === TILE.BRICK ||
    t === TILE.WOOD ||
    t === TILE.MOSS_STONE ||
    t === TILE.CRYSTAL_WALL ||
    t === TILE.METAL ||
    t === TILE.ANCHOR_PLAT
  );
}

export function isOneWayTile(t) {
  return t === TILE.ONE_WAY;
}

export function isClimbableTile(t) {
  return t === TILE.VINE;
}

export function isHazardTile(t) {
  return t === TILE.SPIKE;
}

export function isWaterTile(t) {
  return t === TILE.WATER;
}

export function isBarrierTile(t) {
  return t === TILE.BARRIER;
}

export const PHYSICS = {
  PLAYER_W: 10,
  PLAYER_H: 24,
  RUN_SPEED: 138,
  GROUND_ACCEL: 1350,
  GROUND_DECEL: 1550,
  AIR_ACCEL: 980,
  AIR_DECEL: 720,
  GRAVITY_RISE: 690,
  GRAVITY_FALL: 880,
  APEX_THRESHOLD: 42,
  APEX_GRAV_MULT: 0.52,
  JUMP_VEL: -272,
  JUMP_CUT_MULT: 0.45,
  MAX_FALL: 340,
  COYOTE_TIME: 0.105,
  JUMP_BUFFER: 0.11,
  WALL_SLIDE_MAX: 58,
  WALL_JUMP_VX: 158,
  WALL_JUMP_VY: -256,
  WALL_LOCKOUT: 0.11,
  WALL_FORGIVENESS: 3,
  DASH_SPEED: 340,
  DASH_DUR: 0.175,
  DASH_COOLDOWN: 0.52,
  VINE_CLIMB_SPEED: 78,
  WATER_GRAV_MULT: 0.46,
  WATER_SWIM_SPEED: 98,
  WATER_JUMP_VEL: -245,
  SHIFT_COOLDOWN: 0.18,
  SHIFT_WAVE_DUR: 0.46,
  ECHO_DUR: 4.5,
  ECHO_RADIUS: 145,
  ANCHOR_DUR: 7.0,
  ANCHOR_RANGE: 128,
  CONVERGENCE_DUR: 6.5,
  CONVERGENCE_COOLDOWN: 9.5,
  CONVERGENCE_RADIUS: 160,
  POGO_VY: -248,
};

export const GLYPHS = {
  SUN: 0,
  WAVE: 1,
  THORN: 2,
  CUBE: 3,
  PRISM: 4,
  CROWN: 5,
};
