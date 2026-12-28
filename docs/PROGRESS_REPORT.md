# Progress Report

## Phase 3 — Custom WebXR Proof of Concept (2026-12-27)
- Phase 2 checkpoint verified and committed locally as `cc6eb9b feat: implement custom 3D rendering and plant-planter composition`.
- Verified actual `@react-three/xr@6.6.32` APIs from installed `.d.ts` files (`createXRStore`, `useXRHitTest`, `useRequestXRAnchor`, `XRSpace`, `XRDomOverlay`).
- Implemented pure feature detection (`xrSupport.ts`), 9-state lifecycle machine (`xrLifecycle.ts`), mobile-first `createHortiziXrStore` (`emulate: false`, `offerSession: false`, `hitTest: 'required'`), horizontal hit-test evaluation (`hitTestMath.ts`), lightweight `PlacementReticle`, conservative `ArLighting`, and lazy-loaded `ArExperience` / `ArSessionScene` reusing Phase 2 `AssetManager` and `composer.ts`.
- Eliminated barrel imports & switched to native lazy code-splitting: **initial `index-*.js` reduced from `1,331.86 kB` (`370.24 kB` gzip) to `261.41 kB` (`82.56 kB` gzip)** (−80.4% raw / −77.7% gzip; zero XR/`iwer` on initial load).
- Caught & fixed `ArExperience` canvas `h-0 w-0` + React 19 StrictMode `store.destroy()` bug during browser QA.
- All automated checks pass: `typecheck` 0, `lint` 0 warnings/errors, `vitest` **35/35**, `validate:assets` 16/16, `build` 0.
- **Physical Android ARCore validation is PENDING** (not executed yet; Phase 4 blocked until verified on physical hardware).
- Full details: [docs/reports/PHASE_3_REPORT.md](./reports/PHASE_3_REPORT.md).

## Phase 2 — Custom 3D Rendering Foundation (2026-12-27)
- Closed Phase 1: independent rerun of all checks + 36-URL HTTP Content-Type probe (`0` failures), documented earlier exit-code-1 causes, verified `D:/Hortizi/AR demo` unchanged, created local commit `8c17fe1 chore: initialize independent Hortizi AR customization project`.
- Implemented reference-counted `AssetManager` (`src/assets/assetManager.ts`) with in-flight deduplication, shared geometry/texture cloning, cross-entry ownership tracking, LRU eviction, and StrictMode-safe disposal.
- Implemented dynamic parent/child composition engine (`src/scene/composition/composer.ts`) using `plant_anchor` with nested-transform support, floor grounding, metadata fallback, and independent plant/planter replacement.
- Implemented R3F `StudioViewer`, `StudioScene` (procedural `<Environment>`, `<ContactShadows>`, shadow-casting key light, `Benchmark` mode), `useArrangementLoader` (race-safe async swaps keeping previous valid child on error), and `ViewerErrorBoundary`.
- Caught & fixed `BenchmarkInstances` inline `onReady` re-acquire loop during browser QA; verified telemetry flat across 3-second intervals (`t1 == t2`).
- Verified all 10 plants, all 6 planters, 4 Draco assets, `KHR_materials_specular`, Research Override, and all 3 Benchmark presets render cleanly in browser WebGL (`0` console errors, `50/50` network OK).
- All checks pass: `typecheck` 0, `lint` 0 warnings/errors, `vitest` 21/21 passed, `build` 0.
- Full details: [docs/reports/PHASE_2_REPORT.md](./reports/PHASE_2_REPORT.md).

## Phase 1 — Independent Project Initialization (2026-12-27)
- Closed and committed locally as `8c17fe1`. Full details: [docs/reports/PHASE_1_REPORT.md](./reports/PHASE_1_REPORT.md).
