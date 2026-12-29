# Phase 2 Report — Custom 3D Rendering Foundation

- **Date:** 2026-12-27
- **Status:** Complete (awaiting approval for Phase 3)
- **Phase 1 Closure Commit:** `8c17fe1 chore: initialize independent Hortizi AR customization project` (local `main`, no remote)
- **Original Baseline (`D:/Hortizi/AR demo`):** Verified unchanged (`HEAD=8a362a49611762181b9774f4cd57c3325c9e8270`, `Status=?? .spannercg/`)

---

## 1. Phase 1 Closure Summary

### Independent Validation & 36-URL HTTP Probe
- **Node.js / npm:** `v26.13.0` / `12.2.2` (deployment note: Vite `8.4.6` supports Node `>=20.19.0 || >=22.12.0` LTS on CI/Vercel; static `dist/` requires no Node runtime in production).
- **`.gitignore` review:** Confirmed `node_modules`, `dist`, `dist-ssr`, `coverage`, `*.local`, `.env`, `.env.*` (with `!.env.example`), editor files, and `.spannercg/` are excluded.
- **Full HTTP probe (36/36 URLs, 0 failures):** Verified HTTP `200`, non-empty exact byte sizes, and exact `Content-Type` headers across `catalog.json` (`application/json`), all 3 Draco decoder files (`text/javascript`, `application/wasm`), all 16 GLB models (`model/gltf-binary`), and all 16 WebP previews (`image/webp`).
- **Root causes of earlier Phase 1 exit-code-1 runs:**
  1. Initial `typecheck` (`EXIT 2`): `tests/unit/catalog.test.ts` needed `"node"` in `tsconfig.json` `types` — resolved.
  2. Initial `validate:assets` (`EXIT 1` on 4 Draco GLBs): headless Node shim returned a plain object instead of `THREE.BufferGeometry` — resolved.
  3. Combined script (`task-131`): `Start-Process -FilePath "npx"` threw `%1 is not a valid Win32 application` on Windows — resolved by invoking `node.exe` directly on `node_modules\vite\bin\vite.js`.
- **Local Git commit created:** `8c17fe1 chore: initialize independent Hortizi AR customization project` (87 files, zero remotes configured).

---

## 2. Phase 2 Implementation Summary

Built an independently controlled Three.js + React Three Fiber 3D rendering and composition foundation with zero dependency on `<model-viewer>`.

### Created / Modified Files
- **Asset Management:** [src/assets/assetManager.ts](../../src/assets/assetManager.ts), [src/assets/index.ts](../../src/assets/index.ts)
- **Dynamic Composition Engine:** [src/scene/composition/composer.ts](../../src/scene/composition/composer.ts), [src/scene/composition/index.ts](../../src/scene/composition/index.ts)
- **Interactive 3D Viewer:** [src/components/viewer/StudioViewer.tsx](../../src/components/viewer/StudioViewer.tsx), [src/components/viewer/StudioScene.tsx](../../src/components/viewer/StudioScene.tsx), [src/components/viewer/useArrangementLoader.ts](../../src/components/viewer/useArrangementLoader.ts), [src/components/viewer/ViewerErrorBoundary.tsx](../../src/components/viewer/ViewerErrorBoundary.tsx), [src/components/viewer/index.ts](../../src/components/viewer/index.ts)
- **State & Catalogue UI Wiring:** [src/store/useAppStore.ts](../../src/store/useAppStore.ts), [src/components/catalogue/PlanterCard.tsx](../../src/components/catalogue/PlanterCard.tsx), [src/pages/HomePage.tsx](../../src/pages/HomePage.tsx)
- **Unit Tests:** [tests/unit/assetManager.test.ts](../../tests/unit/assetManager.test.ts), [tests/unit/composition.test.ts](../../tests/unit/composition.test.ts)
- **Screenshots:** `docs/reports/screenshots/benchmark_lobby_shrub_before_fix.png`, `docs/reports/screenshots/benchmark_lobby_shrub_after_fix.png`

---

## 3. Architecture Decisions

1. **Reference-Counted `AssetManager`:** Deduplicates concurrent in-flight GLB requests, clones `Object3D` hierarchies while **sharing** geometries/materials/textures, enforces LRU idle retention (`maxRetainedIdle = 8`), tracks cross-entry ownership before invoking `.dispose()`, and tolerates React StrictMode double-mount/unmount cycles.
2. **Dynamic Parent/Child Composition (`ArrangementGroup → PlanterGroup + PlantMountGroup → PlantGroup`):** Resolves `plant_anchor` via `worldToLocal()` after grounding the planter at `y = 0`, accurately handling nested rotations, translations, and scales. Falls back to `catalog.json` metadata when `plant_anchor` is absent. Never merges meshes.
3. **Race-Safe Async Replacement:** Monotonically increasing `requestId` refs in `useArrangementLoader` guarantee rapid selection changes never let stale promises override newer selections. Previous valid models stay mounted during loading and on failure.
4. **Offline Procedural Environment Lighting:** `<Environment resolution={256} frames={1}>` with `<Lightformer>` softboxes + shadow-casting key light + hemisphere/fill lights + `<ContactShadows frames={1}>` preserves PBR realism with zero external HDR network fetches.
5. **No Automatic Camera Reset on Swap:** Camera frames automatically only on initial load, mode change (Studio ↔ Benchmark), or explicit Reset click.

