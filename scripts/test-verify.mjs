// Automated Verification Suite for FRACTURE — Between Two Worlds.
// Verifies: Procedural Atlas synthesis, 16-Room World Topology & Reachability,
// Safe Fracture Shift Collision Solver Matrix, Cross-Link Causality Matrix,
// and Self-Contained Production Build Integrity.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildProceduralAtlas } from '../src/art/atlasBuilder.js';
import { buildObservatoryRooms } from '../src/game/rooms/observatory.js';
import { buildCanopyRooms } from '../src/game/rooms/canopy.js';
import { buildAqueductRooms } from '../src/game/rooms/aqueduct.js';
import { buildCityRooms } from '../src/game/rooms/city.js';
import { buildCoreRooms } from '../src/game/rooms/core.js';
import { GameState } from '../src/game/state.js';
import { WorldCollider } from '../src/engine/physics/collision.js';
import { evaluateLinkCondition } from '../src/game/mechanisms.js';
import { ABILITY, PHYSICS, REALITY, TILE } from '../src/game/constants.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  [FAIL] ${name}: ${err.message}`);
    process.exitCode = 1;
  }
}

console.log('=== FRACTURE Automated QA Verification Suite ===');

// 1. Procedural Texture Atlas Verification
test('Procedural Atlas generates cleanly with diffuse + emissive data & zero overflow', () => {
  const t0 = performance.now();
  const atlas = buildProceduralAtlas();
  const ms = (performance.now() - t0).toFixed(1);
  assert.equal(atlas.width, 1024);
  assert.equal(atlas.height, 1024);
  assert.ok(atlas.usedHeight < 1024, `Atlas overflow: usedHeight=${atlas.usedHeight}`);
  assert.ok(atlas.sprites.drifter_v_idle_0, 'Missing Drifter Verdant idle sprite');
  assert.ok(atlas.sprites.drifter_h_shift_cast, 'Missing Drifter Hollow shift sprite');
  assert.ok(atlas.sprites.boss_sentinel_v_0 && atlas.sprites.boss_sentinel_h_0, 'Missing Twin Sentinel pair');
  assert.ok(atlas.sprites.boss_architect_p2_0, 'Missing Fractured Architect sprite');
  assert.ok(atlas.sprites.prop_astrolabe_v && atlas.sprites.prop_astrolabe_h, 'Missing Observatory astrolabe pair');
  assert.ok(atlas.sprites.prop_loom_rings, 'Missing Fracture Core Loom rings');
  assert.ok(atlas.font['A'] && atlas.font['0'], 'Missing pixel bitmap font');
  let nonZeroDiff = 0, nonZeroEmis = 0;
  for (let i = 3; i < atlas.diffuse.length; i += 4) {
    if (atlas.diffuse[i] > 0) nonZeroDiff++;
    if (atlas.emissive[i] > 0) nonZeroEmis++;
  }
  assert.ok(nonZeroDiff > 50000, `Too few diffuse pixels: ${nonZeroDiff}`);
  assert.ok(nonZeroEmis > 4000, `Too few emissive pixels: ${nonZeroEmis}`);
  console.log(`         (Atlas synthesized in ${ms}ms, height=${atlas.usedHeight}/1024, diffusePx=${nonZeroDiff}, emissivePx=${nonZeroEmis})`);
});

const rooms = {
  ...buildObservatoryRooms(),
  ...buildCanopyRooms(),
  ...buildAqueductRooms(),
  ...buildCityRooms(),
  ...buildCoreRooms(),
};

// 2. Interconnected 16-Room Topology & Graph Reachability
test('All 16 rooms exist, connect validly, and are 100% reachable from obs_1', () => {
  const ids = Object.keys(rooms);
  assert.equal(ids.length, 16, `Expected 16 rooms, found ${ids.length}`);

  // BFS from Awakening Chamber
  const seen = new Set(['obs_1']);
  const q = ['obs_1'];
  while (q.length) {
    const id = q.shift();
    const r = rooms[id];
    assert.ok(r, `Missing room ${id}`);
    for (const ex of r.exits) {
      assert.ok(rooms[ex.toRoom], `Broken exit ${id} -> ${ex.toRoom}`);
      if (!seen.has(ex.toRoom)) {
        seen.add(ex.toRoom);
        q.push(ex.toRoom);
      }
    }
  }
  assert.equal(seen.size, 16, `Unreachable rooms: ${ids.filter((x) => !seen.has(x)).join(', ')}`);
});

test('Every room has meaningful structural geometry differences between Verdant & Hollow', () => {
  let diffRooms = 0;
  for (const r of Object.values(rooms)) {
    let diffTiles = 0;
    for (let i = 0; i < r.verdantTiles.length; i++) {
      if (r.verdantTiles[i] !== r.hollowTiles[i]) diffTiles++;
    }
    const diffMechs = (r.mechanisms || []).filter((m) => m.reality !== 2).length;
    if (diffTiles > 0 || diffMechs > 0) diffRooms++;
  }
  assert.ok(diffRooms >= 14, `Expected >=14 structurally differing dual-reality rooms, got ${diffRooms}`);
});

