# Phase 1 Report — Independent Project Initialization

- **Date:** 2026-12-27
- **Status:** Complete (verified; awaiting approval for Phase 2)
- **Source Baseline (Read-Only):** `D:/Hortizi/AR demo`
- **Target Project:** `D:/Hortizi/AR Customization`

## 1. Executive Summary

An independent TypeScript, React 19, Vite 8, Tailwind CSS v4, Three.js, React Three Fiber, `@react-three/xr` v6, Zustand, IndexedDB-ready, and Vitest workspace was initialized at `D:/Hortizi/AR Customization` with a fresh local Git repository (`main`, no remote configured). The baseline at `D:/Hortizi/AR demo` remained untouched (verified via Git HEAD, branch, status, and 33/33 SHA-256 checksums).

All 16 standalone GLB assets (10 plants, 6 planters), 16 WebP previews, and self-hosted Draco decoders passed automated validation, including actual Draco WASM decompression via Three.js `GLTFLoader` and `plant_anchor` node checks. Type-checking, linting, unit tests, production build, and live Vite dev server HTTP probes all passed with exit code `0`.

No commit was created, no remote was added, and nothing was pushed or deployed.

## 2. Final Project Directory Structure

```text
D:/Hortizi/AR Customization/
├── docs/
│   ├── reports/                   # Per-phase reports (PHASE_0_REPORT.md, PHASE_1_REPORT.md)
│   └── *.md                       # 13 living project documentation files
├── public/
│   ├── draco/gltf/                # Self-hosted draco_decoder.js, .wasm, draco_wasm_wrapper.js
│   ├── favicon.svg
│   └── models/
│       ├── catalog.json           # Normalized v2.0.0 single source of truth
│       ├── plants/                # 10 standalone plant GLBs (11.73 MB)
│       ├── planters/              # 6 standalone planter GLBs (4.18 MB)
│       └── previews/              # 16 WebP thumbnails (~80 KB)
├── scripts/
│   └── validate-assets.mjs        # Headless GLB + Draco WASM + anchor validator
├── src/
│   ├── ar/{interactions,placement,rendering,session}/
│   ├── assets/{catalog.ts,gltfLoader.ts,index.ts}
│   ├── components/{ar-ui/,catalogue/,ui/,viewer/}
│   ├── pages/HomePage.tsx
│   ├── scene/{composition,serialization,transforms}/
│   ├── services/index.ts
│   ├── store/useAppStore.ts
│   ├── styles/index.css
│   ├── types/catalog.ts
│   ├── App.tsx
│   └── main.tsx
├── tests/unit/{catalog.test.ts,loader.test.ts}
├── .env.example
├── .gitignore
├── .oxlintrc.json
├── index.html
├── package.json
├── package-lock.json
├── README.md
├── tsconfig.json
├── vercel.json
├── vite.config.ts
└── vitest.config.ts
```

## 3. Files Copied, Created, and Modified

- **Copied verbatim from `D:/Hortizi/AR demo` (33 files, 0 SHA-256 mismatches):**
  - 10 plant GLBs (`public/models/plants/*.glb`)
  - 6 planter GLBs (`public/models/planters/*.glb`)
  - 16 WebP previews (`public/models/previews/*.webp`)
  - `public/favicon.svg`
- **Copied from `node_modules/three/examples/jsm/libs/draco/gltf/`:**
  - `draco_decoder.js` (512,465 B)
  - `draco_decoder.wasm` (192,420 B)
  - `draco_wasm_wrapper.js` (58,456 B)
- **Excluded:** `node_modules/`, `dist/`, `.git/`, `.spannercg/`, `/archive/`, `combos/*.glb` (60.54 MB), duplicate `.png` previews (1.11 MB), legacy root GLBs (4.09 MB), `ModularArDemo.jsx/.css`.
- **Created:** Config files, normalized `public/models/catalog.json` (v2.0.0), typed asset/catalog/store modules, minimal Phase 1 Hortizi catalogue UI foundation, `scripts/validate-assets.mjs`, Vitest unit tests, and 13 living docs + per-phase reports.
- **Modified in `D:/Hortizi/AR demo`:** None.

## 4. Installed Dependency Versions (Pinned)

