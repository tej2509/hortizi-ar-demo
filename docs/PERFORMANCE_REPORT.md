# Performance Report — Phase 2 Rendering Baseline

## Static Asset Baseline (Unchanged)
- Plants (10 GLBs): 11.73 MB (`china_doll`: 393,134 tris; `lobby_shrub`: 117,460 tris; `areca_palm`: 2,845 KB)
- Planters (6 GLBs): 4.18 MB (`harlequin_ceramic_40`: 38,616 tris; `espresso_square_60`: 25,196 tris; `dark_ribbed_ceramic_21`: 2,620 KB)
- WebP Previews (16 files): ~80 KB
- Self-hosted Draco Decoders: ~0.73 MB

## Browser Scene Telemetry Baseline (After `onReadyRef` Fix)
*Note: Headless Chromium uses software WebGL (`FPS 1–2`); FPS numbers are NOT representative of hardware GPUs. Geometry/cache counts are exact.*

| Scene / Preset | Scene Tris | Meshes | Geo/Tex | Cache (Active) | Hits/Load | Flat over 3s (`t1 == t2`) |
| --- | ---: | ---: | --- | --- | --- | :---: |
| Areca Palm + Dark Ribbed Ceramic | `20,454` | `4` | `12/12` | `2 (2 act)` | `0/2` | — |
| Mixed Trio (CD + LS + AP) | `594,860` | `34` | `44/16` | `6 (8 act)` | `4/6` | Yes |
| 3× China Doll (~1.18M plant tris) | `1,295,250` | `48` | `45/18` | `6 (8 act)` | `10/6` | Yes |
| 3× Lobby Shrub (~352k plant tris) | `427,968` | `42` | `46/20` | `6 (8 act)` | `16/6` | Yes |

## Production Build Baseline (Phase 2)
- `dist/index.html`: 0.54 kB (gzip 0.33 kB)
- `dist/assets/index-*.css`: 24.61 kB (gzip 5.23 kB)
- `dist/assets/index-*.js`: 1,331.86 kB (gzip 370.24 kB; includes Three.js + R3F + Drei — code-split target for Phases 3/8)

## Key Evidence for Phase 8
- `3× China Doll` hits **1,295,250 scene triangles**, dominating mobile GPU vertex load.
- `3× Lobby Shrub` hits **427,968 scene triangles**, primarily foliage + espresso planter stones.
- `AssetManager` geometry/texture sharing prevents memory multiplication when instancing repeated plants/planters (`Cache: 6` entries serve `8` active handles across 3 rigs!).
