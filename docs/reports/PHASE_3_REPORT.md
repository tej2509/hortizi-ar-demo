# Phase 3 Report — Custom WebXR Proof of Concept

- **Date:** 2026-12-27
- **Implementation Status:** **Complete — Ready for Physical Validation**
- **Physical Android Validation Status:** **PENDING (Not yet executed on real ARCore hardware)**
- **Phase 2 Checkpoint Commit:** `cc6eb9b feat: implement custom 3D rendering and plant-planter composition` (preceded by `8c17fe1`)
- **Original Baseline (`D:/Hortizi/AR demo`):** Verified unchanged (`HEAD=8a362a49611762181b9774f4cd57c3325c9e8270`, `Status=?? .spannercg/`)

---

## 1. Phase 2 Checkpoint Summary
- Reviewed working tree, re-ran `typecheck`, `lint`, `test` (21/21), `validate:assets` (16/16), and `build` — all exited `0`.
- Verified `D:/Hortizi/AR demo` unchanged and confirmed Phase 1 local commit `8c17fe1`.
- Committed Phase 2 locally as `cc6eb9b feat: implement custom 3D rendering and plant-planter composition` (no remotes configured, nothing pushed).

---

## 2. Implementation Summary

Implemented a custom single-object immersive WebXR AR experience inside our React Three Fiber application using `@react-three/xr@6.6.32` — **without** Google Scene Viewer or `<model-viewer>`.

### Created / Modified Files
- **XR Session Layer:** [src/ar/session/xrSupport.ts](../../src/ar/session/xrSupport.ts), [src/ar/session/xrLifecycle.ts](../../src/ar/session/xrLifecycle.ts), [src/ar/session/xrStore.ts](../../src/ar/session/xrStore.ts), [src/ar/session/index.ts](../../src/ar/session/index.ts)
- **Hit-Test & Placement Math:** [src/ar/placement/hitTestMath.ts](../../src/ar/placement/hitTestMath.ts), [src/ar/placement/index.ts](../../src/ar/placement/index.ts)
- **AR Rendering Helpers:** [src/ar/rendering/PlacementReticle.tsx](../../src/ar/rendering/PlacementReticle.tsx), [src/ar/rendering/ArLighting.tsx](../../src/ar/rendering/ArLighting.tsx), [src/ar/rendering/index.ts](../../src/ar/rendering/index.ts)
- **Lazy-Loaded AR View & Controls:** [src/components/ar-ui/ArExperience.tsx](../../src/components/ar-ui/ArExperience.tsx), [src/components/ar-ui/ArSessionScene.tsx](../../src/components/ar-ui/ArSessionScene.tsx), [src/components/ar-ui/index.ts](../../src/components/ar-ui/index.ts)
- **Bundle & Entry Wiring:** [src/pages/HomePage.tsx](../../src/pages/HomePage.tsx), [src/App.tsx](../../src/App.tsx), [src/components/catalogue/PlantCard.tsx](../../src/components/catalogue/PlantCard.tsx), [src/components/catalogue/PlanterCard.tsx](../../src/components/catalogue/PlanterCard.tsx)
- **Unit Tests:** [tests/unit/xrSupport.test.ts](../../tests/unit/xrSupport.test.ts), [tests/unit/xrLifecycle.test.ts](../../tests/unit/xrLifecycle.test.ts), [tests/unit/hitTestMath.test.ts](../../tests/unit/hitTestMath.test.ts)
- **Screenshot:** `docs/reports/screenshots/phase3_ar_emulator_return.png`

---

## 3. Verified `@react-three/xr@6.6.32` APIs Used

Inspected directly from installed `.d.ts` files (`@react-three/xr/dist/*.d.ts` and `@pmndrs/xr/dist/*.d.ts`):
- `createXRStore(options)` configured with:
  - `offerSession: false` (explicit user gesture required)
  - `emulate: options.emulate ? 'metaQuest3' : false` (never spoofs AR on localhost; emulator is strictly opt-in via `?xr-emulate=1`)
  - `hitTest: 'required'`
  - `domOverlay: true` (optional)
  - `anchors: true` (optional — never blocks launch when unavailable)
  - Disabled unneeded headset features: `handTracking`, `bodyTracking`, `layers`, `meshDetection`, `planeDetection`, `depthSensing`, `controller`, `hand`, `gaze`, `transientPointer` set to `false`; `screenInput: true`.
