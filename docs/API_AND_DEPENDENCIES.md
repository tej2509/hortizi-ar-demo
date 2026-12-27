# API and Dependencies

## Installed Versions (Pinned in `package.json` + `package-lock.json`)

### Runtime Dependencies
| Package | Version | Role |
| --- | --- | --- |
| `react` | `19.3.1` | UI framework |
| `react-dom` | `19.3.1` | DOM renderer |
| `three` | `0.188.0` | WebGL 3D engine & GLTF/DRACO loaders |
| `@react-three/fiber` | `9.8.2` | React renderer for Three.js |
| `@react-three/drei` | `10.7.9` | R3F helpers (minimal selective imports planned) |
| `@react-three/xr` | `6.6.32` | WebXR session store (`createXRStore`), hit-test, anchors, DOM overlay |
| `zustand` | `5.1.1` | Lightweight client state store |
| `idb` | `8.0.4` | Typed IndexedDB wrapper (Phase 7) |
| `qrcode-generator` | `2.0.4` | Local SVG QR handoff generation (includes bundled TS types) |

### Dev Dependencies
| Package | Version | Role |
| --- | --- | --- |
| `typescript` | `5.9.3` | Static type checking (pinned to stable 5.x rather than new TS 7.1) |
| `vite` | `8.4.6` | Dev server & production bundler |
| `@vitejs/plugin-react` | `6.4.0` | Vite React plugin |
| `tailwindcss` | `4.3.5` | Utility CSS framework |
| `@tailwindcss/vite` | `4.3.5` | Tailwind v4 Vite integration |
| `vitest` | `5.1.2` | Unit & integration test runner |
| `oxlint` | `1.99.0` | Fast linter |
| `@types/react` / `@types/react-dom` | `19.3.4` / `19.3.0` | React TypeScript definitions |
| `@types/three` | `0.188.0` | Three.js TypeScript definitions |
| `@types/node` | `26.6.12` | Node definitions for tests & scripts |

## Dependency Compatibility Findings
- `npm install` completed with **0 vulnerabilities**.
- `@types/qrcode-generator` triggered a deprecation notice (stub package because `qrcode-generator@2.0.4` ships its own types) and was **removed** (`npm uninstall @types/qrcode-generator`).
- All direct app/R3F/Drei/XR packages share deduped `three@0.188.0`.
- Expected nested transitive copies (not imported directly by app code):
  - `zustand@4.5.7` inside `@react-three/xr`, `@pmndrs/xr`, `@pmndrs/handle`, and `tunnel-rat`
  - `three@0.170.0` inside `stats-gl` (Drei dependency)
  - `three@0.165.0` inside `@iwer/devui` and `@iwer/sem` (XR emulator dev tools inside `@pmndrs/xr`)
- `three@0.188.0` deprecated `DRACOLoader.setDecoderConfig(...)` (scheduled for removal in r194). Removed from `src/assets/gltfLoader.ts`.
- `vite build` notes that `three`'s `DRACOLoader` references decoder files bundled under `dist/assets/` in addition to our self-hosted `public/draco/gltf/` files copied to `dist/draco/gltf/`. Tracked in `KNOWN_LIMITATIONS.md` for Phase 8 deduplication.

## Self-Hosted Draco Decoders (`public/draco/gltf/`)
Copied directly from `node_modules/three/examples/jsm/libs/draco/gltf/`:
- `draco_decoder.js` — 512,465 bytes
- `draco_decoder.wasm` — 192,420 bytes
- `draco_wasm_wrapper.js` — 58,456 bytes

## Runtime Environment
- Local development verified on **Node.js `v26.13.0`** and **npm `12.2.2`**.
- Deployment note: Vite `8.4.6` supports Node `>=20.19.0 || >=22.12.0` LTS in CI/Vercel builds; static `dist/` hosting requires no Node runtime in production.

## Internal Phase 1–2 Module APIs
- `src/assets/catalog.ts`: `loadCatalog()`, `validateCatalogShape()`, `findPlantById()`, `findPlanterById()`, `checkCompatibility()`, `getPlantersForPlant()`, `formatMegabytes()`
- `src/assets/gltfLoader.ts`: `createAssetLoaders(decoderPath?)`, `loadGlb()`, `DEFAULT_DRACO_DECODER_PATH`
- `src/assets/assetManager.ts`: `AssetManager`, `sharedAssetManager`, `collectGpuResources()`
- `src/scene/composition/composer.ts`: `createArrangementRig()`, `resolvePlanterAnchor()`, `groundPlanterObject()`, `applyComposition()`, `replacePlanterOnRig()`, `replacePlantOnRig()`, `measureObjectMetrics()`
- `src/components/viewer/`: `StudioViewer`, `StudioScene`, `useArrangementLoader`, `ViewerErrorBoundary`
- `src/store/useAppStore.ts`: `useAppStore` (`catalog`, `selectedPlantId`, `selectedPlanterId`, `researchOverrideEnabled`, `viewerMode`)
