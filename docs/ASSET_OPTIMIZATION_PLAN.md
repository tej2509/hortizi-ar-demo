# Asset Optimization Plan (Non-Destructive — Future Pipeline)

> **Status:** Planning only. Zero source GLBs were modified, decimated, or re-encoded during Phase 1. Original assets remain preserved as the visual and performance baseline.

## Provisional Mobile AR Targets
These are initial research targets, subject to measured hardware profiling in Phase 8:
- **Plant geometry:** ~15,000–50,000 triangles
- **Planter geometry:** ~1,000–10,000 triangles
- **Plant GLB size:** ~1–3 MB
- **Planter GLB size:** ~0.2–1 MB
- **Primary plant textures:** 1K–2K where visually justified

## Initial Priority Candidates (Confirmed by Phase 2 Browser Baseline)
1. **`china_doll.glb` (High-complexity benchmark):** 393,134 tris (7.9× above upper plant target), 0 images, Draco required. In `3× China Doll` benchmark (`+ Harlequin Ceramic`), scene hits **`1,295,250` triangles**. Evaluate Blender decimation / foliage-card rebaking into 20k–45k tris + normal-baked textures while preserving bipinnate silhouette.
2. **`lobby_shrub.glb`:** 117,460 tris (2.3× above target), 0 images, Draco required. In `3× Lobby Shrub` benchmark (`+ Espresso Square`), scene hits **`427,968` triangles**.
3. **`harlequin_ceramic_40.glb` (38,616 tris) & `espresso_square_60.glb` (25,196 tris):** Both well above planter target (1k–10k tris) due to bark mulch / stone surface dressing geometry; candidates for normal-baked soil/mulch discs.
4. **`areca_palm.glb` (2,845 KB) & `dark_ribbed_ceramic_21.glb` (2,620 KB):** Embed duplicate 2000×2000 JPEG atlases (`arch75_024_diffuse` / `bump`). Candidate for 1024px resize, deduplicated atlas delivery, or KTX2 compression.
5. **High texture-count plants:** `flowering_begonia.glb` (15 JPEGs), `yucca_cane.glb` (12 JPEGs), `lucky_bamboo.glb` (9 JPEGs) — evaluate texture atlas packing & ORM channel packing to cut draw-state/texture binds.

## Planned Optimization Techniques (Evaluate in Phase 8)
- **High-poly to low-poly normal-map baking:** Transfer mulch, stone, bark, and stem micro-detail onto low-poly shells.
- **Physically based materials (PBR) & packed ORM textures:** Channel-pack Ambient Occlusion (`R`), Roughness (`G`), and Metallic (`B`) to reduce texture fetches.
- **Texture atlases & texel density normalization:** Consolidate per-material images onto shared 1K/2K atlases with consistent texel density across plants and planters.
- **Alpha-masked foliage:** Evaluate crisp alpha-tested cards (`alphaMode: MASK`) where geometric leaves bloat triangle count, avoiding excessive alpha overdraw.
- **KTX2 / Basis Universal texture compression:** Benchmark **UASTC** (high quality for normal maps & hero foliage) vs **ETC1S** (smaller download for matte diffuse textures) on real Android GPUs.
- **Meshopt vs Draco evaluation:** Compare decode latency, bundle overhead (Draco WASM vs lightweight Meshopt), and compressed size for mobile cold starts.
- **Level of Detail (LOD):** Optional near/mid/far LODs when ≥3 high-complexity plants share an AR scene.
- **Geometry/material reuse & GPU resource management:** Reference-counted shared cache in `src/assets/` (Phase 2); dispose geometries/textures only when refcount reaches 0.

## Safety Rules
- Never overwrite baseline GLBs in `public/models/` without keeping untouched originals archived separately.
- Always compare visual fidelity side-by-side (silhouette, foliage edges, roughness, specular highlights) before adopting any optimized variant.