- `<XR store={store}>` + `store.enterAR()` + `store.onSessionEnd(cb)`
- `useXR((s) => s.session)` and `useXR((s) => s.visibilityState)`
- `useXRHitTest((results, getWorldMatrix) => ..., 'viewer')`
- `useRequestXRAnchor()` using verified signature `{ relativeTo: 'world', worldPosition, worldQuaternion }`
- `<XRSpace space={anchor.anchorSpace}>`
- `<XRDomOverlay>` with `beforexrselect` event suppression

---

## 4. Session Lifecycle, Hit-Testing & Single Placement

- **9-State Pure Machine (`xrLifecycle.ts`):** `unsupported`, `ready`, `requesting`, `scanning`, `placement_available`, `object_placed`, `tracking_unavailable`, `ending`, `error`.
  - Guards against duplicate `enterAR()` calls.
  - Reports `tracking_unavailable` honestly on `visibilityState` pause (`visible-blurred` / `hidden`), never fabricating tracking or floor hits.
- **Horizontal Surface Validation (`hitTestMath.ts`):** Decomposes hit-test world matrix, extracts normal, rejects walls/ceilings (`normal.dot(WORLD_UP) < 0.85`), keeps placed object strictly upright facing viewer yaw, and smooths minor reticle jitter (`alpha = 0.35`).
- **Single Arrangement Placement (`ArSessionScene.tsx`):** Reuses Phase 2 `sharedAssetManager`, `createArrangementRig`, and `applyComposition` (`plant_anchor` alignment + metric scale). Supports **Place here** (only when valid hit exists), **Reposition** (single object only — never creates duplicates), **Remove**, and **Exit AR**. Optional in-session `XRAnchor` attached when supported; falls back cleanly to world-space pose.
- **AR Lighting (`ArLighting.tsx`):** Hemisphere + dual directional lights without heavy shadow maps or post-processing, lightweight procedural `<Environment resolution={128} frames={1}>`, and a single-quad `<ArContactShadowDisc />`. *Note:* WebXR `light-estimation` is not requested in Phase 3; lighting is conservative and uncalibrated.

---

## 5. Before / After Bundle Measurements (`vite build`)

Fixing barrel imports (`../assets` → `../assets/catalog`, `../ar/session` → `../ar/session/xrSupport`) and letting Vite/Rolldown split dynamic imports natively delivered huge initial-load savings:

| Metric | Phase 2 | Phase 3 | Change |
| --- | ---: | ---: | ---: |
| **Initial `index-*.js`** | `1,331.86 kB` (`370.24 kB` gzip) | **`261.41 kB` (`82.56 kB` gzip)** | **−80.4% raw / −77.7% gzip** |
| `StudioViewer-*.js` (lazy) | bundled eagerly | `35.32 kB` (`10.90 kB` gzip) | Lazy-loaded |
| `composer-*.js` (shared 3D/R3F/Drei) | bundled eagerly | `1,042.13 kB` (`280.97 kB` gzip) | Lazy-loaded |
| `ArExperience-*.js` (lazy XR) | n/a | `112.20 kB` (`32.40 kB` gzip) | Loaded ONLY on AR launch |
| `emulate-*.js` + 5 room chunks (`@iwer`) | n/a | `1,510 kB` + `4.64 MB` rooms | **Never downloaded without `?xr-emulate=1`** |

`dist/index.html` preloads **only** `index-*.js` and `index-*.css` (zero Three.js, zero R3F, zero WebXR, zero `iwer`!).

---

## 6. Automated & Browser QA Results

### Automated Checks (All `EXIT 0`)
| Command | Exit Code | Result |
| --- | :---: | --- |
| `npm run typecheck` | `0` | 0 errors |
| `npm run lint` | `0` | **0 warnings, 0 errors** (43 files, 116 rules) |
| `npm run test` | `0` | **7 test files, 35/35 tests passed** (309 ms) |
| `npm run validate:assets` | `0` | 16/16 GLBs parsed (incl. 4 Draco WASM), 6/6 `plant_anchor` OK |
| `npm run build` | `0` | Built in 795 ms |

