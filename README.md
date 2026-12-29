# Hortizi AR — Plant & Planter Customization Studio (`v0.1.0-beta`)

Custom WebXR augmented-reality visualization app for **Hortizi**, built with **React 19, TypeScript, Vite, Tailwind CSS v4, Three.js, React Three Fiber, `@react-three/xr`, and Zustand**.

Physical Android WebXR validation was confirmed by the project owner on **2026-12-29**. This repository replaces the legacy `Model Viewer` demo on `main` while preserving its complete Git history on `backup/legacy-ar-demo`.

## Live URLs

- **Production:** https://hortizi-ar-demo.vercel.app/
- **Diagnostics:** https://hortizi-ar-demo.vercel.app/?ar-debug=1
- **Standalone Phase 6 Fallback:** https://hortizi-ar-customization.vercel.app

## What Is Included

- **Kota Stone Botanical Editorial UI** (light mode): plant catalogue (`/`), environment filter (`All` / `Indoor` / `Indoor & Patio`), search, shared-element View Transitions, `Newsreader` + `Figtree` typography.
- **Plant Details & 3D Studio** (`/plants/:plantId`): interactive React Three Fiber preview, independent plant + planter GLB composition via `plant_anchor`, mobile scroll-snap planter carousel, research compatibility override, verified specs & QR handoff.
- **My Arrangements Workspace** (`/ar-list`): pre-AR preparation list (not a shopping cart), validated `localStorage` persistence (`hortizi.prepared-arrangements.v1`), `Edit` / `Duplicate` / `Remove`, `HoldButton` `Clear All` with accessible tap/keyboard fallback.
- **Custom Immersive WebXR AR**: CSS-only Liquid Glass overlay, multi-object placement from the pre-AR snapshot, **explicit button-only placement**, gesture isolation (`beforexrselect` + `[data-ar-ui]`), repositioning (`Confirm Position` / `Cancel`), Y-axis rotation (`−15°`, slider, `+15°`, `0°`), **store-enforced object locking** (`Lock` / `Unlock`, `Clear Unlocked`), `1:1` metric scale, optional diagnostics (`⋮` overflow menu or `?ar-debug=1`), and unsupported-device fallback.
- **Assets**: 10 standalone plant GLBs, 6 standalone planter GLBs, 16 WebP previews, normalized `public/models/catalog.json` v2.0.0, and self-hosted Draco WASM/JS decoders in `public/draco/gltf/`.

## Local Development & Validation

```bash
npm ci
npm run dev              # Local dev server
npm run typecheck        # TypeScript check
npm run lint             # oxlint (0 warnings/errors expected)
npm run test             # Vitest unit suite (62 tests)
npm run validate:assets  # Parses all 16 GLBs (incl. 4 Draco) & 6 plant_anchor nodes
npm run build            # Production Vite build (dist/)
```

> Dev XR emulation is **disabled by default** (`emulate: false`). Append `?xr-emulate=1` strictly for local debugging where supported.

## Git Branch Model & Protected Release

| Branch / Tag | Purpose |
| --- | --- |
| `main` | Protected production branch (deploys to `https://hortizi-ar-demo.vercel.app/`) |
| `develop` | Team integration branch for future feature PRs |
| `release/ar-beta` | Protected snapshot of validated `v0.1.0-beta` |
| `backup/legacy-ar-demo` | Immutable backup of the pre-Phase-6 `Model Viewer` demo (`8a362a4`) |
| `v0.1.0-beta` | Release tag for the validated Phase 6 beta |

See [CONTRIBUTING.md](./CONTRIBUTING.md), [AGENTS.md](./AGENTS.md), and [docs/RELEASE_NOTES_v0.1.0-beta.md](./docs/RELEASE_NOTES_v0.1.0-beta.md).

## Rollback

- **Vercel rollback:** Redeploy the previous production deployment from the `hortizi-ar-demo` Vercel project dashboard (or temporarily route testers to `https://hortizi-ar-customization.vercel.app`).
- **Git rollback (never force-push `main`):** Revert the release merge or check out `backup/legacy-ar-demo` (`8a362a4`) into a fresh branch and open a PR to `main`.
