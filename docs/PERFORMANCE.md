# PERFORMANCE BENCHMARKS — FRACTURE Native WebGL 2 Engine

All measurements captured live in Chromium WebGL 2 at `1280×720` (`2×` exact integer scale of `640×360` logical resolution) via the in-game `[F9]` Dev Profiler.

## Measured Round 1 vs Round 2 Comparison

| Scene / Mode | Round 1 (320×180 9-pass JFA, Uncached) | Round 2 (160×90 7-pass JFA + Static SDF Cache) | Speedup |
|---|---|---|---|
| `obs_1` Verdant (`DUAL:N`) | `20–26 FPS` (`39–49 ms`, `14` draws) | **`94 FPS` (`12.1 ms`, `4` draws)** | **~4.0× faster** |
| `obs_1` Hollow (`DUAL:N`) | `20–26 FPS` (`39–49 ms`, `14` draws) | **`83 FPS` (`12.1 ms`, `4` draws)** | **~3.6× faster** |
| `aqu_1` Side-by-Side Split (`DUAL:Y`) | `20 FPS` (`47.6 ms`, `27` draws) | **`165 FPS` (`6.1–8.6 ms`, `7` draws)** | **~6.5× faster** |
| `aqu_3` Boss 1 Twin Sentinel (`DUAL:N`) | `20 FPS` (`48.0 ms`, `14` draws) | **`83 FPS` (`12.1 ms`, `4` draws)** | **~4.1× faster** |
| `cor_3` Final Boss Fractured Architect (`DUAL:Y`) | `26 FPS` (`39.0 ms`, `27` draws) | **`83 FPS` (`12.4 ms`, `7` draws)** | **~3.2× faster** |

## Active Engine Optimizations
1. **Conditional Dual-Reality Rendering:** Renders only the active reality's FBO during normal traversal (`4` draw calls total!); renders both FBOs only during Fracture Wave, Echo Sight, Convergence, Title Screen split, Dev Split, or Fracture Core unstable seams (`7` draw calls cached!).
2. **Quarter-Res Lossless `RGBA8` JFA-SDF + Camera/Door Dirty Caching:** Encodes exact 2D occluder coordinates without float-FBO extensions (`7` ping-pong passes on `160×90` = 5.1× fewer fragment ops than `320×180`), and caches per-reality SDF textures whenever camera position and door state are unchanged.
3. **Zero-GC Hot Loops:** Pre-allocated `Float32Array` sprite batch buffer (`8,192` quads), pre-allocated `640`-slot ring-buffer particle pool, and pre-allocated lighting uniform arrays (`12` lights).
4. **One-Shot Startup Atlas Synthesis:** Entire `1024×1024` paired Diffuse + Emissive procedural pixel-art atlas generates deterministically once on boot in **~41 ms** and remains GPU-resident.
5. **Scalable Quality Settings:** Settings menu provides High / Medium / Low shadow quality (`10` / `6` / `0` raymarch steps) plus accessibility distortion/flash/shake toggles for lower-powered hardware.