### Real Browser Verification (`http://127.0.0.1:5174/`)
- **Default desktop fallback (`/`):** Honestly displayed **`3D Preview Fallback`** / disabled **`AR Unavailable`** (`"WebXR is present, but immersive AR is not supported here..."`), 3D Studio worked cleanly, **0 console errors**, **50/50 network OK**.
- **Bug caught & fixed under `?xr-emulate=1`:** First click on `Start AR Session` failed with `Error: not connected to three.js` because the `<Canvas>` container was `h-0 w-0` and effect cleanup called `store.destroy()` (which permanently breaks a memoized `XRStore` in React 19 StrictMode!). Fixed with non-zero hidden viewport wrapper + `<XrReadySignal />` gate + removing `store.destroy()` from StrictMode effect cleanup.
- **Re-verification (`?xr-emulate=1`):** `Start AR Session` became enabled; clicking it cleanly invoked `store.enterAR()`, caught the Meta Quest 3 emulator's unsupported `hit-test` rejection, displayed **`Required AR feature unavailable`** with `Retry AR Session` / `Cancel` / `Back to 3D Studio`, and returned cleanly to the 3D Studio (`phase3_ar_emulator_return.png`). **0 console errors**, **50/50 network OK**.

---

## 7. Physical Android Testing Preparation & Procedure (PENDING)

### Phase 3 Checkpoint Commit
- Committed locally as `27be94f feat: implement custom WebXR single-object AR experience` (no remote configured, nothing pushed).

### Physical-Device Risk Hardening Applied (Post-`27be94f`)
1. **DOM Overlay `beforexrselect` Delegation:** Extended `beforexrselect` suppression from only the top bar to ALL interactive controls marked `data-ar-ui="true"` (top status/Exit/Diag bar **and** bottom Place/Reposition/Remove bar), preventing UI taps from firing unintended WebXR `select` events.
2. **Stale Hit-Test Protection:** Immediately clears `latestValidPosRef`, `latestValidQuatRef`, and `lastHitTimestampRef` when `getWorldMatrix()` returns `false` or hits are non-horizontal, and rejects any hit older than `750 ms` inside `handlePlace()`.
3. **Anchor Creation Race Guard:** Added `placementGenRef` counter so if the user removes, repositions, or exits AR while `await requestAnchor()` is pending, the resolved `XRAnchor` is immediately deleted instead of leaking.
4. **Horizontal Surface ≠ Floor Caveat:** Added explicit user guidance in the launcher and diagnostics panel noting that horizontal plane detection also matches tables, chairs, and counters.
5. **Dev-Only Diagnostics Panel (`ArDiagnosticsPanel.tsx`):** Accessible via `?ar-debug=1` or the compact `Diag` / `Show technical diagnostics` toggle. Displays secure-context status, `navigator.xr` presence, `immersive-ar` support, session state, `hit-test` & `dom-overlay` active flags, placement freshness (`valid`/`stale`/`none` + age ms), anchor availability/status, approximate FPS, `Scene tris`, `Pass tris`/`Calls`, and session errors. Collects zero personal information.
6. **Checks after hardening:** `typecheck` (`EXIT 0`), `lint` (`EXIT 0`, 0 warnings/errors, 44 files), `test` (`EXIT 0`, 35/35 passed), `build` (`EXIT 0`, `index-*.js` `261.40 kB` / `82.56 kB` gzip).

### Hosted HTTPS Testing Environment — Vercel (`hortizi-ar-customization`, Emulator OFF)
- **Independent Vercel Project:** `charantejkodur1608-6055/hortizi-ar-customization` (separate from `hortizi-ar-demo`; baseline untouched)
- **Public Testing URL (no login required):** `https://hortizi-ar-customization.vercel.app`
- **Diagnostics URL (`?ar-debug=1`):** `https://hortizi-ar-customization.vercel.app/?ar-debug=1`
- **Unique Deployment URL:** `https://hortizi-ar-customization-d8zp456i3-charantejkodur1608-6055.vercel.app`
- **Deployment Note:** Because this was the new project's very first deployment, Vercel assigned it to the project's primary `.vercel.app` alias (publicly accessible without a Vercel account). Subsequent deploys without `--prod` will create Preview deployments. Deployment authorized exclusively for physical AR validation.
- **Cleanup:** Temporary `localhost.run` SSH tunnel, local Vite dev server (`127.0.0.1:5175`), and temporary `.env.local` were stopped/removed after verifying the Vercel deployment.
- **Unauthenticated HTTPS Verification (39/39 HTTP 200, 0 failures, 0 redirects):**
  - `/` (`text/html; charset=utf-8`), `/?ar-debug=1` (`text/html; charset=utf-8`), `/ar-spa-route-check` (SPA rewrite → `index.html`, `HTTP 200`)
  - `/models/catalog.json` (`application/json; charset=utf-8`, `26,699 B`, `CORS=*`)
  - `/draco/gltf/draco_decoder.wasm` (`application/wasm`, `192,420 B`, `CORS=*`), `draco_decoder.js` (`512,465 B`), `draco_wasm_wrapper.js` (`58,456 B`)
  - All **10 plant GLBs** + **6 planter GLBs** (`model/gltf-binary`, `CORS=*`, exact non-empty byte sizes)
  - All **16 WebP previews** (`image/webp`, `CORS=*`, exact non-empty byte sizes)

