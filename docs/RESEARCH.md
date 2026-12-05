# RESEARCH — FRACTURE: Between Two Worlds

## 1. Gameplay & Design Research (Reference Synthesis)

We studied eleven landmark indie games to extract transferable structural principles — never copying assets, layouts, characters, or IP — and synthesized them into actionable engineering and design decisions for **FRACTURE**.

| Reference Game | Core Principle Studied | Actionable Decision for FRACTURE |
|---|---|---|
| **The Messenger** | Seamless temporal/world shifting with unified spatial layout & synchronized dual-layer soundtrack. | Share exact room coordinate grids (`16×16` tiles, `640×360` viewport) and shared architectural anchors (columns, arches, bridges, shrines) between Verdant and Hollow; keep camera continuous across shifts; run dual synchronized Web Audio beds that crossfade in sync with the Fracture Wave. |
| **Axiom Verge 2** | Parallel-world exploration where one world exposes routes blocked in the other, making world-switching a navigation puzzle rather than a combat gimmick. | Build rooms where traversal requires reading *negative space* across worlds (collapsed wall in Hollow -> intact machinery room in Verdant; living vine shaft in Verdant -> exposed masonry ledge in Hollow). |
| **Guacamelee!** | Dimension-dependent combat & platforming where enemies exist in one realm or shift vulnerability across realms, plus safe shift collision rules. | Design paired & phase-shifted enemies (armored bronze Verdant constructs vs exposed-core Hollow husks; Echo-only phantoms), plus deterministic safe-shift validation so players never clip into walls mid-jump. |
| **Hollow Knight** | Interconnected looping Metroidvania topology, atmospheric environmental storytelling, crisp combat telegraphing, pogo-strikes, hit-stop, and restrained minimalist HUD. | Interconnect 5 distinct regions via 16 handcrafted rooms with unlockable shortcuts looping back to the Forgotten Observatory hub; tell Aetheris's fall through architectural contrast, murals, inscriptions, and ghost echoes; include 45–65ms combat hit-stop and downward aerial pogo strikes. |
| **Celeste** | Ultra-responsive platforming feel: coyote time, jump buffering, apex hang-time gravity reduction, variable jump cut, forgiving wall-jump proximity, subtle landing squash/dust. | Implement exact tuned feel constants: `100ms` coyote time, `100ms` jump buffer, `0.52×` gravity near jump apex (`|vy| < 38 px/s`), `0.45×` upward velocity cut on jump release, `3px` wall-jump forgiveness margin, `110ms` wall-jump horizontal lockout. |
| **Dead Cells** | Weighty, legible character animation with clear anticipation/active/recovery frames, directional slash arcs, crisp knockback/stagger, and dynamic lighting on pixel art. | Author keyframed procedural pixel poses for The Drifter with distinct wind-up, crisp 3-hit directional dimensional blade smears, hit-flash, directional spark bursts, and real-time 2D pixel-quantized lighting + normal-shaded surfaces. |
| **Hyper Light Drifter** | Wordless environmental storytelling, breathtaking wide vista compositions, restrained glowing color focal points against atmospheric backdrops, and expressive scarf/cloak silhouette. | Frame cliffside and observatory overlooks with subtle camera look-ahead/zoom reveals; pair warm sandstone/emerald/amber (Verdant) with charcoal/indigo/cyan/crimson-violet (Hollow); animate The Drifter's weathered cloak & trailing scarf with Verlet cloth physics. |
| **Rain World** | Living atmospheric ecosystems that continue moving even when the player stands still — wind, dangling flora, ambient fauna, rain, lightning, and micro-details. | Run seeded ambient ecosystems per reality: swaying grass/vines, falling sunlit leaves, fireflies, distant birds, rippling water reflections in Verdant; drifting ash, crackling dimensional tears, slanted rain, distant storm lightning, and floating stone fragments in Hollow. |
| **Noita** | Pixel-level material identity where stone, wood, moss, water, crystal, ash, and corruption have unmistakable texture grain, lighting response, and surface behavior. | Build a 12-material procedural synthesis engine generating paired diffuse, emissive, and material-attribute atlases with ordered Bayer dithering, selective outlining, surface-dependent footsteps, and dynamic fluid/crystal shaders. |
| **Owlboy** | Dense, painterly high-resolution pixel art (`640×360`) with deep multi-layer parallax, architectural richness, foliage canopies, and soft directional sunlight shafts. | Target logical `640×360` (`40×22.5` tiles at `16px`) with integer scaling, 8 distinct depth layers (sky, distant mountains, far ruins, mid architecture, playable terrain, props/water, entities, foreground framing), and volumetric light shafts. |
| **Blasphemous** | Monumental architectural framing, dramatic silhouettes, readable foreground/background value separation, and reverent dark-fantasy atmosphere. | Enforce clear luminance/saturation value separation: lower-contrast atmospheric backgrounds, crisp high-contrast walkable ledges with top-edge highlights, and unmistakable monumental landmarks (Observatory Dome, Canopy Great-Tree, Aqueduct Arches, Echo Spire, Fracture Loom). |