---

## 4. Browser Visual & Material Fidelity Results

Verified via live browser WebGL session at `http://127.0.0.1:5173/` (**0 console errors**, **50/50 network requests succeeded**):

| Asset(s) | Format / Ext | Anchor (`y`) | Composed H | Render & Material Status |
| --- | --- | ---: | ---: | --- |
| Areca Palm + Dark Ribbed Ceramic | `KHR_materials_specular`, 2K JPEG | `0.266 m` | `1.62 m` | Clean; glossy ceramic sheen and matte/semi-gloss fronds preserved |
| China Doll + Harlequin Ceramic Cylinder | **Draco + Draco** | `0.428 m` | `1.33 m` | Clean; dense foliage & geometric pattern crisp |
| Lobby Shrub-Tree + Espresso Wood Square | **Draco + Draco** | `0.756 m` | `2.45 m` | Clean; wood slats, white pebbles & foliage seated accurately |
| Yucca Cane + Terrazzo Egg Floor | JPEG | `0.382 m` | `1.89 m` | Clean; canes seated properly in soil |
| Golden Barrel Cactus + Terracotta Rolled Rim | JPEG | `0.173 m` | `0.39 m` | Clean; spines sharp, matte clay rim natural |
| Lucky Bamboo + Footed Ceramic Tripod | JPEG | `0.250 m` | `0.75 m` | Clean; stalks seated cleanly at anchor |
| Flowering Begonia | 15 JPEGs | `0.173 m` / `0.250 m` | `0.56 m` / `0.63 m` | Clean; blossoms and leaves properly lit |
| Monstera Deliciosa | PNG | `0.382 m` | `1.14 m` | Clean; fenestrated leaves crisp |
| Hibiscus | PNG | `0.382 m` | `1.24 m` | Clean; blooms and foliage crisp |
| Bougainvillea | PNG | `0.382 m` / `0.756 m` | `1.54 m` / `1.92 m` | Clean; bracts and woody stem well-seated |

- **All 10 plants & all 6 planters rendered cleanly** with `Floor offset Y: 0.0000 m`.
- **Research Override verified on Golden Barrel Cactus:** Strict (`3` planters) → Override ON (`6` planters with `Override` badge, rendered cleanly in Espresso Wood Square, `0.98 m` total height) → Override OFF (reverted to default Terracotta Rolled Rim, `0.39 m`).
- **Comparison Note vs baseline `AR demo`:** Side-by-side pixel diff against `<model-viewer>` was not automated in this session; lighting in the custom R3F studio uses warm procedural `<Lightformer>` softboxes with `ACESFilmicToneMapping` (exposure `1.0`) and grounded `<ContactShadows>`, matching the baseline's warm studio look while adding dynamic child replacement.

### Screenshots
- Before fix (`onReady` re-acquire loop — `Hits/Load: 68/6`): [benchmark_lobby_shrub_before_fix.png](./screenshots/benchmark_lobby_shrub_before_fix.png)
- After fix (stable cache — `Hits/Load: 16/6`, `Scene tris: 427,968`): [benchmark_lobby_shrub_after_fix.png](./screenshots/benchmark_lobby_shrub_after_fix.png)

---

## 5. Bug Caught & Fixed During Browser QA

1. **`BenchmarkInstances` re-acquire loop:** Passing an inline `onReady` callback caused `useEffect` to re-run on every 500 ms telemetry update, repeatedly releasing/re-acquiring assets and remounting `<ContactShadows>` (`Hits/Load` climbed to `555/24`, `Geo/Tex` grew to `166/264`). **Fix:** Stored `onReady` in a ref (`onReadyRef`) and removed it from the effect dependencies. Re-verified across two consecutive 3-second intervals (`t1 == t2`, zero growth).
2. **Telemetry clarity:** Added exact `Scene tris` and `Meshes` via `measureObjectMetrics()` alongside `Pass tris` / `Calls` because `<ContactShadows>`'s internal blur pass overwrites `gl.info.render` at end of frame (`Calls: 3`, `Pass tris: 132` in Benchmark mode).
3. **Caption formatting:** Replaced literal backticks in `StudioViewer.tsx` caption with `<code>` tags.

---

## 6. Performance Baseline Measurements (Headless Browser — Software WebGL)

