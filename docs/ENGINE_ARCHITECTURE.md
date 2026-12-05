# ENGINE ARCHITECTURE — FRACTURE Native WebGL 2 Engine

## 1. Design Principles
- **Zero External Dependencies:** 100% vanilla ES2022 JavaScript, native WebGL 2 (`GLSL 300 es`), and native Web Audio API.
- **Engine-First Modular Architecture:** Clean separation between core engine (`src/engine/`), procedural art synthesis (`src/art/`), gameplay & world (`src/game/`), UI (`src/ui/`), dev tools (`src/tools/`), and production bundler (`scripts/build.mjs`).
- **Logical Pixel Integrity:** All world rendering occurs at `640 × 360` with integer camera snapping and `gl.NEAREST` sampling; presentation scales cleanly to fill any window using integer multiples where possible or crisp pixel-exact aspect scaling.

---

## 2. Directory Structure

```text
fracture/
├── index.html                      # Development entry point (loads src/main.js as ES module)
├── STATUS.md                       # Global project status & milestone tracker
├── docs/
│   ├── RESEARCH.md                 # Gameplay & technical research findings
│   ├── ENGINE_ARCHITECTURE.md      # This file
│   ├── ART_DIRECTION.md            # Locked palettes, proportions, lighting, visual language
│   ├── REFERENCE_INDEX.md          # Locked visual reference catalog & analysis
│   ├── DIMENSION_RULES.md          # Formal dual-reality, ability, and causality rules
│   ├── WORLD_DESIGN.md             # 5 regions, 16 rooms, map graph, shortcuts, lore
│   ├── GAMEPLAY_DESIGN.md          # Physics, combat, enemies, bosses, UI/accessibility
│   ├── BUILD_LOG.md                # Iteration history & changes per build round
│   ├── QA_REPORT.md                # Automated & live gameplay test matrices
│   └── PERFORMANCE.md              # Frame timing & optimization benchmarks
├── references/                     # Design-only generated reference artwork (NEVER imported at runtime)
├── scripts/
│   ├── dev-server.mjs              # Lightweight local Node HTTP dev server (zero deps)
│   ├── build.mjs                   # Bundles modular src/ into self-contained dist/fracture.html
│   └── test-verify.mjs             # Automated verification suite (topology, physics, shift safety, puzzles)
├── dist/
│   └── fracture.html               # Self-contained single-file HTML production build
└── src/
    ├── main.js                     # Bootstraps canvas, engine, audio, game loop, dev hooks
    ├── engine/
    │   ├── math.js                 # Deterministic PRNG (Mulberry32), 2D noise, Bayer matrix, vec/rect math
    │   ├── input.js                # Keyboard + mouse input manager with edge-triggered buffering & remapping
    │   ├── webgl/
    │   │   ├── glContext.js        # WebGL 2 setup, shader compiler, FBO manager, fullscreen quad
    │   │   ├── shaders.js          # All GLSL 300 es shaders (sprite batch, backdrop/sky, water, JFA-SDF, lighting, Fracture Wave, composite)
    │   │   ├── spriteBatch.js      # Dynamic instanced/batched quad renderer (diffuse + emissive MRT)
    │   │   ├── lightingPass.js     # Occluder mask -> 9-pass RGBA8 JFA SDF -> raymarched pixel-dithered lighting + shafts
    │   │   └── renderer.js         # Master multi-pass dual-reality WebGL 2 renderer + Fracture Wave + Echo/Convergence composer
    │   ├── audio/
    │   │   └── audioEngine.js      # Procedural Web Audio synthesizer, dual-reality adaptive music, foley & SFX
    │   └── physics/
    │       └── collision.js        # Swept AABB physics, one-way platforms, vines, water, moving platforms, safe Fracture Shift solver
    ├── art/
    │   ├── palettes.js             # Locked Verdant & Hollow color ramps, material color tables
    │   ├── pixelCanvas.js          # Offscreen pixel-buffer rasterizer (Bresenham, Bézier, dither, sel-out, bevel, erosion)
    │   ├── materials.js            # 12 procedural pixel-art material generators + paired emissive maps
    │   ├── atlasBuilder.js         # Runtime procedural Texture Atlas packer (tiles, architecture, props, foliage, machinery, UI, pixel font)
    │   ├── drifterRig.js           # Procedural articulated pixel-skeleton & pose rasterizer for The Drifter + Verlet scarf
    │   └── entitySprites.js        # Procedural pixel sprite & animation generators for all 8 enemies + 2 bosses
    ├── game/
    │   ├── constants.js            # Physics tuning, ability IDs, reality IDs, layer depths, tile types
    │   ├── state.js                # Persistent dual-world state, CrossLink causality registry, save/load serialization
    │   ├── camera.js               # Smooth look-ahead, deadzones, room bounds, vista framing, zoom, shake, pixel snap
    │   ├── particles.js            # Pooled GPU-friendly particle & atmospheric ecosystem simulator (rain, ash, leaves, fireflies, birds, rift shards)
    │   ├── player.js               # The Drifter controller (Celeste/HK physics, 5 abilities, 3-hit directional blade, pogo, damage/respawn)
    │   ├── enemies.js              # State-machine AI for 8 regional & reality-linked enemy archetypes
    │   ├── bosses.js               # Boss 1 (The Twin Sentinel) & Final Boss (The Fractured Architect, 3 phases + Loom Finale)
    │   ├── mechanisms.js           # Interactive dual-reality mechanisms (switches, sluices, tendrils, linked blocks, resonators, anchors, shrines, murals)
    │   ├── worldBuilder.js         # Procedural architectural room decorator & dual-world tile/prop compiler
    │   ├── rooms/
    │   │   ├── observatory.js      # Region I: 3 rooms (Awakening Chamber, Astrolabe Bridge, Observatory Descent)
    │   │   ├── canopy.js           # Region II: 3 rooms (Sunlit Boughs, Whispering Hollow, Root-Bound Crossing)
    │   │   ├── aqueduct.js         # Region III: 3 rooms (Grand Spillway, Drained Cistern, Sentinel Vault)
    │   │   ├── city.js             # Region IV: 4 rooms (Promenade of Arches, Clockwork Spire, Archive of Two Skies, High Viaduct)
    │   │   └── core.js             # Region V: 3 rooms (The Seam, Convergence Sanctum, The Fractured Loom)
    │   └── game.js                 # Master fixed-timestep game loop, room transitions, title/ending/cutscene state machine
    ├── ui/
    │   ├── hud.js                  # Minimal diegetic HUD, inscriptions, memory echoes, boss health bar, ability unlock banners
    │   ├── worldMap.js             # Interactive dual-reality Metroidvania world map renderer & navigator
    │   └── menus.js                # Animated split-reality Title Screen, Pause, Settings/Accessibility, Controls, Ending sequence
    └── tools/
        └── debugOverlay.js         # F9 Dev Tools: FPS profiler, collision/hitbox/light overlay, side-by-side reality viewer, room teleporter, state inspector
```

