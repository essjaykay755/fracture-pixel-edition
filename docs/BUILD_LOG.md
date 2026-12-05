# BUILD LOG — FRACTURE: Between Two Worlds

## Round 0 — Research & Visual Reference Locking
- Synthesized gameplay & technical lessons from 11 landmark indie games (`docs/RESEARCH.md`) into concrete engine, physics, causality, and world-design specifications (`ENGINE_ARCHITECTURE.md`, `DIMENSION_RULES.md`, `WORLD_DESIGN.md`, `GAMEPLAY_DESIGN.md`).
- Generated and inspected 6 cohesive visual references (`references/ref_01_observatory_verdant.jpg`, `ref_01_observatory_hollow.jpg`, `ref_02_drifter_sheet.jpg`, `ref_03_fracture_wave.jpg`, `ref_04_enemies_bosses.jpg`, `ref_05_regions_pairs.jpg`) strictly as design-time truth (`docs/REFERENCE_INDEX.md`, `docs/ART_DIRECTION.md`). Verified zero runtime reference assets are bundled.

## Build Round 1 — Core Engine, World, Gameplay & Live Browser Playtest #1
- Implemented native WebGL 2 multi-pass renderer (`src/engine/webgl/`), 12-material procedural pixel-art synthesis & runtime 1024×1024 paired Diffuse+Emissive atlas (`src/art/`), articulated Drifter rig + Verlet dual-ribbon scarf, 8 enemy state machines, 2 multi-phase bosses, 16 interconnected dual-reality rooms across 5 regions, 6 Cross-Link causality mechanisms, Web Audio dual-reality generative soundtrack + foley SFX, World Map, Title/Settings/Ending UI, F9 Dev Overlay, and self-contained single-HTML bundler (`scripts/build.mjs` -> `dist/fracture.html`).
- Passed 7/7 automated checks in `scripts/test-verify.mjs` (atlas synthesized in 38.7 ms, all 16 rooms reachable, shift safety & causality matrix passing).
- Ran live browser playtesting at `1280×720` capturing 10 screenshots across Title, Observatory (Verdant/Hollow/Mid-Fracture-Wave), Aqueduct Split, Boss 1, City, Final Boss + Convergence, and `dist/fracture.html`.

### Critic Audit #1 — Concrete Issues Diagnosed from Rendered Screenshots & Playtest
1. **World Map Same-Frame Toggle Bug:** Pressing `M` toggled `worldMap.open = true` and immediately called `worldMap.update(input)` on the same tick, closing it instantaneously.
2. **Missing Bitmap Font Glyphs:** `&`, `_`, `<`, `>`, `|` and em-dash `—` rendered as blank spaces in menus, prompts, and banners.
3. **Room 1 HUD Overlap:** Bottom-center onboarding hint overlapped unlocked `[R]` / `[F]` ability slots once all abilities were unlocked.
4. **Floating Colonnade Columns:** Background architectural columns terminated at `h=96` mid-air instead of anchoring down to the room floor.
5. **Repetitive Hollow Cracks & Diagonal Water Tiling:** Every `h_brick_mid` tile had a vertical cyan crack, creating visual striping; water shimmer had diagonal tiling seams.
6. **Boss Emissive Overexposure & Boxy Proportions:** High emissive/bloom (`0.72` / `0.42`) clipped Twin Sentinel's Hollow core and Fractured Architect's right wing to flat white.
7. **Dark Hollow Sky Contrast:** Hollow sky horizon was too dark relative to locked `REF-01H` lavender-indigo atmospheric haze.
8. **Title Screen Subtitle Contrast:** Rotating golden Astrolabe behind `BETWEEN TWO WORLDS` reduced text readability.
9. **GPU Fragment Bottleneck (`20–26 FPS` in headless Chromium):** 9-pass `320×180` JFA running every frame even when the camera was stationary.
10. **Keyboard Fallback Hardening:** Added normalized `e.key` fallback alongside `e.code` in `InputManager`.

## Build Round 2 — Visual Overhaul, Bug Fixes, 4×+ GPU Optimization & Verification #2
- Fixed all 10 findings from Critic Audit #1:
  - Fixed World Map input sequencing + added full-screen translucent scrim behind the World Map modal so HUD edges never peek underneath.
  - Added crisp 5×7 glyphs for `&`, `_`, `<`, `>`, `|` and normalized em-dashes to `-`.
  - Extended all colonnades cleanly to the floor using repeatable `prop_column_shaft_v/h` segments.
  - Reduced Hollow masonry cracks to ~12% organic frequency and rebuilt water into seamless horizontal shimmering pools.
  - Re-sculpted **The Twin Sentinel** (curved horns, tapered greaves, curved pauldrons, faceted non-clipped core) and **The Fractured Architect** (flowing golden scholarly robes, crisp dark-outlined crimson/cyan crystal wings) and balanced `LIGHTING_FS` emissive/bloom (`0.44` / `0.24`).
  - Lifted Hollow sky/mountain palettes across all 5 regions to match `REF-01H` and `REF-05`.
  - Upgraded lighting to quarter-res `160×90` 7-pass JFA-SDF + per-reality static-camera/door SDF caching and capped active lights to 12.
- **Verified Live Results (Round 2):**
  - **0 console errors** on both `http://127.0.0.1:4173/` and `http://127.0.0.1:4173/dist/fracture.html`.
  - **Frame Rate jumped 4×–6×:** from `20–26 FPS (39–49ms)` -> **`83–165 FPS (6.1–12.4ms)`**, draw calls dropped from `14–27` -> **`4–7`**!
  - Verified `KeyD` (WASD), `ArrowRight`, Jump, Blade Slash, Fracture Shift, World Map (`M` open/toggle/close), Side-by-Side Split, Twin Sentinel, Fractured Architect, and `dist/fracture.html`.
