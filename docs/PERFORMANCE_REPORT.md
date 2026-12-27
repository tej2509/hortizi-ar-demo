# Performance Report — Baseline Metrics (Phase 1)

No runtime FPS or mobile GPU benchmarks have been executed yet (3D rendering starts in Phase 2; physical AR starts in Phase 3). This file records **static asset and build baselines** for future before/after comparisons.

## Static Asset Baseline
- **Plants (10 GLBs):** 11.73 MB total (`259 KB` to `2,845 KB` per file)
  - Highest triangle count: `china_doll.glb` (**393,134 tris**) — benchmark asset
  - Second highest: `lobby_shrub.glb` (**117,460 tris**)
  - Lowest triangle count: `monstera_deliciosa.glb` (**798 tris**)
  - Highest file size: `areca_palm.glb` (**2,845 KB**, 2000×2000 JPEGs)
  - Highest image count: `flowering_begonia.glb` (**15 embedded JPEGs**), `yucca_cane.glb` (**12**)
- **Planters (6 GLBs):** 4.18 MB total (`218 KB` to `2,620 KB` per file)
  - Highest triangle count: `harlequin_ceramic_40.glb` (**38,616 tris**), `espresso_square_60.glb` (**25,196 tris**)
  - Highest file size: `dark_ribbed_ceramic_21.glb` (**2,620 KB**, duplicate 2000×2000 JPEGs)
- **WebP Previews (16 files):** ~80 KB total
- **Self-hosted Draco Decoders (`public/draco/gltf/`):** 763,341 bytes (~0.73 MB)

## Initial Production Build Baseline (`vite build`)
- `dist/index.html`: 0.54 kB (gzip 0.34 kB)
- `dist/assets/index-*.css`: 19.22 kB (gzip 4.51 kB)
- `dist/assets/index-*.js`: 255.15 kB (gzip 80.01 kB; sourcemap 1,185.13 kB)
- Note: Vite r188 also emitted Draco decoder assets inside `dist/assets/` in addition to `dist/draco/gltf/` — to inspect and deduplicate in Phase 8.

## Provisional Runtime Targets (Unmeasured — To Benchmark in Phases 2–8)
- AR rendering: ≥30 FPS stable on supported test hardware
- 3D preview: smooth ~60 FPS where hardware permits
- Initial multi-object count: ≥3 independent combinations
- Memory: no progressive leak across repeated add/replace/delete cycles
