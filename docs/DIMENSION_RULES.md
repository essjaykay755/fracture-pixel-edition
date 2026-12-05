# DIMENSION RULES — Dual-Reality Gameplay & Causality Specification

## 1. Fundamental Model
Aetheris exists simultaneously as two parallel realities sharing a single physical coordinate space `(x, y)` inside each room:

- **Reality 0 — THE VERDANT (`VERDANT`):** Flourishing nature, intact stone/sandstone architecture, golden sunlight, living vines, flowing water, powered solar-clockwork mechanisms, organic creatures.
- **Reality 1 — THE HOLLOW (`HOLLOW`):** Fractured collapse, broken bridges, petrified trees, drifting ash, cold rain & lightning, drained/corrupted waterways, dimensional crystals, exposed inner machinery, unstable corrupted entities.

Both worlds are **parallel realities**, NOT a naive linear past/future timeline. Structural differences are intentionally authored per room to create traversal opportunities, combat depth, and spatial puzzles.

---

## 2. Safe Fracture Shift Collision Algorithm

When the player triggers **Fracture Shift** (default: `Q` / `Shift` / `K`):

1. **Cooldown & Input Check:** Minimum shift cooldown is `0.18s` (responsive for mid-air alternating-platform combos, prevents accidental double-tap stutter). Shifting is allowed while grounded, jumping, falling, wall-sliding, or attacking (cancels recovery frames cleanly).
2. **Destination Footprint Query:**
   - Compute player AABB (`width = 10px`, `height = 24px`) at current `(x, y)` in the destination reality's collision grid + solid dynamic objects (closed doors, linked blocks, active platforms).
   - Special rule for **Anchored Objects** (via Reality Anchor): anchored objects remain solid/active in BOTH realities for their anchor duration.
   - Special rule for **Water**: shifting into water is ALWAYS allowed (triggers splash and swim/buoyancy physics).
   - Special rule for **Hazards (Spikes/Void)**: shifting directly onto spikes is allowed (player's choice, takes hazard damage & respawns at last safe floor) — NEVER silently teleported through walls.
3. **Deterministic Bounded Nudge Solver:**
   - If destination AABB has zero overlap with solids -> **COMMIT IMMEDIATELY** with velocity `(vx, vy)` preserved 100%.
   - If destination AABB overlaps solid geometry:
     - Test bounded candidate offsets in strict deterministic order:
       1. Upward ledge snap: `dy ∈ [-2, -4, -6, -8, -10, -12]` (prevents feet clipping slightly into a slightly higher floor in the other reality).
       2. Downward ceiling clear: `dy ∈ [+2, +4, +6, +8]` (head brushing ceiling arch).
       3. Horizontal wall edge clear: `dx ∈ [-2, +2, -4, +4, -6, +6, -8, +8, -10, +10]`.
       4. Diagonal corner clear: `(±4, -4), (±6, -6), (±8, -8)`.
     - Verify the winning candidate has unobstructed line-of-sight from original center (no jumping across an entire solid wall!).
     - If valid -> apply nudge, commit shift, preserve safe velocity components (zero velocity component pointing into newly adjacent surface).
4. **Unsafe Shift Rejection:**
   - If all bounded offsets remain blocked by solid geometry:
     - **REJECT SHIFT** cleanly.
     - Trigger brief `0.25s` **Clash Preview**: renders a crisp crimson-violet wireframe silhouette of the blocking alternate-world terrain right around the player so the player immediately understands *why* they couldn't shift there!
     - Emit spark burst + muted resonant thud SFX.
     - Do not consume cooldown.
5. **Collision-Visual Sync:**
   - The player's collision reality switches immediately at `t = 0` of the Fracture Wave (`radius >= 28px` at frame 1 so the player's own immediate space has already transformed visually on the very first frame!). The wave expands across the full screen over `460ms` (or `220ms` when Reduced Distortion is enabled).

---

## 3. Five Dimensional Abilities

