# Phase 4 Report — Multiple Independent Plant and Planter Placements

- **Date:** 2026-12-28
- **Implementation Status:** **Complete — Ready for Physical Android Validation**
- **Physical Android Validation Status:** **PENDING (Not yet tested on device)**
- **Previous Phase 3 Validation:** User confirmed single-object custom WebXR AR works on a physical Android device via `https://hortizi-ar-customization.vercel.app`, noting surface scanning & placement refinements needed (addressed here via existing WebXR capabilities).
- **Deferred Research Documented:** [docs/DEFERRED_RESEARCH.md](../DEFERRED_RESEARCH.md)
- **Original Baseline (`D:/Hortizi/AR demo`):** Verified unchanged (`HEAD=8a362a49611762181b9774f4cd57c3325c9e8270`, `Status=?? .spannercg/`)

---

## 1. Strategic Direction & Phase 3 Refinement Summary
- Prioritized completing the functional multi-object AR module and integrating it into Hortizi before advanced CV R&D.
- Deferred semantic segmentation, monocular depth estimation/occlusion, AI-assisted surface detection, and independent SLAM to [DEFERRED_RESEARCH.md](../DEFERRED_RESEARCH.md).
- **Real-world scale policy:** Locked metric `1:1` scale (`scale: 1`) in standard AR mode; **arbitrary pinch-to-resize is disabled**. Positioning and yaw rotation are scheduled for Phase 6.
- **Scanning & placement refinements (using existing WebXR capabilities only):**
  - Tightened horizontal surface normal threshold (`minUpDot = 0.88`, ~≤28° tilt).
  - Added implausible distance filtering (`minDistanceM = 0.25 m`, `maxDistanceM = 8.0 m`) to prevent near/far ARCore outlier jumps.
  - Added `isHitPoseFresh()` (`750 ms` max age) and smoothed reticle jitter (`alpha = 0.30`).
  - Added subtle animated inner pulse ring on `PlacementReticle` so active floor tracking is immediately legible on both light and dark surfaces.

---

## 2. Phase 4 Implementation Summary

### Created / Modified Files
- **Multi-Object Scene Registry:** [src/store/useArSceneStore.ts](../../src/store/useArSceneStore.ts)
- **Per-Item AR Renderer:** [src/components/ar-ui/ArPlacedItem.tsx](../../src/components/ar-ui/ArPlacedItem.tsx)
- **Multi-Object AR Scene & Overlay:** [src/components/ar-ui/ArSessionScene.tsx](../../src/components/ar-ui/ArSessionScene.tsx), [src/components/ar-ui/ArExperience.tsx](../../src/components/ar-ui/ArExperience.tsx), [src/components/ar-ui/ArDiagnosticsPanel.tsx](../../src/components/ar-ui/ArDiagnosticsPanel.tsx), [src/components/ar-ui/index.ts](../../src/components/ar-ui/index.ts)
- **Hit-Test & Reticle Refinement:** [src/ar/placement/hitTestMath.ts](../../src/ar/placement/hitTestMath.ts), [src/ar/placement/index.ts](../../src/ar/placement/index.ts), [src/ar/rendering/PlacementReticle.tsx](../../src/ar/rendering/PlacementReticle.tsx), [src/ar/session/xrLifecycle.ts](../../src/ar/session/xrLifecycle.ts)
- **Entry Badge Wiring:** [src/pages/HomePage.tsx](../../src/pages/HomePage.tsx)
- **Tests:** [tests/unit/arSceneStore.test.ts](../../tests/unit/arSceneStore.test.ts), [tests/unit/hitTestMath.test.ts](../../tests/unit/hitTestMath.test.ts)
- **Docs:** [docs/DEFERRED_RESEARCH.md](../DEFERRED_RESEARCH.md)

