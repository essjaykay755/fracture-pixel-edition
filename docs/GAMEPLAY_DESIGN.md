# GAMEPLAY DESIGN — Movement, Combat, Enemies, Bosses & UI

## 1. Movement & Physics Tuning (`60 Hz` Fixed Timestep)
All units in logical pixels (`1 tile = 16 px`, player hitbox = `10 × 24 px`, visual sprite = `32 × 36 px` centered on feet).

| Parameter | Value | Rationale |
|---|---|---|
| Max Run Speed | `138 px/s` | Crisp exploration pace across `640px` screen (~4.6s screen traverse) |
| Ground Acceleration | `1350 px/s²` | Snappy near-instant start (~0.10s to full speed) with subtle weighted run-start pose |
| Ground Deceleration | `1550 px/s²` | Crisp stopping precision with micro dust puff |
| Air Acceleration / Decel | `980 / 720 px/s²` | High air control for mid-air Fracture Shift corrections |
| Gravity (Normal / Fall) | `690 / 880 px/s²` | Heavier descent than ascent for snappy, non-floaty arcs |
| Apex Gravity Multiplier | `0.52×` when `|vy| < 42 px/s` & jump held | Celeste-style apex hang-time for mid-air shift precision |
| Jump Velocity | `-272 px/s` | Reaches ~`54 px` (~3.4 tiles) height at full hold |
| Variable Jump Cut | `vy *= 0.45` on early release | Tight short-hop control (`~22 px`) |
| Max Fall Speed | `340 px/s` | Readable terminal fall speed |
| Coyote Time | `0.105 s` (~6 frames) | Forgiving ledge jumps without feeling floaty |
| Jump Buffer | `0.110 s` (~6.5 frames) | Instant jump execution on touchdown |
| Wall Slide Max Speed | `58 px/s` | Controlled vertical descent with scrape sparks/dust |
| Wall Jump Impulse | `vx = ±158 px/s, vy = -256 px/s` | Clean outward arc, `0.11s` steering lockout, `3px` proximity grace |
| Phase Dash Speed / Dur | `340 px/s` for `0.175 s` (~60px) | Crosses 3.5-tile gaps & barrier gates; `0.52s` cooldown (resets on land/pogo) |
| Vine Climb Speed | `78 px/s` | Smooth vertical climb in Verdant; jump or shift cleanly off vines |
| Water Physics | `0.48×` gravity, `95 px/s` swim, jump out boost `-245 px/s` | Responsive buoyant water traversal in Sunken Aqueduct |

---

## 2. Combat System — The Dimensional Blade
- **3-Hit Ground Combo (`J` / `Z` / `Left-Click`):**
  - Swing 1 (Horizontal forehand): `50ms` wind-up, `90ms` active hitbox (`28×20px`), `110ms` recovery (`10 dmg`).
  - Swing 2 (Horizontal backhand): `45ms` wind-up, `90ms` active, `120ms` recovery (`12 dmg`).
  - Swing 3 (Heavy dimensional cleave): `80ms` wind-up, `110ms` active (`36×24px`), `170ms` recovery (`18 dmg`, extra stagger + sparks).
- **Directional Attacks:**
  - **Up-Slash** (`Up + Attack`): strikes overhead flyers/wisps.
  - **Down-Air Pogo** (`Down + Attack` while airborne): striking an enemy, Hollow crystal, or boss orb bounces The Drifter upward (`vy = -245 px/s`) and refreshes Phase Dash!
- **Combat Juice:**
  - `50ms` hit-stop on standard hits, `75ms` on finisher/crit/boss stagger.
  - `2–4px` directional impulse shake (disabled or halved under Reduced Shake).
  - Crisp pixel blade-arc smear colored warm amber-white (Verdant) or electric cyan-violet (Hollow).
  - Player starts with **5 Health Shards** (expandable up to **9** via 4 hidden Health Shards across the regions), `1.0s` post-hit i-frames, knockback impulse, and full restore at any Resonance Shrine checkpoint.

---

## 3. Enemy Roster & AI State Machines (8 Distinct Archetypes)

All enemies use explicit state machines (`PATROL / IDLE -> ALERT / TELEGRAPH -> ATTACK -> RECOVER -> STAGGER -> DEAD`) with unmistakable `350–550ms` attack telegraphs (glowing charge ring + pose recoil + audio cue).

| # | Enemy | Reality | Behavior & Reality-Switch Exploitation |
|---|---|---|---|
| 1 | **Moss Strider** | Verdant | Grounded armored forest beetle; patrols ledges, curls and charges after telegraph. Shifting to Hollow turns it into dormant petrified shell or lets you flank behind it. |
| 2 | **Ash Stalker** | Hollow | Fast four-legged corrupted counterpart to Moss Strider; leaps in erratic arcs with crimson-violet claws. High damage, low HP; pogo-able! |
| 3 | **Grove Sentinel** | Verdant | Tall bronze-and-stone mechanical guardian with front energy shield (blocks frontal melee in Verdant!). **Counterplay:** Shift to Hollow where its counterpart is the **Shattered Husk** with cracked open core! |
| 4 | **Shattered Husk** | Hollow | Fractured reality-paired twin of Grove Sentinel (shares HP pool!); shield is broken so core is vulnerable, fires slow aimed rift bolts. |
| 5 | **Amber Wasp** | Verdant | Hovering territorial insect; weaves sine-pattern patrol, dives straight after golden wing-buzz telegraph. |
| 6 | **Rift Wisp** | Hollow | Floating crystalline orb; teleports short distances along pixel sparks, fires 3-bolt radial volley after glowing telegraph. |
| 7 | **Echo Phantom** | Hollow / Echo | Semi-intangible stalker that is **invisible & invulnerable** until revealed with **Echo Sight** (or Convergence); once revealed, shatters in 2 clean strikes! |
| 8 | **Phase Weaver** | Dual-Linked | Elite City/Core knight that actively **Fracture Shifts with the player** after a `0.6s` delay, creating thrilling cross-reality duels! Vulnerable right after completing its own shift. |

