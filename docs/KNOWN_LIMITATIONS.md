# Known Limitations

1. **Phase 2 Scope Only:** No immersive WebXR AR session, hit-testing, object editing, or IndexedDB layout persistence exists yet (starts in Phase 3).
2. **Software-WebGL Browser Telemetry:** Browser verification ran in headless Chromium; `FPS` reflects software rasterization (`1–2 FPS`). Hardware GPU FPS measurements remain pending.
3. **Production Bundle Size Warning:** `dist/assets/index-*.js` is `1.33 MB` (`370 kB` gzip) because Three.js/R3F/Drei are eagerly bundled. Code-split viewer and AR routes in Phase 3/8.
4. **ContactShadows Telemetry Interaction:** In Benchmark mode, Drei's `<ContactShadows>` internal blur pass overwrites `gl.info.render` (`Calls: 3`, `Pass tris: 132`); rely on `Scene tris` and `Meshes` in the Stats overlay for exact geometry totals.
5. **Camera Preservation on Tall Plant Swaps:** Keeping the camera angle/distance across swaps can slightly crop tall trees (`Lobby Shrub-Tree`, `2.45 m`) until the user clicks Reset.
6. **High Triangle Count on Baseline Assets:** `china_doll.glb` (393,134 tris) and `lobby_shrub.glb` (117,460 tris) exceed provisional mobile AR targets; `3× China Doll` reaches `1,295,250` scene tris.
7. **Duplicate 2000×2000 Textures:** `areca_palm.glb` and `dark_ribbed_ceramic_21.glb` embed duplicate atlas JPEGs; runtime deduplication or optimized packaging is deferred to Phase 8.
8. **Duplicate Draco Files in `dist/`:** Vite 8 emits `three`'s internal Draco decoder references into `dist/assets/` alongside `dist/draco/gltf/`. Deduplicate in Phase 8.
9. **iOS WebXR & Persistent Anchors Limitations:** Mobile Safari lacks WebXR `immersive-ar`; standard Chrome Android lacks broad `persistent-anchors`.
10. **TypeScript Config Scope & Nested Packages:** `tsconfig.json` includes `"node"` in `types` to cover `tests/unit/catalog.test.ts`; `@react-three/xr` and `stats-gl` pull nested `zustand@4.5.7` / `three@0.165–0.170`.