| # | Ability | Key (Default) | Unlocked In | Core Function & Mechanical Rules |
|---|---|---|---|---|
| 1 | **Fracture Shift** | `Shift` / `Q` / `K` | Region I (Forgotten Observatory — Room 1/2 Altar, < 30s in) | Switch full reality between Verdant and Hollow with Fracture Wave, preserving momentum if destination is safe. |
| 2 | **Echo Sight** | `E` / `Tab` / `I` | Region II (Living Canopy — Whispering Hollow Shrine) | Hold or toggle (`4.5s` burst or holdable) to project a `140px`-radius distorted dimensional lens around The Drifter revealing alternate-reality platforms, hidden cracks, Echo-only Phantom enemies, and linked mechanism glyphs without shifting. Can even strike Echo Phantoms while revealed! |
| 3 | **Phase Dash** | `L` / `C` / `Right-Click` | Region III (Sunken Aqueduct — Drained Cistern Shrine) | Rapid `180ms` horizontal dash (`340 px/s`, `0.55s` cooldown, resets on ground or wall-jump/pogo). Passes cleanly through **Dimensional Barrier Gates** (shimmering violet-cyan rift walls) and grants `140ms` combat i-frames with glowing rift afterimages. |
| 4 | **Reality Anchor** | `R` / `U` | Region IV (City of Echoes — Clockwork Spire Shrine) | Projects a resonant tether onto the nearest `anchorable` object within `120px` (marked with a glowing golden-cyan octagram glyph). For `7.0s`, that platform, energy conduit, or barrier **persists across Reality Shifts** in both worlds simultaneously, surrounded by animated anchor runes and a visible circular timer ring. Only 1 object anchored at a time (deterministic — no uncontrolled puzzle states!). |
| 5 | **Convergence** | `F` / `O` | Region V (Fracture Core — Convergence Sanctum Shrine) | Opens a `155px`-radius **Convergence Field** centered on The Drifter (or cast position) for `6.5s` (`10s` cooldown, refreshed by hitting Fractured Architect crystals). Inside the field, BOTH realities physically coexist under deterministic rules below. |

### Deterministic Geometry Resolution Inside Convergence
1. **Solid Platforms:** Walkable surfaces from BOTH realities are active (union of support surfaces; non-overlapping ledges allow stepping from a Verdant bridge directly onto a Hollow floating pillar without shifting!).
2. **Passage Protection:** If a wall exists in only ONE reality while empty in the other, **only floor/platform top-surfaces** from the inactive reality materialize as one-way support surfaces — vertical walls from the inactive reality stay permeable ghost-stone so Convergence NEVER traps the player inside a wall!
3. **Mechanisms & Bosses:** Mechanisms from both realities can be triggered simultaneously; **The Fractured Architect's** Phase III dimensional core is exposed ONLY while touched by Convergence!

---

## 4. Explicit Cross-Reality Causality System (`CrossLink`)

Every causal connection between Verdant and Hollow is explicitly declared in a `CrossLink` table inside `src/game/state.js` — zero ad-hoc hidden booleans. Every linked object renders a matching glowing **Aetheris Glyph Sigil** (Diamond, Wave, Sun, Pillar, Crown) so the player visually learns cause and effect without text tutorials.

| Causality Class | Action in Source Reality | Deterministic Effect in Alternate Reality | Visual Signifier |
|---|---|---|---|
| **1. Astral Conduit (`POWER`)** | Activate/strike intact Solar Conduit in **Verdant** | Powers dormant lift, moving platform, or bridge-field in **Hollow** | Matching amber-cyan energy conduit lines + glyph |
| **2. Sluice Valve (`WATER`)** | Strike/turn Waterwheel Sluice in **Verdant** | Raises or drains linked reservoir water level in **Hollow** (exposing drained tunnels or floating buoyant timber platforms) | Flowing water ripple pulse + Wave glyph |
| **3. Corruption Purge (`PURGE`)** | Destroy glowing Corrupted Tendril Cluster in **Hollow** | Withers choking thorny vines blocking a door/statue/alcove in **Verdant** | Crimson-violet shatter beam + emerald bloom in Verdant |
| **4. Linked Runestone (`PUSH_BLOCK`)** | Push/strike a heavy Runestone Block along rails in **either reality** | Its counterpart Runestone Block slides to the exact same `x` coordinate in the **other reality** (clamped safely if obstructed) | Tethered floating crystal core inside both blocks |
| **5. Resonator Alignment (`ALIGN`)** | Rotate Ancient Astrolabe/Statue prism in **Verdant** and counterpart in **Hollow** | When both realities' prisms match the target angle, opens Dual-Reality Gateway Seal | Twin angular light beams converging on doorway seal |
| **6. Anchored Bridge/Core (`ANCHOR`)** | Cast **Reality Anchor** on a designated anchorable platform or energy orb | Preserves that platform's collision or orb's power field after shifting into the opposite reality for `7.0s` | Rotating golden-violet octagram tether + countdown arc |

---

## 5. Inactive Reality Simulation Policy
- **Persistent State (`100%` synced):** All `CrossLink` flags, doors, switches, water levels, destroyed corruption tendrils, linked block positions, defeated bosses, collected health shards, activated checkpoints, and discovered murals persist permanently across shifts and saves.
- **Dynamic Timers (`10 Hz` lightweight tick):** Moving platform phase clocks advance continuously on global world time `worldTime` so their positions stay smooth, predictable, and deterministic across shifts (never jumping randomly).
- **Inactive Enemies:** Enemies native only to the inactive reality pause movement while out of phase and retain their HP and alert state (preventing cheap off-screen hits on re-entry; brief `0.35s` materialization telegraph when shifting near an enemy!). Reality-linked bosses and Phase Weavers actively persist across shifts!
