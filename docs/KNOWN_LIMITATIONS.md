# Known Limitations

1. **Phase 1 Scope Only:** No 3D canvas rendering, WebXR session, hit-testing, object manipulation, or IndexedDB layout persistence exists yet.
2. **No Visual Rendering Verification Yet:** `scripts/validate-assets.mjs` verifies GLB structure, Draco WASM decompression, material/image counts, and `plant_anchor` presence headlessly using a `createImageBitmap` stub; actual browser texture decoding, `KHR_materials_specular` appearance, and lighting comparisons wait until Phase 2.
3. **High Triangle Count on Baseline Assets:** `china_doll.glb` (393,134 tris) and `lobby_shrub.glb` (117,460 tris) exceed provisional mobile AR targets (15k–50k tris). Multiple copies in a single mobile AR session will be heavy until optimized in Phase 8.
4. **Duplicate 2000×2000 Textures:** `areca_palm.glb` and `dark_ribbed_ceramic_21.glb` embed duplicate atlas JPEGs; runtime deduplication or optimized texture packaging is deferred.
5. **Duplicate Draco Files in `dist/`:** Vite 8 bundles `three`'s internal Draco decoder references into `dist/assets/` alongside our self-hosted `public/draco/gltf/` copies. Deduplicate in Phase 8 to keep deployments clean.
6. **iOS WebXR Limitation:** Mobile Safari on iOS/iPadOS lacks `immersive-ar` WebXR support; custom multi-object AR targets compatible Android Chrome devices first.
7. **Persistent Anchors Limitation:** Standard WebXR `persistent-anchors` is not broadly supported across standard Chrome Android; Phase 7 will implement manual two-point floor calibration for cross-session physical alignment.
8. **TypeScript Config Scope:** `tsconfig.json` currently includes `"node"` in `types` to type-check `tests/unit/catalog.test.ts`. In a future cleanup, split `tsconfig.app.json` (browser-only) and `tsconfig.tests.json` (Node) so Node APIs cannot be accidentally imported in `src/`.
9. **Transitive Nested Packages:** `@react-three/xr` / `@pmndrs/xr` pull nested `zustand@4.5.7` and `@iwer/*` dev tools pull `three@0.165.0`; `stats-gl` pulls `three@0.170.0`. Track bundle size in Phase 8.