---

## 4. Boss Encounters

### Boss 1 — THE TWIN SENTINEL (Region III: Sentinel Vault)
- **Concept:** A colossal ancient guardian of Aetheris existing simultaneously in both realities with a **shared HP bar (`240 HP`)** and **two completely distinct forms**:
  - **Verdant Form (Solar Automaton):** Intact gilded stone-and-bronze armor (`50%` melee damage reduction except during post-slam vent openings). Attacks: Sweeping Bronze Halberd (jumpable), Solar Ground Slam (sends golden shockwaves along the intact Verdant central floor), Overhead Shield Guard.
  - **Hollow Form (Fractured Core):** Armor shattered into hovering orbital shards exposing its blazing violet-cyan reactor (`1.5×` melee damage!). Attacks: Rift Laser Sweep (use Hollow elevated outer platforms or shift to Verdant floor), Dimensional Shard Barrage, Teleporting Rift Lunge.
- **Tactical Loop:** When Sentinel raises its impenetrable Verdant shield or floods the floor with golden shockwaves, shift to Hollow to punish its exposed core on the split ledges; when Hollow charges its wide arena laser, shift back to Verdant where solid stone pillars block the beam!
- **Phase 2 (< 50% HP):** Sentinel forces a telegraphed Arena Fracture Shift every 14 seconds and accelerates combos.

### Final Boss — THE FRACTURED ARCHITECT (Region V: The Fractured Loom)
- **Concept:** Towering levitating figure cloaked in astronomical rings and fractured reality shards, anchored to the massive spinning Loom centerpiece (`380 HP` across 3 distinct phases + Finale Sequence).
- **Phase I (Dual Realms, 100%–66% HP):** Alternates between Verdant Astral Orbs (golden ring patterns, intact symmetrical platforms) and Hollow Rift Tears (slashing diagonal fracture beams, shattered floating islands). Attacking its resonance prisms or striking during post-cast descent deals heavy damage.
- **Phase II (Shifting Cataclysm, 66%–33% HP):** The Architect actively tears vertical slices of the arena between Verdant and Hollow! Player uses **Phase Dash** through dimensional wave walls and **Reality Anchor** on the golden sky-dais to maintain footing while punishing the Architect's exposed flank.
- **Phase III (Unstable Singularity, 33%–0% HP):** The Architect shrouds itself in a dual-reality phase barrier (immune in pure Verdant OR pure Hollow). Player must activate **Convergence** (`F`) near the Architect to unify both halves of its shield and unleash final combos while dodging intersecting golden/violet orbital beams!
- **Final Sequence — Mending the Loom:** At 0 HP, the Architect kneels in release rather than violent destruction; platforms spiral upward around the towering Loom in real time as both realities weave together into a breathtaking unified twilight sky. The Drifter climbs/dashes to the Crown Pedestal and activates the Loom, triggering the procedural animated **Ending Sequence & Completion Screen** (time, shards found, deaths, shifts performed, lore discovered).

---

## 5. UI, Map, Title Screen & Accessibility
- **Title Screen:** Live full-screen WebGL 2 scene of the Forgotten Observatory bisected by an animated, mouse/time-responsive **Fracture Seam** (Verdant on left, Hollow on right), custom procedural pixel-art **FRACTURE** crest constructed from twin golden-stone & violet-crystal layers, plus crisp options: `NEW JOURNEY`, `CONTINUE` (if save exists), `SETTINGS`, `CONTROLS`.
- **In-Game HUD:** Minimalist top-left display: fractured crystalline **Health Shards**, **Active Reality Medallion** (distinct Sun/Leaf geometric crest for Verdant vs Cracked Crescent/Shard crest for Hollow + subtle text tag for colorblind clarity), bottom-left **Ability Bar** (only unlocked abilities appear, with crisp keybind tags & cooldown fill), top-center **Boss Name & Dual-Phase Bar** during boss fights.
- **Dual-Reality World Map (`M`):** Clean architectural grid showing only visited rooms, color-coded by Region, with a toggle (`Q`/`Shift` inside map!) to inspect **Verdant**, **Hollow**, or **Split Overlay** exit connections! Icons mark Resonance Shrines (checkpoints), locked Ability Gates, active Cross-Links, Bosses, and current player marker.
- **Accessibility Menu:** Independent sliders for Master / Music / SFX volume + toggles for `Reduced Screen Shake`, `Reduced Flashing`, `Reduced Distortion (faster gentler Fracture Wave)`, `High-Contrast Reality Badge`, and Shadow Quality (`High / Medium / Low`).