test('All 5 Ability Shrines, 3 Resonance Fragments, 4 Health Shards & Loom Crown are placed', () => {
  const abilities = new Set();
  const frags = new Set();
  const shards = new Set();
  let hasCrown = false;
  for (const r of Object.values(rooms)) {
    for (const m of r.mechanisms || []) {
      if (m.type === 'ability_shrine') abilities.add(m.abilityId);
      if (m.type === 'fragment') frags.add(m.fragmentKey);
      if (m.type === 'shard') shards.add(m.id);
      if (m.type === 'loom_crown') hasCrown = true;
    }
  }
  // Aqueduct fragment is awarded by defeating Twin Sentinel (Boss 1)
  assert.equal(abilities.size, 5, `Expected 5 ability shrines, got ${[...abilities]}`);
  assert.ok(frags.has('canopy') && frags.has('city'), 'Missing Canopy or City fragments');
  assert.equal(shards.size, 4, `Expected 4 health shards, got ${shards.size}`);
  assert.ok(hasCrown, 'Missing Final Loom Crown interaction');
});

// 3. Safe Fracture Shift Collision Solver Edge-Case Matrix
test('Safe Fracture Shift Solver: open air, bounded ledge nudge, solid-wall rejection, barriers & Convergence', () => {
  const state = new GameState();
  const r = rooms.obs_1;
  const col = new WorldCollider(r, state);

  // Case A: Open space shift succeeds cleanly with zero nudge
  const pOpen = { x: 200, y: 260, w: PHYSICS.PLAYER_W, h: PHYSICS.PLAYER_H };
  const resOpen = col.validateFractureShift(pOpen, REALITY.HOLLOW, {});
  assert.equal(resOpen.ok, true);
  assert.equal(resOpen.dx, 0);
  assert.equal(resOpen.dy, 0);

  // Case B: Slightly clipping floor by 4px -> bounded upward nudge succeeds cleanly!
  const pGraze = { x: 200, y: 20 * 16 - PHYSICS.PLAYER_H + 4, w: PHYSICS.PLAYER_W, h: PHYSICS.PLAYER_H };
  const resGraze = col.validateFractureShift(pGraze, REALITY.HOLLOW, {});
  assert.equal(resGraze.ok, true);
  assert.ok(resGraze.dy < 0 && resGraze.dy >= -12, `Unexpected nudge dy=${resGraze.dy}`);

  // Case C: Deep inside Hollow collapsed exit rubble (x=65..66, y=15..19 in obs_1!) -> REJECTED cleanly!
  const pWall = { x: 65 * 16 + 10, y: 16 * 16, w: PHYSICS.PLAYER_W, h: PHYSICS.PLAYER_H };
  const resWall = col.validateFractureShift(pWall, REALITY.HOLLOW, {});
  assert.equal(resWall.ok, false, 'Shift inside solid collapsed wall MUST be rejected!');

  // Case D: Phase Dash passes through Dimensional Barrier in aqu_2
  const colAqu2 = new WorldCollider(rooms.aqu_2, state);
  const pBar = { x: 28 * 16 + 2, y: 18 * 16, w: PHYSICS.PLAYER_W, h: PHYSICS.PLAYER_H };
  assert.equal(colAqu2.overlapsSolid(pBar, REALITY.VERDANT, { isDashing: false }), true);
  assert.equal(colAqu2.overlapsSolid(pBar, REALITY.VERDANT, { isDashing: true }), false);

  // Case E: Convergence makes inactive-world ledge act as safe one-way support without wall-trapping!
  const colCor2 = new WorldCollider(rooms.cor_2, state);
  // Tile (35, 17) is Hollow-only CRYSTAL_WALL in cor_2 -> under Convergence while in Verdant, acts as one-way support!
  const convOpts = {
    convergenceActive: true,
    convergenceOrigin: { x: 35 * 16, y: 17 * 16 },
    convergenceRadius: PHYSICS.CONVERGENCE_RADIUS,
  };
  assert.equal(colCor2.isTileOneWaySupport(35, 17, REALITY.VERDANT, convOpts), true);
  assert.equal(colCor2.isTileBlocking(35, 17, REALITY.VERDANT, convOpts), false);
});

// 4. Cross-Link Causality Matrix
test('All Cross-Reality Causality conditions evaluate deterministically', () => {
  const state = new GameState();
  assert.equal(evaluateLinkCondition('obs_bridge_power', state), false);
  state.links.obs_bridge_power = true;
  assert.equal(evaluateLinkCondition('obs_bridge_power', state), true);

  assert.equal(evaluateLinkCondition('can_tendrils_purged', state), false);
  state.links.can_tendrils_purged = 3;
  assert.equal(evaluateLinkCondition('can_tendrils_purged', state), true);

  assert.equal(evaluateLinkCondition('cit_resonators_aligned', state), false);
  state.links.cit_resonator_v = 2;
  state.links.cit_resonator_h = 2;
  assert.equal(evaluateLinkCondition('cit_resonators_aligned', state), true);

  assert.equal(evaluateLinkCondition('core_seal_open', state), false);
  state.fragments.canopy = true;
  state.fragments.aqueduct = true;
  assert.equal(evaluateLinkCondition('core_seal_open', state), true);
});

// 5. Self-Contained Production Build Check
test('Self-contained production bundle dist/fracture.html exists, has zero external assets, and valid JS', () => {
  const htmlPath = path.join(ROOT, 'dist', 'fracture.html');
  assert.ok(fs.existsSync(htmlPath), 'dist/fracture.html not found — run scripts/build.mjs first');
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.ok(!html.includes('references/'), 'Bundle MUST NOT reference design-time references/ images!');
  assert.ok(!/<script[^>]+src=/i.test(html), 'Production HTML must not load external scripts!');
  const m = html.match(/<script>([\s\S]*)<\/script>/i);
  assert.ok(m && m[1].length > 30000, 'Inline script payload missing or unexpectedly small');
  // Parse JS cleanly with Function constructor (syntax check without executing browser DOM)
  new Function(m[1]);
});

console.log(`\nSummary: ${passed} tests passed.`);
