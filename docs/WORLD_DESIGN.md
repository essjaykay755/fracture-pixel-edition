# WORLD DESIGN — Aetheris Interconnected World Map

## 1. World Overview & Narrative Arc
**Aetheris** was an ancient astronomical and hydrological civilization that built the **Fractured Loom** deep beneath its capital to draw energy from parallel reality membranes. When the Chief Architect attempted to unify two branches of existence, the Loom tore space in half:
- **The Verdant** kept life, sunlight, water, and flourishing growth — yet its people vanished into stillness, leaving automated observatories and overgrown sanctuaries.
- **The Hollow** bore the full blast of the catastrophe — fractured cliffs, petrified forests, ash storms, drained basins, and corrupted machinery haunted by rift-born entities.

**The Drifter** awakens inside the **Forgotten Observatory** with a fractured gauntlet embedded in their forearm. Exploring the five interconnected regions, recovering the **Three Resonance Fragments** (Canopy, Aqueduct, City) and mastering the five dimensional abilities, The Drifter unlocks the **Fracture Core**, confronts **The Fractured Architect**, and chooses the fate of the Loom in a playable final reconstruction sequence.

---

## 2. Interconnected 16-Room World Topology

Each room is sized cleanly in tile units (`16px` per tile; standard 1-screen = `40×23` tiles = `640×368`, multi-screen exploration rooms = `80×24` to `96×40` tiles) so every single room feels monumental, richly decorated, and worth exploring in both realities!

```text
                        [R04: Sunlit Boughs] --- [R05: Whispering Hollow (Echo Sight)]
                                 |                        |
[R01: Awakening] -- [R02: Astrolabe Bridge] -- [R03: Observatory Descent (HUB)] -- [R06: Root-Bound Crossing]
                                                        |       ^       \
                                                        |       |        \ (Shortcut Elevator from City)
                                          [R07: Grand Spillway] |         \
                                                |               |     [R10: Promenade of Arches]
                                       [R08: Drained Cistern]   |          |              |
                                          (Phase Dash)          |  [R11: Clockwork Spire] [R12: Archive of Two Skies]
                                                |               |     (Reality Anchor)         |
                                       [R09: Sentinel Vault]----+-----------------------+-[R13: High Viaduct]
                                      (BOSS 1: Twin Sentinel)                           |
                                                                              [R14: The Seam]
                                                                                        |
                                                                         [R15: Convergence Sanctum]
                                                                               (Convergence)
                                                                                        |
                                                                         [R16: The Fractured Loom]
                                                                      (FINAL BOSS: Fractured Architect)
```

---

## 3. Detailed Region & Room Breakdown

### Region I — The Forgotten Observatory (Opening & Central Hub)
**Architectural DNA:** Domed sandstone astrolabe halls, bronze celestial rings, arched stained windows, suspended stone bridges.
- **Verdant:** Warm golden sunbeams through broken dome ivy, rotating brass astrolabes, calm birds, moss carpets.
- **Hollow:** Dome shattered into floating stone wedges above an indigo abyss, sparks from cracked bronze rings, ash wind, jagged violet rift cracks.