> **Important:** FPS numbers below are from **headless Chromium software WebGL**, NOT physical mobile or desktop GPU hardware. Real GPU profiling remains pending for Phase 8.

| Scene / Preset | Scene Tris | Meshes | Geo/Tex | Cache (active) | Hits/Load | t1 == t2 Flat? |
| --- | ---: | ---: | --- | --- | --- | :---: |
| Areca Palm + Dark Ribbed Ceramic | `20,454` | `4` | `12/12` | `2 (2 act)` | `0/2` | — |
| Mixed Trio (CD + LS + AP) | `594,860` | `34` | `44/16` | `6 (8 act)` | `4/6` | **Yes** |
| 3× China Doll (~1.18M plant tris) | `1,295,250` | `48` | `45/18` | `6 (8 act)` | `10/6` | **Yes** |
| 3× Lobby Shrub (~352k plant tris) | `427,968` | `42` | `46/20` | `6 (8 act)` | `16/6` | **Yes** |

Key takeaway for `ASSET_OPTIMIZATION_PLAN.md`: **3× China Doll + Harlequin Ceramic reaches `1,295,250` triangles** — 3.0× higher than 3× Lobby Shrub (`427,968` tris) and 63× higher than Areca Palm (`20,454` tris). Optimizing `china_doll.glb`, `lobby_shrub.glb`, and the two high-poly planters (`harlequin_ceramic_40`, `espresso_square_60`) remains the #1 Phase 8 priority.

---

## 7. Automated Validation Results (Final Run)

| Command | Exit Code | Result |
| --- | :---: | --- |
| `npm run typecheck` | `0` | 0 errors |
| `npm run lint` | `0` | **0 warnings, 0 errors** (31 files, 116 rules) |
| `npm run test` | `0` | **4 test files, 21/21 tests passed** (331 ms) |
| `npm run build` | `0` | Built in 540 ms (`index.js`: `1,331.86 kB` / `370.24 kB` gzip; `index.css`: `24.61 kB` / `5.23 kB` gzip) |

New tests verified: concurrent request deduplication, ref-counting, StrictMode remounts, shared GPU resource ownership, LRU eviction, failed-load retry recovery, rapid-switch race guarding, `plant_anchor` grounding, nested scale/rotation/translation anchor resolution, metadata fallback, independent child replacement, per-pair offsets, and store override fallback.

---

## 8. Known Limitations

- Desktop WebGL viewer only — **no immersive WebXR AR implemented yet** (Phase 3).
- Switching from a short plant to a tall tree (`Lobby Shrub-Tree`, `2.45 m`) can crop the canopy top until **Reset camera view** is clicked (intentional camera-preservation tradeoff; consider optional "Auto-fit on large height delta" UX option later).
- Production JS chunk (`1.33 MB` / `370 kB` gzip) exceeds Vite's 500 kB warning due to bundled `three` + R3F + Drei — add lazy route/viewer code-splitting in Phase 3/8.
- Headless Chromium `gl.info.render` reports `<ContactShadows>`'s blur pass (`Calls: 3`, `Pass tris: 132`) in Benchmark mode; `Scene tris` / `Meshes` report exact geometry truth.
- Physical desktop/mobile GPU FPS benchmarks and side-by-side `<model-viewer>` screenshot comparisons are pending.

---

## 9. Original Project Integrity Verification

- `D:/Hortizi/AR demo`: `HEAD=8a362a49611762181b9774f4cd57c3325c9e8270` (`Match=True`), `Status=?? .spannercg/`
- `D:/Hortizi/AR Customization`: local commit `8c17fe1` (Phase 1 baseline), remotes empty (`''`). No Phase 2 commit created yet (awaiting approval).

---

## 10. Proposed Phase 3 Implementation Plan (Custom WebXR Proof of Concept)

1. Implement WebXR feature detection (`navigator.xr?.isSessionSupported('immersive-ar')`) and explicit user-gesture session launch using `@react-three/xr` v6 `createXRStore` (`hitTest`, `domOverlay`, optional `anchors`).
2. Add a WebXR AR view/route lazy-loaded alongside the existing 3D Studio Preview (so unsupported browsers & iOS fall back cleanly to the Phase 2 viewer).
3. Implement horizontal surface hit-testing (`useXRHitTest`) with a crisp ground placement reticle and clear scanning/low-tracking instructions.
4. Support placing a single `ArrangementGroup` (selected plant + planter using our Phase 2 `AssetManager` and `composer.ts`) at the valid reticle pose with an in-session `XRAnchor` when supported.
5. Add compact `<XRDomOverlay>` Exit AR / Place controls with `beforexrselect` guards.
6. Handle initialization, permission denial, session end, and unsupported-browser states gracefully.
7. Separate unit tests, WebXR emulation checks, and pending physical Android ARCore device validation in `PHASE_3_REPORT.md`.
