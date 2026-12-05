// Swept 2D AABB Collision Engine & Deterministic Safe Fracture Shift Solver.
// Handles solid tiles, one-way platforms, vines, water, hazards, Phase Dash barriers,
// Echo platforms, Reality-Anchored platforms, Convergence coexistence, and moving objects.

import {
  TILE,
  TILE_SIZE,
  isBarrierTile,
  isClimbableTile,
  isHazardTile,
  isOneWayTile,
  isSolidTile,
  isWaterTile,
} from '../../game/constants.js';
import { aabbOverlap } from '../math.js';

export class WorldCollider {
  constructor(room, gameState) {
    this.room = room;
    this.state = gameState;
  }

  getTile(reality, tx, ty) {
    const r = this.room;
    if (tx < 0 || tx >= r.cols) return TILE.EMPTY; // room boundary handled by room transitions/walls
    if (ty < 0) return TILE.STONE;
    if (ty >= r.rows) return TILE.EMPTY;
    const grid = reality === 0 ? r.verdantTiles : r.hollowTiles;
    return grid[ty * r.cols + tx];
  }

  // Evaluate whether a tile acts as SOLID for an entity in `reality`
  isTileBlocking(tx, ty, reality, opts = {}) {
    const {
      isDashing = false,
      echoActive = false,
      convergenceActive = false,
      convergenceOrigin = null,
      convergenceRadius = 0,
      anchoredTileBox = null,
    } = opts;

    const t = this.getTile(reality, tx, ty);
    if (isSolidTile(t)) return true;
    if (isBarrierTile(t) && !isDashing) return true;
    if (t === TILE.ECHO_PLAT && (echoActive || convergenceActive)) return true;

    // Reality Anchor: if a tile falls inside an anchored platform box from the OTHER reality, keep it solid!
    if (anchoredTileBox) {
      const wx = tx * TILE_SIZE;
      const wy = ty * TILE_SIZE;
      if (wx >= anchoredTileBox.x && wx < anchoredTileBox.x + anchoredTileBox.w &&
          wy >= anchoredTileBox.y && wy < anchoredTileBox.y + anchoredTileBox.h) {
        return true;
      }
    }

    // Convergence rule (DIMENSION_RULES.md §3):
    // Vertical walls from inactive reality stay permeable ghost-stone so Convergence NEVER traps the player;
    // support ledges are handled via isTileOneWaySupport!
    void convergenceOrigin;
    void convergenceRadius;
    return false;
  }

  isTileOneWaySupport(tx, ty, reality, opts = {}) {
    const t = this.getTile(reality, tx, ty);
    if (isOneWayTile(t)) return true;

    // Under Convergence, non-overlapping floor/platform tops from the OTHER reality act as one-way support!
    if (opts.convergenceActive && opts.convergenceOrigin) {
      const wx = (tx + 0.5) * TILE_SIZE;
      const wy = (ty + 0.5) * TILE_SIZE;
      const dx = wx - opts.convergenceOrigin.x;
      const dy = wy - opts.convergenceOrigin.y;
      if (dx * dx + dy * dy <= opts.convergenceRadius * opts.convergenceRadius) {
        const other = reality === 0 ? 1 : 0;
        const ot = this.getTile(other, tx, ty);
        if (isSolidTile(ot) || isOneWayTile(ot) || ot === TILE.ECHO_PLAT) {
          // Only top-exposed ledges act as support
          const above = this.getTile(other, tx, ty - 1);
          if (!isSolidTile(above)) return true;
        }
      }
    }
    return false;
  }

  // Collect dynamic solid AABBs (moving platforms, closed doors, linked push blocks, anchored platforms)
  getDynamicSolids(reality, opts = {}) {
    const solids = [];
    const mechs = this.room.mechanisms;
    if (!mechs) return solids;
    const conv = opts.convergenceActive;

    for (const m of mechs) {
      const activeHere = m.reality === reality || m.reality === 2 || m.anchored || conv;
      if (!activeHere) continue;

      if (m.type === 'door' && !m.open) {
        solids.push({ x: m.x, y: m.y, w: m.w, h: m.h, oneWay: false, mech: m });
      } else if (m.type === 'platform') {
        if (!m.powered && m.requiresLink && !m.anchored) continue;
        solids.push({ x: m.x, y: m.y, w: m.w, h: m.h, oneWay: !!m.oneWay, dx: m.dx || 0, dy: m.dy || 0, mech: m });
      } else if (m.type === 'block') {
        solids.push({ x: m.x, y: m.y, w: m.w, h: m.h, oneWay: false, mech: m });
      }
    }
    return solids;
  }