| Group | Package | Version |
| --- | --- | --- |
| Runtime | `react` / `react-dom` | `19.3.1` |
| Runtime | `three` | `0.188.0` |
| Runtime | `@react-three/fiber` | `9.8.2` |
| Runtime | `@react-three/drei` | `10.7.9` |
| Runtime | `@react-three/xr` | `6.6.32` |
| Runtime | `zustand` | `5.1.1` |
| Runtime | `idb` | `8.0.4` |
| Runtime | `qrcode-generator` | `2.0.4` |
| Dev | `typescript` | `5.9.3` |
| Dev | `vite` | `8.4.6` |
| Dev | `@vitejs/plugin-react` | `6.4.0` |
| Dev | `tailwindcss` / `@tailwindcss/vite` | `4.3.5` |
| Dev | `vitest` | `5.1.2` |
| Dev | `oxlint` | `1.99.0` |
| Dev | `@types/react` / `@types/react-dom` | `19.3.4` / `19.3.0` |
| Dev | `@types/three` | `0.188.0` |
| Dev | `@types/node` | `26.6.12` |

`npm install` security audit: `0` vulnerabilities.

## 5. Dependency Compatibility Findings

- Verified live npm `peerDependencies`; all top-level packages mutually satisfy peer ranges and share deduped `three@0.188.0`.
- Pinned `typescript@5.9.3` instead of newly published `7.1.2` for stable ecosystem compatibility.
- Removed deprecated `@types/qrcode-generator` stub (`qrcode-generator@2.0.4` provides its own types).
- Removed deprecated `dracoLoader.setDecoderConfig({ type: 'wasm' })` call warned about in `three@0.188.0`.
- Transitive nested packages observed: `zustand@4.5.7` (`@react-three/xr`, `@pmndrs/xr`, `tunnel-rat`), `three@0.170.0` (`stats-gl`), `three@0.165.0` (`@iwer/devui`, `@iwer/sem`).
- Vite 8 also emitted `three`'s internal Draco assets under `dist/assets/` alongside `dist/draco/gltf/` (tracked for Phase 8 deduplication).

## 6. Asset Inventory & Sizes

- **Plants (10 GLBs):** 11.73 MB total (`259 KB` – `2,845 KB`)
- **Planters (6 GLBs):** 4.18 MB total (`218 KB` – `2,620 KB`)
- **WebP Previews (16 files):** ~80 KB total
- **Self-hosted Draco decoders:** 763,341 B (~0.73 MB)

Details and per-asset metrics: [ASSET_METADATA.md](../ASSET_METADATA.md). Optimization roadmap: [ASSET_OPTIMIZATION_PLAN.md](../ASSET_OPTIMIZATION_PLAN.md).

## 7. GLB & Draco Validation Results (`npm run validate:assets`)

All **16/16 GLBs** parsed cleanly via Three.js `GLTFLoader` + self-hosted WASM Draco decoder (**0 errors**):

- `plant   | lobby_shrub              |  855 KB | tris=117460 | meshes=7 | mats=7 | imgs=0  | draco=YES`
- `plant   | china_doll               | 1907 KB | tris=393134 | meshes=7 | mats=7 | imgs=0  | draco=YES`
- `plant   | areca_palm               | 2845 KB | tris= 13146 | meshes=2 | mats=2 | imgs=2  | draco=no`
- `plant   | yucca_cane               |  407 KB | tris=  8516 | meshes=4 | mats=4 | imgs=12 | draco=no`
- `plant   | golden_barrel_cactus     | 1239 KB | tris= 16862 | meshes=4 | mats=4 | imgs=7  | draco=no`
- `plant   | lucky_bamboo             |  259 KB | tris=  7652 | meshes=3 | mats=3 | imgs=9  | draco=no`
- `plant   | flowering_begonia        |  711 KB | tris= 21889 | meshes=5 | mats=5 | imgs=15 | draco=no`
- `plant   | monstera_deliciosa       |  401 KB | tris=   798 | meshes=5 | mats=5 | imgs=3  | draco=no`
- `plant   | hibiscus                 | 1756 KB | tris= 14910 | meshes=7 | mats=7 | imgs=5  | draco=no`
- `plant   | bougainvillea            | 1628 KB | tris= 13310 | meshes=6 | mats=6 | imgs=5  | draco=no`
- `planter | espresso_square_60       |  284 KB | tris= 25196 | meshes=7 | mats=7 | imgs=0  | draco=YES | anchor=OK`
- `planter | harlequin_ceramic_40     |  378 KB | tris= 38616 | meshes=9 | mats=9 | imgs=0  | draco=YES | anchor=OK`
- `planter | dark_ribbed_ceramic_21   | 2620 KB | tris=  7308 | meshes=2 | mats=2 | imgs=2  | draco=no  | anchor=OK`
- `planter | terracotta_rolled_rim_22 |  218 KB | tris=  2184 | meshes=2 | mats=2 | imgs=6  | draco=no  | anchor=OK`
- `planter | footed_ceramic_tripod_26 |  237 KB | tris=  3480 | meshes=3 | mats=3 | imgs=7  | draco=no  | anchor=OK`
- `planter | terrazzo_egg_45          |  539 KB | tris=  3176 | meshes=2 | mats=2 | imgs=6  | draco=no  | anchor=OK`

