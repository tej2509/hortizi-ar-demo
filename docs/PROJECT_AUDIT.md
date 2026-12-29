# Project Audit — Baseline `AR demo`

- **Baseline Path:** `D:/Hortizi/AR demo` (read-only)
- **Git HEAD:** `8a362a49611762181b9774f4cd57c3325c9e8270` (`main`)
- **Remote (`origin`):** `https://github.com/tej2509/hortizi-ar-demo.git`
- **Working Tree:** Only untracked `.spannercg/`

## Architecture Summary
- React `^19.3.1`, Vite `^8.4.0`, `@google/model-viewer` `^4.4.0`, `qrcode-generator` `^2.0.4`, Oxlint `^1.94.0`.
- Plain CSS design tokens (`src/index.css`), hand-rolled History API routing (`src/App.jsx`, `src/main.jsx`).
- Single-model AR viewer (`src/components/PlantViewer.jsx`) using `ar-modes="webxr scene-viewer quick-look"` plus a direct Android Scene Viewer `intent://` fallback.
- Legacy prototype (`src/pages/ModularArDemo.jsx`) hardcoded to 2 planters for Areca Palm.

## Asset Findings
- Standalone modular assets: **10 plants (11.73 MB)** + **6 planters (4.18 MB)** + **16 WebP previews (~0.08 MB)**.
- Excluded from migration: 31 pre-baked `combos/*.glb` (60.54 MB), 2 duplicate `.png` previews (1.11 MB), 3 legacy root GLBs (4.09 MB), `archive/` (including 96 MB `Untitled.glb`), `node_modules/`, `dist/`, `.git/`, and `.spannercg/`.
- Binary GLB inspection confirmed:
  - 4 assets require `KHR_draco_mesh_compression`: `china_doll.glb`, `lobby_shrub.glb`, `espresso_square_60.glb`, `harlequin_ceramic_40.glb`.
  - All 6 planters include a `plant_anchor` node at soil height with floor contact at `y = 0`.
  - 3 `p7` plants (`bougainvillea`, `hibiscus`, `monstera_deliciosa`) previously reported total mesh height (including buried root tuck) in `catalog.json` rather than above-soil height.
  - `src/data/plants.js` used `kebab-case` plant IDs while `catalog.json` used `snake_case`.

## Reusability Classification
- **Unmodified:** 10 plant GLBs, 6 planter GLBs, 16 WebP thumbnails, `favicon.svg`, CSS design tokens.
- **Adapted:** `vite.config.ts` (explicit `allowedHosts`), `vercel.json` (Draco WASM headers), `catalog.json` (v2.0.0 normalized), `PlantCard.tsx`, `QrHandoff.tsx`.
- **Reimplemented:** 3D/WebXR engine, asset loader & cache, multi-object scene graph, interaction controls, layout persistence, calibration math.
- **Excluded:** Pre-baked combos, duplicate PNGs, legacy root GLBs, `archive/`, `ModularArDemo.jsx`, `<model-viewer>`.
