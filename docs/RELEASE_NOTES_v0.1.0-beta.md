# Hortizi AR Customization — `v0.1.0-beta` Release Notes

- **Release Date:** 2026-12-29
- **Source Phase 6F Checkpoint:** `a06f43b` (docs finalized at `0b720c9`)
- **Legacy Backup Branch:** `backup/legacy-ar-demo` (`8a362a4`)
- **Protected Release Branch:** `release/ar-beta`
- **Production URL:** https://hortizi-ar-demo.vercel.app/
- **Independent Standalone Fallback:** https://hortizi-ar-customization.vercel.app
- **Physical Android Validation:** Confirmed working by project owner (2026-12-29).

## Highlights

- Replaces the legacy Google Model Viewer demo with our independent React + Three.js + React Three Fiber + `@react-three/xr` application while keeping full Git history for both applications.
- **Botanical Editorial UI (Kota Stone, light mode):** Catalogue search/filters over verified `catalog.json` metadata, `Newsreader` + `Figtree` typography, Pill Navigation, shared-element View Transitions, responsive split/sticky Plant Details, mobile scroll-snap Planter Carousel, and `My Arrangements` workspace with validated `localStorage` persistence.
- **Immersive WebXR AR (CSS-only Liquid Glass):** Multi-object placement from pre-AR snapshots, explicit button-only placement (`authorizeAndPlace()`), gesture isolation (`beforexrselect` + `[data-ar-ui]`), repositioning (`Confirm Position` / `Cancel`), Y-axis rotation, store-enforced object locking (`Lock` / `Unlock`, `Clear Unlocked`), `1:1` metric scale, optional diagnostics (`⋮` overflow menu / `?ar-debug=1`), and clean exit/cleanup.
- **Assets & Efficiency:** 10 plant GLBs, 6 planter GLBs, 16 WebP previews, 3 self-hosted Draco decoder files, 0 extra WebGL contexts, 0 dev-preview leakage in production, `emulate: false` default.

## Verification Baseline

- `npm ci` · `npm run typecheck` (exit `0`) · `npm run lint` (`0` warnings/errors) · `npm run test` (`11` files / `62` tests passed) · `npm run validate:assets` (`16/16` GLBs, `6/6` `plant_anchor`) · `npm run build` (exit `0`).

## Known Limitations & Out of Scope for `v0.1.0-beta`

- Physical floor placements are temporary per AR session (spatial layout saving/calibration is deferred to Phase 7).
- Full GLB texture/geometry optimization (e.g., China Doll 393k tris benchmark) is deferred to Phase 8.
- Advanced computer vision (semantic segmentation, depth occlusion, independent SLAM) remains deferred (`docs/DEFERRED_RESEARCH.md`).

## Rollback Procedure

1. **Instant Production Rollback:** In Vercel (`hortizi-ar-demo` project), promote the previous ready deployment (pre-integration legacy `8a362a4`) back to Production.
2. **Independent Fallback URL:** `https://hortizi-ar-customization.vercel.app` remains live and untouched.
3. **Git Rollback:** Create a new branch from `backup/legacy-ar-demo` (`8a362a4`) or open a revert PR against `main`. Never force-push `main`.
