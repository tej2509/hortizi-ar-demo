# Testing Report — Phase 1

## Automated Validation Results (Executed 2026-12-27)

| Check | Command | Exit Code | Result |
| --- | --- | :---: | --- |
| TypeScript check | `npm run typecheck` (`tsc --noEmit`) | `0` | Pass — 0 errors |
| Lint check | `npm run lint` (`oxlint src tests`) | `0` | Pass — 0 warnings, 0 errors (22 files, 116 rules) |
| Unit tests | `npm run test` (`vitest run`) | `0` | Pass — 2 files, 9/9 tests passed (255 ms) |
| GLB & Draco asset validation | `npm run validate:assets` | `0` | Pass — 16/16 GLBs parsed via Three.js `GLTFLoader` + self-hosted Draco WASM decoder; 6/6 planters contain `plant_anchor`; 3/3 Draco decoder files verified; 0 errors |
| Production build | `npm run build` (`vite build`) | `0` | Pass — built in 271 ms (`dist/index.html`, JS, CSS, sourcemaps) |
| Dev server HTTP probe | `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4179` | `0` | Pass — HTTP 200 on `/`, `/models/catalog.json`, 5 sampled GLBs (incl. all 4 Draco-requiring assets), 2 WebP previews, and all 3 Draco decoder files |

## Unit Test Coverage (`tests/unit/`)
- `catalog.test.ts` (7 tests): Schema v2.0.0 validation, `snake_case` IDs, above-soil vs root-tuck vs total mesh height math, Draco flag accuracy, `plant_anchor` metadata presence, strict vs research-override compatibility, legacy `kebab-case` alias lookup, file existence for all GLBs/WebPs/Draco decoders.
- `loader.test.ts` (2 tests): Default self-hosted decoder path (`/draco/gltf/`), `createAssetLoaders()` attaches `DRACOLoader` to `GLTFLoader` and disposes cleanly.

## Issues Caught & Fixed During Phase 1 Testing
1. Initial `tsc --noEmit` failed on `tests/unit/catalog.test.ts` (missing `node` in `tsconfig.json` `types`). Fixed by adding `"node"` to `types` in `tsconfig.json`.
2. Vitest logged `THREE.DRACOLoader: setDecoderConfig to has been deprecated and will be removed in r194.` Removed deprecated call from `src/assets/gltfLoader.ts`.
3. Node validation shim returned a plain object instead of `THREE.BufferGeometry`, failing Draco decompression in `three@0.188.0`. Updated `scripts/validate-assets.mjs` to return `new BufferGeometry()` with `setAttribute` / `setIndex`. All 4 Draco GLBs then passed full WASM decompression.

## Separated / Pending Validation
- **Visual rendering verification (browser WebGL):** Pending Phase 2 (materials, textures, `KHR_materials_specular`, plant–planter alignment screenshots vs baseline `AR demo`).
- **WebXR emulation testing:** Pending Phase 3.
- **Physical Android ARCore testing:** Pending Phase 3+ (not executed in Phase 1).