**Requirements:**
- ARCore-supported Android phone with updated **Google Play Services for AR** and **Chrome**
- **HTTPS** URL above (emulator flag `?xr-emulate=1` must **NOT** be included)

**Test Checklist (mark PASS/FAIL only after real-device execution):**
- [ ] Open `https://hortizi-ar-customization.vercel.app/?ar-debug=1` in Chrome Android; record device model, Android version, Chrome version
- [ ] Confirm AR card shows `AR Ready` and `Open AR View` is enabled (check `HTTPS/Secure: yes`, `immersive-ar: supported`)
- [ ] Keep default **Areca Palm + Dark Ribbed Ceramic** selected; tap `Open AR View` → `Start AR Session` and grant camera permission
- [ ] Slowly scan a well-lit **floor** surface; confirm white/green reticle appears and tracks smoothly
- [ ] Verify reticle hides when pointing at walls, ceiling, or occluded areas (and note tables/counters also match horizontal checks)
- [ ] Tap `Place here` (or tap open space if DOM overlay unavailable); confirm metric scale, planter floor contact, and `plant_anchor` alignment
- [ ] Walk 360° around the placed arrangement; verify spatial stability and note `Anchors` status (`anchored` vs `world_fallback`) and approximate FPS
- [ ] Tap `Reposition` and place at a second spot (confirm **only 1** arrangement exists and bottom-bar tap doesn't trigger unintended `select`)
- [ ] Tap `Remove`, verify clean reset to scanning
- [ ] Tap `Exit AR`, return safely to 3D Studio, and re-launch AR twice to verify clean session teardown/restart

*Status:* **CONFIRMED WORKING on physical Android device by user (2026-12-28).** Exact device model / Android / Chrome version not yet recorded. User noted surface scanning & placement refinements needed — addressed in Phase 4 using existing WebXR capabilities (range clamping, stricter horizontal normal threshold, pulsing reticle, clearer guidance). Advanced CV features (semantic segmentation, depth occlusion, custom SLAM) deferred to [DEFERRED_RESEARCH.md](../DEFERRED_RESEARCH.md).

---

## 8. Known Limitations
- Physical Android ARCore validation is **pending** (single-object PoC cannot advance to Phase 4 until physically verified per project rules).
- Meta Quest 3 `@iwer` emulator (`?xr-emulate=1`) does not satisfy `hitTest: 'required'`; full hit-test/reticle/anchor rendering requires physical ARCore Android (or a handheld hit-test WebXR emulator extension).
- iOS Safari lacks WebXR `immersive-ar` and falls back to the Phase 2 3D Studio preview.
- WebXR `light-estimation` is not implemented yet.
- Duplicate Draco files in `dist/assets/` and `emulate-*.js` chunks remain in `dist/` (only downloaded when triggered; cleanup in Phase 8).
- Minor note in `StudioViewer`: `dist` still logs the Vite >500 kB chunk warning on `composer-*.js` (`1.04 MB`, lazy) and `emulate-*.js` (`1.51 MB`, dev flag only).

---

## 9. Original Project Integrity Verification
- `D:/Hortizi/AR demo`: `HEAD=8a362a49611762181b9774f4cd57c3325c9e8270` (`Match=True`), `Status=?? .spannercg/`
- `D:/Hortizi/AR Customization`: commits `8c17fe1` (Phase 1) and `cc6eb9b` (Phase 2), remotes empty (`''`). No Phase 3 commit created yet (awaiting approval).

---

## 10. Proposed Phase 4 Plan (Blocked Pending Physical Phase 3 Validation)
1. Implement multi-object `PlacedArrangement` registry (`uuid`, `plantId`, `planterId`, `pose`, `anchor`, `locked`).
2. Allow placing ≥3 independent arrangements in one active AR session without restarting.
3. Add tap-to-select (plus DOM overlay object-list selector) and clear selection highlight ring.
4. Verify placing/selecting new objects never disturbs existing arrangements.
