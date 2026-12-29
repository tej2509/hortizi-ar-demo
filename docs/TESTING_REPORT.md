# Testing Report — Phase 5 (Revised)

## Phase 5 Automated Checks (2026-12-28)
| Command | Exit Code | Result |
| --- | :---: | --- |
| `npm run typecheck` | `0` | 0 errors |
| `npm run lint` | `0` | **0 warnings, 0 errors** (53 files, 116 rules) |
| `npm run test` | `0` | **9 test files, 46/46 tests passed** (898 ms) |
| `npm run validate:assets` | `0` | 16/16 GLBs parsed (incl. 4 Draco WASM), 6/6 `plant_anchor` OK |
| `npm run build` | `0` | Built in 1.71 s (`index-*.js`: `270.96 kB` / `85.05 kB` gzip; `ArExperience-*.js`: `128.92 kB` / `36.81 kB` gzip) |

New/updated tests: `tests/unit/preparedStore.test.ts` (4 tests), `tests/unit/arSceneStore.test.ts` (5 tests).

## Phase 5 Browser Flow Verification (`http://127.0.0.1:5176/`)
- Verified `/`, `/plants/areca_palm`, `/plants/monstera_deliciosa`, and `/ar-list` (planter edit, duplicate, desktop disabled AR launch, remove, double-tap Clear All empty state). **0 console errors, 0 failed network requests.**

## Physical Android Regression Validation
- **Status: PENDING** (not deployed to Vercel yet; see 11-item regression checklist in [PHASE_5_REPORT.md](./reports/PHASE_5_REPORT.md)).

## Phase 4 Testing History

## Phase 4 Automated Checks (2026-12-28)
| Command | Exit Code | Result |
| --- | :---: | --- |
| `npm run typecheck` | `0` | 0 errors |
| `npm run lint` | `0` | **0 warnings, 0 errors** (47 files, 116 rules) |
| `npm run test` | `0` | **8 test files, 40/40 tests passed** (607 ms) |
| `npm run validate:assets` | `0` | 16/16 GLBs parsed (incl. 4 Draco WASM), 6/6 `plant_anchor` OK |
| `npm run build` | `0` | Built in 1.17 s (`index-*.js`: `261.45 kB` / `82.56 kB` gzip; `ArExperience-*.js`: `124.15 kB` / `35.64 kB` gzip) |

New tests: `tests/unit/arSceneStore.test.ts` (3 tests), extended `tests/unit/hitTestMath.test.ts` (6 tests total).

## Physical Android Validation
- **Phase 3 (single-object PoC):** **Confirmed working** on Android Chrome via `https://hortizi-ar-customization.vercel.app` (user report 2026-12-28; device specs not yet recorded).
- **Phase 4 (multi-object AR):** **PENDING** (not yet deployed or tested on physical hardware).

## Phase 3 Testing History

## Phase 3 Automated Checks (2026-12-27)
| Command | Exit Code | Result |
| --- | :---: | --- |
| `npm run typecheck` | `0` | 0 errors |
| `npm run lint` | `0` | 0 warnings, 0 errors (43 files, 116 rules) |
| `npm run test` | `0` | **7 test files, 35/35 tests passed** (309 ms) |
| `npm run validate:assets` | `0` | 16/16 GLBs parsed (incl. 4 Draco WASM), 6/6 `plant_anchor` OK |
| `npm run build` | `0` | Built in 795 ms (`index-*.js`: `261.41 kB` / `82.56 kB` gzip) |

New tests: `tests/unit/xrSupport.test.ts` (6 tests), `tests/unit/xrLifecycle.test.ts` (4 tests), `tests/unit/hitTestMath.test.ts` (4 tests).

## Phase 3 Browser Verification (`http://127.0.0.1:5174/`)
- Default desktop fallback (`/`): Verified `3D Preview Fallback` / disabled `AR Unavailable`, 0 console errors, 50/50 network OK.
- Dev emulator (`?xr-emulate=1`): Caught & fixed `not connected to three.js` (`h-0 w-0` canvas + StrictMode `store.destroy()`); re-verified clean `Start AR Session` → honest `Required AR feature unavailable` error (`hit-test` unsupported on Quest 3 emulator) → safe return to 3D Studio. 0 console errors, 50/50 network OK.

## Physical Android ARCore Validation
- **Status: PENDING** (not executed yet; see checklist in [PHASE_3_REPORT.md](./reports/PHASE_3_REPORT.md)).

## Phase 2 Testing History

## Phase 1 Closure Runs (2026-12-27)
- `npm run typecheck`: `EXIT 0`
- `npm run lint`: `EXIT 0` (0 warnings, 0 errors)
- `npm run test`: `EXIT 0` (2 files, 9/9 passed)
- `npm run validate:assets`: `EXIT 0` (16/16 GLBs incl. 4 Draco WASM, 6/6 `plant_anchor` OK)
- `npm run build`: `EXIT 0`
- 36-URL HTTP probe (`127.0.0.1:4181`): `EXIT 0`, **36/36 HTTP 200** with verified `Content-Type` (`application/json`, `text/javascript`, `application/wasm`, `model/gltf-binary`, `image/webp`) and exact non-empty sizes.

## Phase 2 Automated Tests (2026-12-27)
| Command | Exit Code | Result |
| --- | :---: | --- |
| `npm run typecheck` | `0` | 0 errors |
| `npm run lint` | `0` | 0 warnings, 0 errors (31 files, 116 rules) |
| `npm run test` | `0` | **4 test files, 21/21 tests passed** (331 ms) |
| `npm run build` | `0` | Built in 540 ms (`index.js` 1,331.86 kB / 370.24 kB gzip) |

- `tests/unit/assetManager.test.ts` (6 tests): in-flight dedup, cache hits, StrictMode remounts, idempotent release, shared GPU resource ownership protection, LRU idle eviction, failed-load retry recovery, rapid-switch stale-request discard.
- `tests/unit/composition.test.ts` (6 tests): grounding at `y=0`, root tuck preservation, nested scaled/rotated/translated `plant_anchor`, metadata fallback, independent child replacement preserving parent transform, per-pair offsets, store override fallback.
- `tests/unit/catalog.test.ts` (7 tests) + `tests/unit/loader.test.ts` (2 tests).

## Browser WebGL Verification (2026-12-27)
- Verified live at `http://127.0.0.1:5173/`: **0 console errors**, **50/50 network requests OK**.
- Rendered all **10 plants** and all **6 planters**, including all **4 Draco assets** and both `KHR_materials_specular` assets.
- Verified Research Override toggle (`3` → `6` planters → fallback to default).
- Caught & fixed `BenchmarkInstances` `onReady` re-acquire loop; re-verified `t1 == t2` flat telemetry across all 3 Benchmark presets.

## Pending Validation
- Side-by-side pixel comparison vs `<model-viewer>` baseline `AR demo` (optional manual QA).
- Physical desktop/mobile GPU FPS benchmarks.
- WebXR emulation & physical Android ARCore validation (Phase 3+).