### Key Onboarding & Metroidvania Principles Adopted
- **Zero-Popup Diegetic Onboarding:** The player wakes inside the Forgotten Observatory in the Verdant, experiences immediate movement and an architectural vista within 10 seconds, encounters an unstable Rift Altar within 25 seconds that grants **Fracture Shift**, and watches the entire observatory collapse into the Hollow around them.
- **No Softlocks by Construction:** Every puzzle state has deterministic reset or reversible causality, every room exit is validated by an automated graph-reachability test per ability set, and unsafe Fracture Shifts are rejected safely with clear audiovisual feedback.
- **Playable Scope Over Bloat:** 16 tightly curated, visually dense rooms across 5 regions (~30–45 min complete playthrough) with 5 abilities, 8 enemy archetypes, 2 multi-phase bosses, 6 cross-reality puzzle classes, discoverable health shards & lore murals, world map, and a complete narrative finale.

---

## 2. Technical Research & Engineering Decisions

### 2.1 Native WebGL 2 Multi-Pass Pixel Rendering Pipeline
- **Logical Resolution:** `640 × 360` rendered into offscreen `RGBA8` framebuffers with `gl.NEAREST` filtering, presented to the viewport via crisp integer scaling (with clean aspect-fit letterbox fallback when viewport < 2× or non-integer).
- **Zero External Libraries:** Pure ES Module JavaScript + raw WebGL 2 (`#version 300 es` GLSL) + Web Audio API.
- **Conditional Dual-World Rendering (Performance Win):**
  - Outside active transitions (`transitionProgress ∈ (0, 1)`), Echo Sight (`echoActive`), Convergence (`convergenceActive`), Fracture Core unstable seams, or the split-screen Title Screen, the engine renders **only the active reality's FBO**.
  - During Fracture Wave, Echo Sight, or Convergence, both `verdantFBO` and `hollowFBO` (plus their emissive/light passes) render in a single frame and composite in the Fracture Wave post-process shader.
  - Inactive reality simulation runs at reduced frequency (`10 Hz` for persistent mechanisms/timers; suspended for distant decorative particles/inactive enemies) while preserving 100% deterministic puzzle/mechanism state.

### 2.2 GPU-Accelerated 2D Dynamic Lighting & Pixel-Quantized Shadows (JFA-SDF)
- **Research Finding:** Jump Flood Algorithm (JFA) computes an exact screen-space 2D Euclidean Distance Field in `O(log N)` passes (`9` passes for `320 × 180`), enabling smooth or hard raymarched shadows from up to 24 simultaneous dynamic point lights + directional sunlight/storm-light in < 0.5ms on desktop WebGL 2.
- **Universal WebGL 2 Compatibility Solution (No Float-FBO Risk):**
  - Run the occluder mask & JFA at `320 × 180` (half-res of `640 × 360`, so every shadow texel is a crisp `2×2` pixel block — authentic pixel-art shadow granularity!).
  - Encode exact seed coordinates `(x, y)` inside standard `RGBA8` textures (`R = x mod 256`, `G = floor(x / 256)`, `B = y`, `A = 255` for valid seed / `0` for empty). This requires **zero WebGL extensions** (`EXT_color_buffer_float` not needed) and runs identically on discrete GPUs, integrated graphics, ANGLE, and software WebGL!
- **Pixel-Art Aesthetic Integrity:**
  - Snap all light positions and camera origins to integer logical pixels to prevent sub-pixel shadow swimming.
  - Quantize light falloff using a **4×4 Bayer ordered dithering matrix** in GLSL (`6–8` discrete tonal bands) so shadows and light radii blend like handcrafted pixel art rather than muddy smooth gradients.
  - Add additive emissive glow (crystals, torches, dimensional rifts, player arm-device) and subtle masked pixel-bloom + diagonal atmospheric light shafts (sunbeams in Verdant, rift/lightning shafts in Hollow).

