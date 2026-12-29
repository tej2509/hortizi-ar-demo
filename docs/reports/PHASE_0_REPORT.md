# Phase 0 Report — Audit and Technical Planning

- **Date:** 2026-12-27
- **Status:** Complete (approved)
- **Baseline Inspected:** `D:/Hortizi/AR demo` (read-only)
- **Planned Target Project:** `D:/Hortizi/AR Customization`

## 1. Existing Project Assessment

- **Repository & Git State:**
  - Path: `D:/Hortizi/AR demo`
  - Remote (`origin`): `https://github.com/tej2509/hortizi-ar-demo.git`
  - Branch: `main`, HEAD: `8a362a49611762181b9774f4cd57c3325c9e8270`
  - Working tree: clean except untracked `.spannercg/`
- **Architecture:** React `^19.3.1`, Vite `^8.4.0`, `@vitejs/plugin-react` `^6.3.0`, `@google/model-viewer` `^4.4.0`, `qrcode-generator` `^2.0.4`, `oxlint` `^1.94.0`. Hand-rolled History API routing, local `useState`, plain CSS custom properties, Vercel static config with GLB MIME/CORS headers.
- **Asset Inventory (Header-Verified):**
  - Standalone plants: 10 GLBs (**11.73 MB**), soil line at `y = 0`, baked root tuck `-1.6 cm` to `-2.5 cm`.
  - Standalone planters: 6 GLBs (**4.18 MB**), floor bottom-center at `(0, 0, 0)`, all 6 include `plant_anchor` node.
  - Pre-baked combos: 31 GLBs (**60.54 MB**) — excluded in favor of dynamic runtime composition.
  - Previews: 16 `.webp` thumbnails (~80 KB) + 2 duplicate `.png`s (1.11 MB, excluded).
  - Legacy root GLBs: 3 files (4.09 MB, excluded) and `archive/` (incl. 96 MB `Untitled.glb`, excluded).
- **Key Findings Caught:**
  - `KHR_draco_mesh_compression` required on 4 assets: `china_doll.glb` (393,134 tris), `lobby_shrub.glb` (117,460 tris), `espresso_square_60.glb` (25,196 tris), `harlequin_ceramic_40.glb` (38,616 tris).
  - `KHR_materials_specular` (optional) used on `areca_palm.glb` and `dark_ribbed_ceramic_21.glb`.
  - Height inconsistency on `p7` plants (`bougainvillea`, `hibiscus`, `monstera_deliciosa`): `catalog.json` stored total mesh span (including buried root tuck) instead of above-soil height.
  - ID mismatch: `catalog.json` used `snake_case`, `src/data/plants.js` used `kebab-case` for plants and `snake_case` for planters.
  - Duplicate 2000×2000 JPEG atlases embedded in both `areca_palm.glb` and `dark_ribbed_ceramic_21.glb`.

## 2. Current AR Technology Assessment

- Baseline uses `<model-viewer>` with `ar-modes="webxr scene-viewer quick-look"` and a direct Android Scene Viewer `intent://` link.
- `<model-viewer>` manages a single GLB scene root and cannot support multi-object editing, live child swapping, or layout persistence.
- Google Scene Viewer is an external single-model activity with no JS scene API or custom DOM overlay.
- Apple Quick Look (iOS Safari) lacks WebXR `immersive-ar` and is limited to a single sandboxed USDZ file container.
- Custom multi-object AR requires WebXR Device API via Three.js + React Three Fiber + `@react-three/xr` v6.

## 3. Reusability Classification

- **Unmodified:** 10 plant GLBs, 6 planter GLBs, 16 WebP previews, `favicon.svg`, CSS design tokens.
- **Adapted:** `vite.config.ts`, `vercel.json`, `catalog.json`, `PlantCard`, `QrHandoff`.
- **Reimplemented:** 3D/WebXR engine, asset cache/loader, multi-object scene graph, interaction controls, IndexedDB persistence, two-point calibration.
- **Excluded:** `combos/*.glb`, duplicate `.png` previews, legacy root GLBs, `archive/`, `ModularArDemo.jsx/.css`, `<model-viewer>`.

## 4. Recommended Stack & Decisions Confirmed

- Language: **TypeScript**
- Frontend/Build/Style: **React 19 + Vite 8 + Tailwind CSS v4**
- 3D/XR: **Three.js + React Three Fiber + `@react-three/drei` + `@react-three/xr` v6**
- State/Persistence/Testing: **Zustand + IndexedDB (`idb`) + Vitest + Oxlint**
- IDs: Standardized `snake_case` (`catalog.json` v2.0.0 single source of truth)
- Compatibility: Strict `compatiblePlanterIds` by default, optional research override toggle
- Version control: Fresh `git init` without remote; baseline `D:/Hortizi/AR demo` strictly read-only.

## 5. Key Risks Identified

1. High triangle count on `china_doll.glb` (393,134 tris) and `lobby_shrub.glb` (117,460 tris).
2. Touch gesture conflicts between WebXR `select`, DOM overlay UI, object selection, and drag-move.
3. Duplicate 2000×2000 JPEG atlases (`areca_palm` + `dark_ribbed_ceramic_21`).
4. GPU memory leaks during repeated add/replace/delete operations.
5. No broadly supported `persistent-anchors` on standard Chrome Android (mitigated via in-session `XRAnchor` + manual two-point floor calibration).
6. No WebXR `immersive-ar` on iOS Safari.
7. Peer dependency friction across newly released packages.

## 6. Outcome

Phase 0 approved by user; proceeded to Phase 1 (`PHASE_1_REPORT.md`).
