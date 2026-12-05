# QA REPORT — FRACTURE: Between Two Worlds

## 1. Automated Verification Suite (`scripts/test-verify.mjs`)
All 7 automated suites pass deterministically:

| # | Test Suite | Status | Notes |
|---|---|---|---|
| 1 | Procedural 1024×1024 Diffuse + Emissive Atlas Synthesis | **PASS** | Synthesizes in ~41 ms; `usedHeight = 382/1024`; `105,004` diffuse px, `23,064` emissive px; all sprites & font glyphs present |
| 2 | 16-Room World Graph Topology & BFS Reachability | **PASS** | All 16 rooms across 5 regions exist, have valid exits, and are 100% reachable from `obs_1` |
| 3 | Dual-Reality Structural Difference Audit | **PASS** | >=14 rooms exhibit structural terrain/mechanism geometry changes between Verdant & Hollow |
| 4 | Progression Items & Boss Placement Audit | **PASS** | All 5 Ability Shrines, Resonance Fragments, 4 Health Shards, and Final Loom Crown verified |
| 5 | Safe Fracture Shift Collision Edge-Case Matrix | **PASS** | Open air (0 nudge), floor graze (bounded upward snap), deep solid wall (rejected cleanly, never trapped!), Phase Dash barrier pass-through, Convergence safe one-way support union |
| 6 | Cross-Link Causality Matrix | **PASS** | `obs_bridge_power`, `can_tendrils_purged`, `cit_resonators_aligned`, `core_seal_open` verified |
| 7 | Self-Contained Production Build (`dist/fracture.html`) | **PASS** | 34 modules (~372 KB), zero external `<script src>`, zero `references/` paths, valid JS syntax |

## 2. Live Browser Playtesting Matrix (`1280×720` Chromium WebGL 2)

| Area | Tested Scenario | Result | Evidence |
|---|---|---|---|
| Boot & Title | Split-Reality Observatory Title Screen + Dual Crest + Menu | **PASS** | Live verified Round 1 & Round 2 (`0` console errors) |
| Save / Continue | Checkpoint save persists into `CONTINUE JOURNEY` on reload | **PASS** | Verified in `dist/fracture.html` & Round 2 Title Screen |
| Movement & Combat | WASD (`KeyD`), Arrow keys, Jump (`Space`), 3-hit Blade (`KeyJ`), Phase Dash (`KeyC`) | **PASS** | Verified live movement, jump arcs, crescent blade smears |
| Fracture Shift & Wave | Radial pixel-cluster Fracture Wave + exact-camera Verdant <-> Hollow transform | **PASS** | Captured mid-wave (`step_14_shot_1_shot_03_wave_1.png`) & exact matched Hollow (`r2_03_obs_hollow.png`) |
| Safe Shift Edge Cases | Shifting next to/against solid masonry obstacle | **PASS** | Deterministic nudge/rejection, zero wall-trapping or crashes |
| Room Transitions | Exiting `obs_1` right -> entering `obs_2` (`ASTROLABE BRIDGE`) + F9 teleporter across all regions | **PASS** | Smooth room load & camera boundary snap |
| World Map | Open (`M`), cycle Dual/Verdant/Hollow view (`Q`), close (`M`) | **PASS** | Fixed same-frame toggle bug in Round 2; verified open/toggle/close |
| Boss Encounters | Boss 1 (`THE TWIN SENTINEL` in `aqu_3`) & Final Boss (`THE FRACTURED ARCHITECT` + Convergence `[F]` in `cor_3`) | **PASS** | Verified live rendering, boss HP bars, projectiles, Convergence aura |
| Production Bundle | `http://127.0.0.1:4173/dist/fracture.html` standalone load | **PASS** | HTTP 200, visible WebGL 2 canvas, `0` console errors |

## 3. Items Not Directly Automated in Headless Browser
- **Full 30–45 minute start-to-credits manual human playthrough & subjective Web Audio speaker balance:** Audio graph synthesis (`AudioContext` unlock, dual-bus crossfade, and procedural SFX triggers) executes cleanly without errors, while final speaker loudness balance should be adjusted using the in-game Master/Music/SFX volume sliders to taste.