  // Test if box overlaps any solid tile or dynamic solid in target `reality`
  overlapsSolid(box, reality, opts = {}) {
    const x0 = Math.floor(box.x / TILE_SIZE);
    const x1 = Math.floor((box.x + box.w - 0.001) / TILE_SIZE);
    const y0 = Math.floor(box.y / TILE_SIZE);
    const y1 = Math.floor((box.y + box.h - 0.001) / TILE_SIZE);

    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (this.isTileBlocking(tx, ty, reality, opts)) return true;
      }
    }

    const dyn = this.getDynamicSolids(reality, opts);
    for (const d of dyn) {
      if (!d.oneWay && aabbOverlap(box, d)) return true;
    }
    return false;
  }

  // Axis-separated swept movement for player & grounded enemies
  moveAndCollide(entity, dx, dy, reality, opts = {}) {
    const res = {
      onGround: false,
      hitCeiling: false,
      hitWallLeft: false,
      hitWallRight: false,
      surface: 'stone',
      inWater: false,
      onVine: false,
      hitHazard: false,
      standingMech: null,
    };

    const dyn = this.getDynamicSolids(reality, opts);

    // --- X AXIS ---
    entity.x += dx;
    const x0 = Math.floor(entity.x / TILE_SIZE);
    const x1 = Math.floor((entity.x + entity.w - 0.001) / TILE_SIZE);
    const y0x = Math.floor(entity.y / TILE_SIZE);
    const y1x = Math.floor((entity.y + entity.h - 0.001) / TILE_SIZE);

    for (let ty = y0x; ty <= y1x; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (this.isTileBlocking(tx, ty, reality, opts)) {
          if (dx > 0) {
            entity.x = tx * TILE_SIZE - entity.w;
            res.hitWallRight = true;
          } else if (dx < 0) {
            entity.x = (tx + 1) * TILE_SIZE;
            res.hitWallLeft = true;
          }
        }
      }
    }
    for (const d of dyn) {
      if (!d.oneWay && aabbOverlap(entity, d)) {
        if (dx > 0) {
          entity.x = d.x - entity.w;
          res.hitWallRight = true;
        } else if (dx < 0) {
          entity.x = d.x + d.w;
          res.hitWallLeft = true;
        }
      }
    }

    // --- Y AXIS ---
    const prevBottom = entity.y + entity.h;
    entity.y += dy;
    const x0y = Math.floor(entity.x / TILE_SIZE);
    const x1y = Math.floor((entity.x + entity.w - 0.001) / TILE_SIZE);
    const y0 = Math.floor(entity.y / TILE_SIZE);
    const y1 = Math.floor((entity.y + entity.h - 0.001) / TILE_SIZE);

    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0y; tx <= x1y; tx++) {
        const blocking = this.isTileBlocking(tx, ty, reality, opts);
        const oneWay = !blocking && !opts.dropThrough && this.isTileOneWaySupport(tx, ty, reality, opts);
        if (blocking) {
          if (dy >= 0) {
            entity.y = ty * TILE_SIZE - entity.h;
            res.onGround = true;
            res.surface = this._tileSurface(this.getTile(reality, tx, ty), reality);
          } else if (dy < 0) {
            entity.y = (ty + 1) * TILE_SIZE;
            res.hitCeiling = true;
          }
        } else if (oneWay && dy >= 0 && prevBottom <= ty * TILE_SIZE + 4) {
          entity.y = ty * TILE_SIZE - entity.h;
          res.onGround = true;
          res.surface = reality === 0 ? 'wood' : 'stone';
        }
      }
    }

    for (const d of dyn) {
      if (aabbOverlap(entity, d)) {
        if (!d.oneWay) {
          if (dy >= 0 && prevBottom <= d.y + 6) {
            entity.y = d.y - entity.h;
            res.onGround = true;
            res.standingMech = d.mech;
            res.surface = 'stone';
          } else if (dy < 0) {
            entity.y = d.y + d.h;
            res.hitCeiling = true;
          }
        } else if (!opts.dropThrough && dy >= 0 && prevBottom <= d.y + 6) {
          entity.y = d.y - entity.h;
          res.onGround = true;
          res.standingMech = d.mech;
          res.surface = 'wood';
        }
      }
    }

    // Check water, vine, and hazard overlaps
    const cx0 = Math.floor((entity.x + 1) / TILE_SIZE);
    const cx1 = Math.floor((entity.x + entity.w - 1) / TILE_SIZE);
    const cy0 = Math.floor((entity.y + 2) / TILE_SIZE);
    const cy1 = Math.floor((entity.y + entity.h - 2) / TILE_SIZE);

    for (let ty = cy0; ty <= cy1; ty++) {
      for (let tx = cx0; tx <= cx1; tx++) {
        const t = this.getTile(reality, tx, ty);
        if (isWaterTile(t)) res.inWater = true;
        if (isClimbableTile(t)) res.onVine = true;
        if (isHazardTile(t)) res.hitHazard = true;
      }
    }

    // Also check dynamic room water basins (Sunken Aqueduct cross-reality sluice!)
    if (this.room.waterLevel && this.room.waterLevel[reality] !== undefined) {
      const wl = this.room.waterLevel[reality];
      if (wl > 0 && entity.y + entity.h * 0.6 > wl) {
        res.inWater = true;
        // Hollow corrupted sludge acts as hazard unless drained!
        if (reality === 1 && this.room.hollowWaterToxic) {
          res.hitHazard = true;
        }
      }
    }

    return res;
  }

  // Wall proximity query (with Celeste-style forgiveness margin in pixels)
  checkWallProximity(entity, dir, margin, reality, opts = {}) {
    const probe = {
      x: dir > 0 ? entity.x + entity.w : entity.x - margin,
      y: entity.y + 3,
      w: margin,
      h: entity.h - 6,
    };
    return this.overlapsSolid(probe, reality, opts);
  }

  // =========================================================================
  // DETERMINISTIC SAFE FRACTURE SHIFT SOLVER (DIMENSION_RULES.md §2)
  // Guarantees the player can NEVER get trapped in walls or clip across walls!
  // =========================================================================
  validateFractureShift(player, targetReality, opts = {}) {
    const baseBox = { x: player.x, y: player.y, w: player.w, h: player.h };
    if (!this.overlapsSolid(baseBox, targetReality, opts)) {
      return { ok: true, dx: 0, dy: 0 };
    }

    // Bounded deterministic candidate nudges (priority: ledge snap up -> ceiling duck -> lateral edge -> diagonal)
    const candidates = [
      [0, -2], [0, -4], [0, -6], [0, -8], [0, -10], [0, -12],
      [0, 2], [0, 4], [0, 6], [0, 8],
      [-2, 0], [2, 0], [-4, 0], [4, 0], [-6, 0], [6, 0], [-8, 0], [8, 0], [-10, 0], [10, 0],
      [-4, -4], [4, -4], [-6, -6], [6, -6], [-8, -8], [8, -8],
    ];

    for (const [dx, dy] of candidates) {
      const testBox = { x: player.x + dx, y: player.y + dy, w: player.w, h: player.h };
      if (!this.overlapsSolid(testBox, targetReality, opts)) {
        // Verify we did not jump through an entire solid wall (midpoint check)
        const midX = player.x + dx * 0.5 + player.w * 0.5;
        const midY = player.y + dy * 0.5 + player.h * 0.5;
        const midTile = this.getTile(targetReality, Math.floor(midX / TILE_SIZE), Math.floor(midY / TILE_SIZE));
        if (Math.abs(dx) > 6 && isSolidTile(midTile)) continue;
        return { ok: true, dx, dy };
      }
    }

    return { ok: false, dx: 0, dy: 0 };
  }

  _tileSurface(t, reality) {
    if (t === TILE.WOOD || t === TILE.ONE_WAY) return 'wood';
    if (t === TILE.MOSS_STONE) return reality === 0 ? 'moss' : 'stone';
    if (t === TILE.CRYSTAL_WALL) return 'crystal';
    if (t === TILE.WATER) return 'water';
    return 'stone';
  }
}