| Room ID | Name | Dimensions | Key Dual-World Features & Gameplay |
|---|---|---|---|
| `obs_1` | **Awakening Chamber** | `72×24` | Player wakes in Verdant Observatory alcove; first 15s showcases sweeping panoramic vista with rotating astrolabe & warm sunbeams. At `x=42` stands the **Fracture Pedestal**: touching it awakens **Fracture Shift** with a dramatic involuntary first Fracture Wave collapsing the room into the Hollow! Exit gate blocked by rubble in Hollow -> player shifts back to Verdant to pass, immediately teaching the core loop without a popup wall! Checkpoint #1. Lore Inscription #1. |
| `obs_2` | **Astrolabe Bridge** | `80×24` | Iconic dual-world setpiece: half the monumental bridge is intact in Verdant and missing in Hollow; the second span is broken by a fallen Verdant tree trunk but bridged by floating Hollow debris! Introduces **First Cross-Reality Mechanism**: strike Solar Conduit in Verdant to power the Hollow drawbridge gate. First Verdant Beetle & Hollow Husk enemies. |
| `obs_3` | **Observatory Descent** | `64×36` | Vertical central **Hub Junction** connecting all regions: East upper -> Living Canopy; Down -> Sunken Aqueduct; East mid (shortcut elevator unlocked from City of Echoes!); West lower (Phase Dash secret alcove with **Health Shard #1**). Checkpoint #2. Mural #1 ("The Twin Loom"). |

### Region II — The Living Canopy (Verticality & Echo Sight)
**Architectural DNA:** Colossal woven root-bridges, terraced treehouse shrines, timber scaffolds wrapped around monumental trunks.
- **Verdant:** Lush canopy shafts, swaying hanging vines (climbable!), flowing brook, drifting golden pollen, emerald moss.
- **Hollow:** Petrified pale-gray bone-wood trunks, sheer exposed stone faces (wall-jumpable!), violet crystal growth, drifting ash & rain.

| Room ID | Name | Dimensions | Key Dual-World Features & Gameplay |
|---|---|---|---|
| `can_1` | **Sunlit Boughs** | `68×40` | Vertical traversal showcase: climb living Verdant vines, shift mid-climb to wall-jump off exposed Hollow petrified cliff shafts! Introduces **Canopy Strider / Ash Stalker** & **Amber Wasp / Rift Wisp** enemies. Wind-reactive foliage & hanging chains. |
| `can_2` | **Whispering Hollow** | `76×26` | **Echo Sight Shrine!** After obtaining Echo Sight, player reveals invisible Echo Platforms & defeats **Echo Phantoms** (invisible until scanned with Echo Sight!). Contains hidden Echo passage leading to **Health Shard #2** and Ghost Memory #1. |
| `can_3` | **Root-Bound Crossing** | `72×26` | **Cross-Reality Corruption Purge Puzzle:** A massive sealed Verdant temple gate is strangled by living thorns; shifting to Hollow reveals glowing Corrupted Tendril Nodes feeding the root system. Destroying all 3 Hollow tendrils opens the Verdant passage, unlocking **Resonance Fragment I (The Verdant Seed)** and a one-way shortcut dropping back to `obs_3`! Checkpoint #3. |

### Region III — The Sunken Aqueduct (Water, Machinery & Boss 1)
**Architectural DNA:** Monumental arched viaducts, giant timber/bronze waterwheels, stepped cistern basins, carved stone channels.
- **Verdant:** Sparkling animated reflective blue-turquoise pools, spinning waterwheels, gentle waterfalls, warm torch sconces.
- **Hollow:** Cracked dry aqueduct channels, broken frozen wheels, glowing toxic/corrupted violet sludge basins, leaking lightning sparks.

| Room ID | Name | Dimensions | Key Dual-World Features & Gameplay |
|---|---|---|---|
| `aqu_1` | **Grand Spillway** | `84×28` | **Water-Level Cross-Reality Puzzle:** Striking the Verdant Sluice Valve diverts flowing water, draining the flooded lower tunnel in Hollow so the player can descend, then re-flooding to float a wooden raft in Verdant up to an upper ledge! Features reflective procedural water shader. Checkpoint #4. |
| `aqu_2` | **Drained Cistern** | `80×28` | **Phase Dash Shrine!** Teaches dashing through glowing **Dimensional Barrier Gates** (impassable even by shifting until Phase Dash is gained). Includes aerial shift + dash obstacle run and an Echo-hidden secret chamber with **Health Shard #3**. |
| `aqu_3` | **Sentinel Vault** | `56×24` | **BOSS 1: THE TWIN SENTINEL!** Monumental sunken amphitheater with dual-state platforms (intact central dais in Verdant; split elevated outer ledges + rift vents in Hollow). Defeating Twin Sentinel awards **Resonance Fragment II (The Aqueduct Core)** and opens the eastern ascent shaft into the City of Echoes! Checkpoint #5. |

### Region IV — The City of Echoes (Monumental Vistas & Reality Anchor)
**Architectural DNA:** Soaring terraced spires, arched sky-walkways, glowing stained-glass towers, suspended clockwork elevators, plaza statues.
- **Verdant:** Warm ivory-sandstone towers bathed in amber twilight, glowing golden windows, rooftop gardens, smooth bronze lifts.
- **Hollow:** Collapsed skyscrapers sheared in half, floating rubble stairs, violet storm lightning illuminating ruined silhouettes, ash clouds.

| Room ID | Name | Dimensions | Key Dual-World Features & Gameplay |
|---|---|---|---|
| `cit_1` | **Promenade of Arches** | `92×26` | **Signature Panoramic Vista Room!** Camera subtly pans out as The Drifter steps onto the high overlook revealing the entire Aetheris skyline — golden living towers in Verdant, shattered storm-lit metropolis in Hollow! Rooftop traversal combining Shift + Phase Dash + Wall Jump. Features **Phase Weaver** enemy (shifts alongside player!). Checkpoint #6. |
| `cit_2` | **Clockwork Spire** | `64×44` | Vertical clockwork tower: lifts run in Verdant while shaft walls have openings in Hollow. Summit houses the **Reality Anchor Shrine!** First Anchor tutorial room immediately outside the shrine: Anchor a moving Verdant lift platform so it stays solid when you shift into Hollow to reach a sealed balcony! |
| `cit_3` | **Archive of Two Skies** | `84×28` | **Multi-Stage Linked Block & Resonator Alignment Puzzle + Story Climax:** Ancient murals (#2 & #3) tell how the Chief Architect built the Loom to save a dying world and accidentally tore reality in two. Player pushes a Linked Runestone Block onto a pressure plate, Anchors an energy conduit across worlds, and aligns twin Resonator Statues to unlock **Resonance Fragment III (The Astral Crown)** + **Health Shard #4**. |
| `cit_4` | **High Viaduct** | `76×26` | Grand junction: activates the **Observatory Shortcut Elevator** back to `obs_3` (rewarding Metroidvania interconnection!), and features the **Three-Fragment Seal** leading down into the Fracture Core (automatically unlocks once all 3 Resonance Fragments are held, or if player collected at least 2 + opened the Core lock). Checkpoint #7. |

### Region V — The Fracture Core (Convergence & Final Boss)
**Architectural DNA:** Monumental concentric rings of floating stone and brass, crystalline reality seams tearing through space, suspended walkways merging Verdant vines and Hollow shards.

| Room ID | Name | Dimensions | Key Dual-World Features & Gameplay |
|---|---|---|---|
| `cor_1` | **The Seam** | `88×28` | Unstable reality bands pulse visibly across the chasm. Master traversal gauntlet combining Fracture Shift, Wall Jump, Phase Dash, and Reality Anchor across moving/alternating platforms. Checkpoint #8. |
| `cor_2` | **Convergence Sanctum** | `72×26` | **Convergence Shrine!** Grants the ultimate ability. Immediate puzzle requires opening Convergence to stand simultaneously on a Verdant arch and strike a Hollow crystal lock while a Verdant gear powers the final bridge. Ghost Memory #3 (The Architect's final log). Checkpoint #9 (Final Rest before Boss). |
| `cor_3` | **The Fractured Loom** | `60×26` | **FINAL BOSS: THE FRACTURED ARCHITECT!** 3 escalating phases + interactive **Final Reconstruction Sequence** where the arena rebuilds as The Drifter dashes up the converging ring to mend the central Loom core, leading into the animated cinematic Ending & Completion Summary! |