---

## 3. Multi-Pass WebGL 2 Render Graph

Every rendered frame executes the following deterministic GPU pipeline at `640 × 360`:

```text
[1. Render Reality Pass (Verdant and/or Hollow — MRT 2 attachments)]
   FBO: colorTex (RGBA8, 640x360) + emissiveTex (RGBA8, 640x360)
   Layers in strict depth order:
     L0: Procedural Sky & Atmospheric Horizon Shader (sun/clouds vs fractured violet sky/lightning)
     L1: Distant Mountain Silhouettes (0.12x parallax)
     L2: Far Architectural Silhouettes — aqueducts, towers, dome, giant trees (0.28x parallax)
     L3: Midground Ruins, Pillars, Arches, Background Walls & Murals (0.55x–0.85x parallax)
     L4: Playable Terrain Tiles (1.0x — auto-tiled with edges, moss/ash, selective outlines)
     L5: Decorative Props, Vines, Chains, Rotating Astrolabes/Waterwheels, Shrines, Mechanisms
     L6: Procedural Animated Water Pass (reflective distorted surface, flow foam, depth tint)
     L7: Entities — Linked Blocks, Enemies, Bosses, The Drifter (with Verlet scarf & blade arcs)
     L8: Atmospheric & Gameplay Particles (leaves, ash, rain, sparks, fireflies, birds)
     L9: Foreground Framing Silhouettes (1.18x parallax)

[2. Dynamic 2D Lighting & Shadow Pass (320x180 half-res for authentic 2x2 pixel shadows)]
   a) Occluder Seed Pass: render solid terrain tiles + closed doors into RGBA8 seed buffer
   b) Jump Flood Algorithm (9 ping-pong passes: step = 256 -> 1): computes exact 2D SDF
   c) Light & Raymarched Shadow Pass:
      - Ambient reality tint + directional sky/sunlight shafts (diagonal occlusion march)
      - Up to 24 dynamic point lights (torches, crystals, rifts, shrines, player arm-device, boss cores, lightning)
      - Raymarched soft/hard pixel-quantized occlusion shadows against the SDF
      - 4x4 Bayer ordered dithering on falloff bands
      - Combine diffuse * light + emissive * (1 + subtle cross-kernel pixel bloom)
   -> Outputs litVerdantTex (640x360) and/or litHollowTex (640x360)

[3. Dual-Reality Compositor — Fracture Wave / Echo Sight / Convergence / Title Split]
   Inputs: litVerdantTex, litHollowTex, emissiveVerdant, emissiveHollow
   Modes:
     - Single Reality (fast path when idle): direct pass-through + subtle reality atmospheric vignette
     - Fracture Wave: radial fractal pixel-cluster wavefront from player origin, tangential/radial block
       displacement, geometry-difference luminous seam, chromatic prism sparks, brief afterimage
     - Echo Sight: localized rippling circular aperture around player revealing alternate reality
       through translucent cyan/lavender scanline-dithered veil + highlighted alternate silhouettes
     - Convergence: localized golden-violet ring where both realities physically merge (luminous rim,
       blended masonry/geometry, dual emissive amplification)
     - Title Screen Split: undulating vertical diagonal fracture seam bisecting Forgotten Observatory

[4. Crisp Presentation & UI Overlay Pass]
   - Integer / crisp-nearest upscale of 640x360 composite to full browser canvas
   - Pixel-sharp HUD, dialogue inscriptions, World Map, Pause/Settings, and optional F9 Debug Overlay
```

---

## 4. Performance & Memory Architecture
- **Pre-allocated TypedArrays** for sprite batch vertices (`max 8,192 quads = 0` GC churn per frame) and particle pools (`max 1,024` active particles).
- **Atlas Caching:** All procedural pixel art is synthesized deterministically once on startup (`~120–220ms` total generation time) into `2048 × 2048` diffuse + emissive WebGL 2 textures. No per-frame CPU pixel synthesis except tiny dynamic sprite updates if ever needed (Drifter poses & Verlet scarf are batched cleanly from pre-baked rig parts + crisp pixel-snapped dynamic scarf segments!).
- **Frustum Culling:** Only visible tiles (`42 × 25` grid window around camera) and on-screen entities submit draw calls.
- **Adaptive Quality Settings:** User settings allow toggling shadow quality (`High: full JFA raymarch`, `Medium: fast 12-step raymarch`, `Low: unshadowed dynamic lights`) plus accessibility toggles (`Reduced Shake`, `Reduced Flash`, `Reduced Distortion`).