*Note:* Headless Node validation uses a `createImageBitmap` stub; actual browser texture decoding and visual rendering checks are deferred to Phase 2.

## 8. Original Project Integrity Verification

- `D:/Hortizi/AR demo` HEAD: `8a362a49611762181b9774f4cd57c3325c9e8270` (`Match=True`)
- Branch: `main` (`Match=True`)
- Status: `?? .spannercg/` (identical to pre-Phase-1 baseline)
- Copied file checksums: **33 verified, 0 mismatches**
- New project `D:/Hortizi/AR Customization`: branch `main`, remotes empty (`''`)

## 9. Build, Type-Check, Lint, and Test Results

| Command | Exit Code | Result |
| --- | :---: | --- |
| `npm run typecheck` | `0` | 0 errors |
| `npm run lint` | `0` | 0 warnings, 0 errors (22 files, 116 rules) |
| `npm run test` | `0` | 2 files passed, 9/9 tests passed (255 ms, 0 warnings) |
| `npm run validate:assets` | `0` | 16/16 GLBs parsed (incl. 4 Draco WASM), 6/6 `plant_anchor` OK, 0 errors |
| `npm run build` | `0` | Built in 271 ms (`index.js` 255.15 kB / 80.01 kB gzip, `index.css` 19.22 kB / 4.51 kB gzip) |
| Vite dev server HTTP probe (`127.0.0.1:4179`) | `0` | HTTP 200 on `/`, `/models/catalog.json`, 5 sampled GLBs (incl. all 4 Draco), 2 WebP previews, 3 Draco decoder files |

## 10. Known Limitations

- Phase 1 foundation only (no 3D canvas, WebXR session, hit-testing, object editing, or IndexedDB persistence yet).
- High baseline triangle count on `china_doll.glb` (393,134 tris) and `lobby_shrub.glb` (117,460 tris).
- Duplicate 2000×2000 JPEG atlases in `areca_palm.glb` and `dark_ribbed_ceramic_21.glb`.
- Vite 8 emits duplicate Draco assets under `dist/assets/` alongside `dist/draco/gltf/`.
- `tsconfig.json` includes `"node"` in `types` to cover `tests/unit/catalog.test.ts`.
- iOS Safari lacks WebXR `immersive-ar`; standard Chrome Android lacks broad `persistent-anchors`.

## 11. Pending Manual Validation

- Browser visual rendering inspection of all 10 plants and 6 planters (Phase 2).
- Plant–planter alignment check against baseline `AR demo` (Phase 2).
- WebXR emulation and physical Android ARCore validation (Phase 3+).

## 12. Phase 1 Acceptance Criteria Checklist

- [x] Independent project exists at `D:/Hortizi/AR Customization`
- [x] Original `D:/Hortizi/AR demo` verified unchanged (Git + SHA-256)
- [x] Dependencies installed cleanly (`0` vulnerabilities, pinned lockfile)
- [x] All 16 standalone GLB assets copied verbatim and validated
- [x] Self-hosted Draco loading infrastructure configured and verified
- [x] Normalized `catalog.json` (v2.0.0) established as single source of truth
- [x] Development server starts and serves all assets HTTP 200
- [x] Production build succeeds (`EXIT 0`)
- [x] TypeScript and lint checks pass (`EXIT 0`, 0 warnings)
- [x] Automated tests pass (9/9)
- [x] All 13 documentation files and phase reports created

## 13. Proposed Phase 2 Implementation Plan

1. Reference-counted GLB asset cache and safe GPU disposal manager in `src/assets/`.
2. Parent/child plant–planter composition in `src/scene/composition/` reading `plant_anchor` from the loaded planter GLB (with `catalog.json` fallback and optional offset metadata).
3. Interactive R3F 3D preview (`src/components/viewer/`) with orbit controls, contact shadows, lighting rig, camera reset, and loading/error states.
4. Live plant and planter switching (strict compatibility + optional research override toggle).
5. Visual fidelity verification in browser (incl. Draco and `KHR_materials_specular` assets vs `AR demo`).
6. Unit tests for composition alignment calculations and cache ref-counting/disposal, plus `PHASE_2_REPORT.md`.
