# ART DIRECTION — FRACTURE: Between Two Worlds

## 1. Visual Identity Pillars
1. **Painterly HD Pixel Art (`640 × 360`):** Crisp 1:1 logical pixels scaled with `NEAREST` filtering; zero blurry smooth vector shapes, zero muddy post-processing fog.
2. **Architectural DNA Continuity:** Both realities share identical tile grids, column axes, bridge abutments, archways, and landmarks. The Hollow is a *structurally re-engineered devastation* of the Verdant — collapsed spans, floating rubble, petrified wood, drained/corrupted basins, glowing fissures — never a cheap palette swap.
3. **Value-Separated Readability:**
   - Far parallax sky & mountains sit in low-contrast atmospheric mid-values.
   - Midground arches/columns use medium contrast with recessed shadows.
   - **Playable terrain ledges** always feature crisp bright top bevels (`+25%` luminance edge highlight + moss overhang in Verdant / frost-ash rim in Hollow) and dark selective outlines (`#1b120e` Verdant / `#12131f` Hollow) so every platform edge reads instantaneously during high-speed platforming and combat.
4. **Dual-Palette Harmony & Accessibility:**
   - **Verdant:** Warm sandstone, amber sunlight, deep forest green, chartreuse moss, muted turquoise, burnished brass, soft ivory.
   - **Hollow:** Deep charcoal-slate, desaturated indigo, dusky lavender sky, bone-ash gray, electric cold cyan, muted crimson-magenta, deep violet energy.
   - **Protagonist Pop:** The Drifter's warm ivory-ochre hood + two-tone dusty-teal/amber scarf + bright cyan/amber gauntlet maintains high contrast against BOTH emerald/sandstone Verdant backdrops AND indigo/charcoal Hollow backdrops!

## 2. Procedural Pixel-Art Synthesis Rules
- **Selective Outlining (Sel-Out):** Never outline everything in pure `#000000`; tint outlines toward the dark shadow hue of the host material (`#1b120e` warm umber in Verdant, `#121420` deep navy-slate in Hollow) and soften sunlit top edges.
- **Ordered Bayer 4×4 Dithering:** Use subtle Bayer dithering for stone weathering, moss creep, ash buildup, water shimmer, sky bands, and shadow falloff bands.
- **Paired Emissive Channels:** Every glowing surface (astrolabe turquoise runes, lantern windows, fireflies, violet fissures, Hollow crystals, Rift Wisps, Boss cores, Drifter gauntlet) writes directly to the MRT Emissive buffer so the lighting pass gives crisp localized illumination without washing out surrounding pixel clusters.
- **Articulated Pixel Character Rig:** The Drifter is rendered from hand-crafted pixel body/hood/limb pose sprites aligned strictly to the integer pixel grid (zero sub-pixel rotation artifacts!), paired with a real-time 6-node Verlet dual-ribbon scarf rasterized cleanly as crisp pixel-stepped ribbons!
