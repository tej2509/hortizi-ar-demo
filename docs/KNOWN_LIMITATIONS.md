# Known Limitations

1. **Phase 3 Single-Object PoC — Physical Validation Pending:** Multi-object placement, in-session replacement, transforms, and IndexedDB layout persistence remain intentionally unimplemented. Physical Android ARCore verification has not been executed yet.
2. **Emulator Hit-Test Limitation:** The opt-in Meta Quest 3 `@iwer` emulator (`?xr-emulate=1`) rejects `hitTest: 'required'`; full reticle/placement testing requires an ARCore Android device over HTTPS.
3. **Production Lazy Chunks & Vite Warning:** Initial `index-*.js` is now `261.41 kB` (`82.56 kB` gzip, zero Three.js/XR/`iwer`). Lazy `composer-*.js` (`1,042 kB`) and dev-only `emulate-*.js` (`1,510 kB` + 4.64 MB room assets) still trigger Vite's >500 kB chunk warning.
4. **No WebXR Light Estimation Yet:** Mobile AR uses conservative static procedural lighting and a single-quad contact disc (not physically calibrated to ambient room light).
5. **Software-WebGL Browser Telemetry:** Browser verification ran in headless Chromium; `FPS` reflects software rasterization (`1–2 FPS`). Hardware GPU FPS measurements remain pending.
4. **ContactShadows Telemetry Interaction:** In Benchmark mode, Drei's `<ContactShadows>` internal blur pass overwrites `gl.info.render` (`Calls: 3`, `Pass tris: 132`); rely on `Scene tris` and `Meshes` in the Stats overlay for exact geometry totals.
5. **Camera Preservation on Tall Plant Swaps:** Keeping the camera angle/distance across swaps can slightly crop tall trees (`Lobby Shrub-Tree`, `2.45 m`) until the user clicks Reset.
6. **High Triangle Count on Baseline Assets:** `china_doll.glb` (393,134 tris) and `lobby_shrub.glb` (117,460 tris) exceed provisional mobile AR targets; `3× China Doll` reaches `1,295,250` scene tris.
7. **Duplicate 2000×2000 Textures:** `areca_palm.glb` and `dark_ribbed_ceramic_21.glb` embed duplicate atlas JPEGs; runtime deduplication or optimized packaging is deferred to Phase 8.
8. **Duplicate Draco Files in `dist/`:** Vite 8 emits `three`'s internal Draco decoder references into `dist/assets/` alongside `dist/draco/gltf/`. Deduplicate in Phase 8.
9. **iOS WebXR & Persistent Anchors Limitations:** Mobile Safari lacks WebXR `immersive-ar`; standard Chrome Android lacks broad `persistent-anchors`.
10. **TypeScript Config Scope & Nested Packages:** `tsconfig.json` includes `"node"` in `types` to cover `tests/unit/catalog.test.ts`; `@react-three/xr` and `stats-gl` pull nested `zustand@4.5.7` / `three@0.165–0.170`.