### Key Architectural Highlights
- **Independent Lifecycle & Shared GPU Memory:** Each `ArPlacedItem` owns its own `ArrangementRig` (`ArrangementGroup → PlanterGroup + PlantMountGroup → PlantGroup`), optional in-session `XRAnchor` (with async cancellation/deletion guard), and `AssetHandle` pair from `sharedAssetManager`. Repeated plants/planters share cached geometries and textures automatically.
- **Two Clean Interaction Modes (`scan_place` vs `select`):**
  - `scan_place`: Pulsing reticle tracks valid horizontal surfaces; tap **`Place <Plant>`** (or open floor) to add another independent arrangement without disturbing existing items.
  - `select`: Reticle hides; tap any placed plant OR use the compact horizontal **object chip strip** (`#1 Areca`, `#2 China`, ...) to select and highlight it with a crisp green/white ring, remove just that object, or clear all (double-tap confirm).
- **In-Session Quick-Pick Drawer:** Tap **`Pick Plant`** in the bottom bar to choose any plant + compatible planter combination for the *next* placement without exiting AR.
- **High-Complexity Warning:** Displays a subtle caution pill when ≥2 high-poly benchmark plants (`china_doll` / `lobby_shrub`) are placed in the same AR session.
- **Bug Caught & Fixed During Lint:** `ArSessionScene` initially read `hasValidHitRef.current` directly during render to enable/disable the `Place` button. Replaced with boolean `hasValidHit` state updated strictly on transitions so the button always reflects live hit availability cleanly.

---

## 3. Automated Validation Results (Final Run)

| Command | Exit Code | Result |
| --- | :---: | --- |
| `npm run typecheck` | `0` | 0 errors |
| `npm run lint` | `0` | **0 warnings, 0 errors** (47 files, 116 rules) |
| `npm run test` | `0` | **8 test files, 40/40 tests passed** (607 ms) |
| `npm run validate:assets` | `0` | 16/16 GLBs parsed (incl. 4 Draco WASM), 6/6 `plant_anchor` OK |
| `npm run build` | `0` | Built in 1.17 s (`index-*.js`: `261.45 kB` / `82.56 kB` gzip; `ArExperience-*.js`: `124.15 kB` / `35.64 kB` gzip) |

New tests verify placing ≥3 independent arrangements with unique IDs, locked metric `1:1` scale, pose immutability across subsequent placements, independent selection/removal/clear-all, range rejection (`< 0.25 m` / `> 8.0 m`), and hit-pose freshness checks.

---

## 4. Physical Android Validation Checklist (PENDING)

*Deployment Note:* Updated Phase 4 build has **not** been deployed to Vercel yet — awaiting authorization to deploy a Preview build (or update `hortizi-ar-customization`).

- [ ] Launch AR and place **at least 3 independent plant + planter combinations** in one session (use `Pick Plant` to vary species/planters)
- [ ] Verify existing arrangements stay stationary when placing new ones
- [ ] Verify **tap-to-select** and **chip-strip selection** highlight only the intended object
- [ ] Verify **metric 1:1 scale** is preserved (no unintended pinch-to-resize)
- [ ] Verify **Remove** deletes only the selected object and **Clear all** requires confirmation
- [ ] Test placing 1 high-poly plant (`China Doll` or `Lobby Shrub-Tree`) and record approximate FPS + `Anchors` status in `Diag`
- [ ] Verify `Exit AR` and re-launch cleanly resets the transient scene with no crashes

---

## 5. Scope Boundaries & Next Phase (Phase 5)
- **Intentionally NOT in Phase 4:** In-session plant/planter *replacement* on an already-placed object (Phase 5), move/yaw-rotate/duplicate/lock controls (Phase 6), and IndexedDB layout save/restore + two-point calibration (Phase 7).
- **Next step:** Authorize deploying the Phase 4 build to Vercel for physical Android testing, confirm ≥3 simultaneous placements, and then proceed to **Phase 5 — Dynamic In-Session Plant and Planter Replacement**.