### 2.3 Signature Effect — The Fracture Wave GLSL Shader
- Propagates radially outward from the player's screen-space coordinate `(u_origin)` over `460ms` (tunable via accessibility settings) with a slight velocity-biased teardrop distortion and fast ease-out-quart expansion so the player sees their immediate landing zone transform in `< 120ms`.
- **Wavefront Anatomy:**
  1. **Organic Pixel-Quantized Frontier:** Radius modulated by low-frequency angular harmonics + pixel-snapped cellular/value noise (`4px` cluster blocks) so the wave tears reality apart in jagged pixel clusters rather than a sterile circle.
  2. **Pixel-Cluster Displacement Band:** Within `±28px` of the wave boundary, sample coordinates displace into quantized `2px–4px` blocks along the wavefront tangent and radial shatter vector, visually tearing masonry and foliage into pixel fragments before reassembling them as the alternate reality!
  3. **Geometry-Difference Edge Energy:** Computes `length(colorA - colorB)` across the boundary; pixels where the two worlds differ structurally ignite with luminous amber-gold (shifting to Verdant) or electric cyan-violet (shifting to Hollow) crackle, accompanied by GPU/pooled pixel-cluster particle bursts spawned at actual tile-difference coordinates!
  4. **Dimensional Afterimage & Audio Sync:** Brief `180ms` ghost silhouette trails at the player's shift point; Web Audio dual-soundscape crossfade + resonant filter sweep + crystalline tear transient synchronized directly to `transitionProgress`.

### 2.4 Procedural Pixel-Art Generation & Material Atlas Architecture
- **No Flat Primitives, No Blur-Pixelation:** Every tile, architectural piece, tree trunk, foliage cluster, gear, water frame, crystal, statue, character limb, and enemy part is rasterized directly into `Uint8ClampedArray` pixel buffers at 1:1 logical pixels using:
  - Deterministic seeded PRNG (`Mulberry32`) + tileable 2D value/Worley noise.
  - Curated 5-ramp per-material palettes (shadow, deep mid, base, sunlit mid, specular highlight) with hue-shifting (cool shadows, warm highlights in Verdant; deep indigo shadows, cold cyan/lavender rim highlights in Hollow).
  - **Selective Outlining (Sel-Out):** Dark interior silhouette edges tinted by material hue, brighter top-facing edge bevels for instant platforming readability.
  - **Ordered Bayer 4×4 Dithering** for texture transitions (moss creeping over stone, ash settling on cracked bricks, crystalline veins in petrified bark).
  - **Paired Emissive Atlas:** Identical UV layout storing emissive intensity/color so glowing runes, windows, crystals, fireflies, and dimensional tears shine independently through the lighting pass!

### 2.5 Fixed-Timestep Swept Physics & Safe Reality Shifting
- Fixed simulation timestep `FIXED_DT = 1 / 60`, frame delta clamped to `0.05s` to prevent tunneling on tab switches.
- Axis-separated swept AABB resolution against active reality's tile collision grid (`16×16` tiles: empty, solid, one-way platform, climbable vine/ladder, hazard/spikes, water, dimensional barrier, anchorable tile) + dynamic moving platforms/doors/blocks.
- **Deterministic Shift Validation:**
  1. Query destination reality collision footprint at player's AABB.
  2. If clear -> commit immediately, preserving `(vx, vy)`.
  3. If overlapping -> run deterministic spiral nudge search bounded to `±10px X`, `±12px Y` (priority: upward snap onto ledge, then lateral push out of wall edge, never crossing >1 tile thickness).
  4. If a safe nudge succeeds -> shift cleanly with smooth sub-frame visual offset.
  5. If solidly embedded -> reject shift, emit red/violet rift-rejection sparks + ghost outline of the blocking alternate geometry + dissonant pulse audio, refund cooldown immediately.

### 2.6 Procedural Web Audio Architecture
- Built directly on `AudioContext` (lazy-initialized/resumed on first user gesture).
- **Master Graph:** `VerdantBus` + `HollowBus` -> `CrossfadeGain` -> `FractureFilter (Biquad)` -> `MasterLimiter/Compressor` -> `Destination`; parallel `SFXBus` -> `MasterGain`.
- **Dual Generative Music:** Shared 84 BPM harmonic clock (`D Lydian` warm arpeggios, soft marimba/harp FM plucks, warm pad in Verdant; `D Dorian/Phrygian` detuned glass chimes, deep bowed sub-bass drone, hollow wind resonance in Hollow) so shifting dimensions keeps musical tempo & harmonic root locked while completely transforming timbre and mood!
- **Procedural Foley & SFX:** Filtered noise bursts for footsteps differentiated by surface material (stone click, wood thud, moss brush, water splash, ash crunch, crystal chime); pitch-enveloped triangle/saw + bandpass sweeps for blade slashes, Phase Dash, Fracture Wave tear, enemy telegraphs, and ability unlocks.
