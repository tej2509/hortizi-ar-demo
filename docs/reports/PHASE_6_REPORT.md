# Phase 6 Report — UI/UX Redesign (Phases 6A, 6B & 6C Complete)

- **Date:** 2026-12-28
- **Status:** **Phase 6C Implementation & Desktop/Mobile Browser Verification Complete — Awaiting User Approval Before Phase 6D**
- **Local Checkpoints:** Phase 5 `a6e77ff` → **Phase 6B `756cc08`** (`feat: introduce Kota Stone design system and botanical catalogue`, no remote, no deployment). Phase 6C changes are ready in the working tree awaiting approval.
- **Original Reference Project (`D:/Hortizi/AR demo`):** **Verified unchanged** (`HEAD=8a362a49611762181b9774f4cd57c3325c9e8270`, working tree `?? .spannercg/`)

---

## 1. Milestone Status Overview

| Sub-phase | Scope | Status |
| --- | --- | --- |
| **Phase 6A** | React Bits 15-component source-code & licensing audit | **Completed** ([PHASE_6A_UI_EVALUATION.md](./PHASE_6A_UI_EVALUATION.md)) |
| **Phase 6B** | Kota Stone tokens, typography, Pill Nav, Catalogue redesign | **Completed & Committed (`756cc08`)** |
| **Phase 6C** | Plant Details editorial split/sticky layout, View Transitions API, PlanterPicker carousel | **Completed — Awaiting Approval** |
| **Phase 6D** | `My Arrangements` Animated List, Hold Button `Clear All`, Specular CSS `Start AR` | Pending approval |
| **Phase 6E** | Immersive AR lightweight CSS Liquid Glass redesign, Bubble Menu toolbar, `Lock`/`Unlock` | Pending approval |
| **Phase 6F** | Full Phase 5 vs 6 performance, bundle, memory & regression sign-off + local commit | Pending approval |

---

## 2. Phase 6B Summary (Committed as `756cc08`)

- Kota Stone light-mode semantic CSS tokens (`#33402F`, `#756550`, `#7B3F6B`, `#E9E8E2`, `#F8F7F3`, `#1C1F1A`, `#55584F`, `#CFCDC2`, `#3D6B35`, `#A8322D`).
- `Newsreader` + `Figtree` typography (`display=swap` via Google Fonts with `Georgia` / `system-ui` fallback stacks).
- `PillNavigation`, `CatalogueFilterBar` (zero-dep `RubberSegment` over verified `catalog.json` environments: `All 10`, `Indoor 5`, `Indoor & Patio 5`), `SearchField`, and `PlantTile` (desktop-only `SpotlightCard` radial sheen, taxonomy honesty guard for `lobby_shrub`).
- Before/after screenshots preserved:
  - [phase6b_before_desktop.png](./screenshots/phase6b_before_desktop.png) → [phase6b_after_desktop.png](./screenshots/phase6b_after_desktop.png)
  - [phase6b_before_mobile.png](./screenshots/phase6b_before_mobile.png) → [phase6b_after_mobile.png](./screenshots/phase6b_after_mobile.png)

---

## 3. Phase 6C Summary & Architectural Decisions

Implemented with **zero new npm runtime dependencies** and **zero additional WebGL contexts**:

- **Shared-Element Transition ([src/utils/viewTransition.ts](../../src/utils/viewTransition.ts), [src/App.tsx](../../src/App.tsx)):**
  - Uses native `document.startViewTransition` with `flushSync` to morph the clicked `PlantTile` specimen plate (`hortizi-plant-hero`) smoothly into the `PlantDetailPage` hero plate, while keeping `hortizi-header` steady.
  - Lightweight CSS `page-fade-enter` (`opacity` + `6px` `translateY`) fallback when View Transitions API is unsupported; fully disabled under `prefers-reduced-motion: reduce`.
  - **Non-blocking & filter-free WebGL:** The instant hero thumbnail plate renders underneath the lazy `StudioViewer` immediately upon navigation (even during JS chunk download / Draco GLB parsing) and fades out via pure `opacity` once `!loaderState.isInitialLoading`. The Three.js `<Canvas>` itself is never filtered or transformed.
  - **Caught & fixed during QA:** Chromium rejects `ready`, `updateCallbackDone`, AND `finished` with `AbortError: Transition was skipped` on rapid Back/Forward navigation. All three promises are now handled cleanly (`0` console errors verified).
  - Preserves direct URLs (`/plants/:id?planter=<id>`), page reload, and browser Back/Forward (`popstate`) while skipping page transitions on in-page planter swaps (`options.replace`).
- **Plant Details Editorial Redesign ([src/pages/PlantDetailPage.tsx](../../src/pages/PlantDetailPage.tsx)):**
  - Desktop spacious split layout (`lg:grid-cols-[minmax(0,1fr)_410px]` / `xl:440px`) with sticky 3D viewer column and open editorial right column (no nested card clutter).
  - Mobile vertical flow with a **sticky bottom action bar** (`pb-[calc(12px+env(safe-area-inset-bottom))]`) displaying active planter name, size/total height, and `48px` **`+ Add to AR List`** CTA.
  - Displays Newsreader plant name, italic verified scientific name (omitting `lobby_shrub`'s placeholder descriptor honestly), concise description, hairline verified dimensions (`Plant Height`, `Spread`, `With Planter`), and collapsible native `<details>` **Care & 3D Specifications** (light, size classes, planter surface, anchor Y, root tuck, GLB size/tris/Draco, and restyled `QrHandoff`).
- **PlanterPicker Carousel ([src/components/catalogue/PlanterPicker.tsx](../../src/components/catalogue/PlanterPicker.tsx)):**
  - Adapted pattern from React Bits `Carousel` (MIT + Commons Clause License v1.0, `Copyright (c) 2026 David Haz`). Zero `@hugeicons/*`, zero animation libraries, **no autoplay**, **no infinite loop**.
  - Mobile (`< lg`): horizontal CSS scroll-snap (`snap-x snap-mandatory`), subtle edge fade cue, accessible `<` / `>` arrow buttons disabled at ends.
  - Desktop (`>= lg`): clean 2-column tile grid with uncropped `object-contain` planter silhouettes.
  - Full `role="radiogroup"` keyboard navigation (`ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown`/`Home`/`End`, clamped non-infinite via `getNextCarouselIndex()`).
  - Preserves strict compatibility enforcement, `Reset` to default planter, `research compatibility override` toggle, and camera orientation across planter swaps (no `<Canvas>` remount).
- **Viewer Polish ([src/components/viewer/StudioViewer.tsx](../../src/components/viewer/StudioViewer.tsx)):**
  - Kota Stone raised stage frame, clean single-row mobile footer (`Drag to orbit · Pinch to zoom` + `Stats` + `Benchmark`), removed stale `"Custom WebXR AR begins in Phase 3."` caption.
  - Replaced unused `src/components/catalogue/PlanterCard.tsx`.
- **Pill Navigation Flash Fix ([src/components/ui/PillNavigation.tsx](../../src/components/ui/PillNavigation.tsx)):**
  - Eliminated initial white-on-light paint flash before `useLayoutEffect` measures the sliding pill thumb by falling back to direct `#33402F` fill on the active link until `thumb.ready` flips `true`.

---

## 4. Automated Verification & Bundle Deltas

| Check | Result |
| --- | --- |
| `npm run typecheck` | Exit `0` |
| `npm run lint` (`oxlint src tests`) | Exit `0` (`0` warnings, `0` errors across 61 files) |
| `npm run test` (`vitest run`) | Exit `0` (**11 files / 57 tests passed**, incl. 6 new `viewTransition` / `getNextCarouselIndex` tests) |
| `npm run validate:assets` | Exit `0` (16/16 GLBs, 3/3 Draco decoders, 6/6 `plant_anchor` nodes) |
| `npm run build` (`vite build`) | Exit `0` (`3.01 s`) |
| New npm runtime dependencies | **`0`** |
| New WebGL rendering contexts | **`0`** |

### Bundle Size Comparison (Phase 5 → Phase 6B → Phase 6C)

| Asset | Phase 5 (`a6e77ff`) | Phase 6B (`756cc08`) | Phase 6C (Current) | Δ vs 6B |
| --- | ---: | ---: | ---: | ---: |
| `index-*.js` | 270.96 kB (85.05 gz) | 280.98 kB (88.06 gz) | **294.85 kB (90.75 gz)** | +13.87 kB (+2.69 kB gz) |
| `index-*.css` | 35.69 kB (6.98 gz) | 47.89 kB (9.32 gz) | **54.80 kB (10.47 gz)** | +6.91 kB (+1.15 kB gz) |
| `StudioViewer-*.js` | 35.32 kB (10.90 gz) | 35.32 kB (10.90 gz) | **35.56 kB (10.89 gz)** | +0.24 kB (−0.01 kB gz) |
| `ArExperience-*.js` | 128.92 kB (36.81 gz) | 128.92 kB (36.81 gz) | 128.92 kB (36.81 gz) | 0 B |
| `composer-*.js` | 1,042.13 kB (280.97 gz) | 1,042.13 kB (280.97 gz) | 1,042.13 kB (280.97 gz) | 0 B |

---

## 5. Browser Verification & Screenshots

Verified live on `http://127.0.0.1:5179/` across desktop (`1280×800`) and mobile (`390×844`):

- **Console errors:** **`0`** (including rapid `Back to Catalogue` → Forward → Back → Forward after `AbortError` fix)
- **Failed HTTP requests:** **`0`** (all local GLBs, previews, catalogue returned `200`/`304`)
- **Functional checks passed:**
  - Catalogue → `China Doll` (`/plants/china_doll?planter=harlequin_ceramic_40`, `With Planter: 1.33 m`)
  - Rapid planter switching (`Espresso Wood Square` → `Terrazzo Egg Floor` `?planter=terrazzo_egg_45`, `1.29 m`) + `Reset` back to `harlequin_ceramic_40` (`1.33 m`) without crashing or remounting canvas
  - Compatibility override unchecked (`3` options) → checked (`6` options w/ `Override` badges) → unchecked (`3` options)
  - Collapsible `Care & 3D Specifications` + `64×64` QR code render & collapse
  - `Add to AR List` updates Pill Nav badge `0 → 1` and shows confirmation notice
  - Direct URL + full reload (`/plants/areca_palm?planter=dark_ribbed_ceramic_21`, `Dypsis lutescens`, `1.62 m`)
  - `Lobby Shrub-Tree` honesty guard (`/plants/lobby_shrub`, `2.45 m`, no italic Latin placeholder)
  - Mobile `390×844`: live 3D WebGL stage visible after hero fade, single-row footer (`Drag to orbit · Pinch to zoom`, `Stats`, `Benchmark`), horizontal scroll-snap `PlanterPicker` carousel with `<` / `>` arrows and uncropped silhouettes, unobstructed sticky `+ Add to AR List` bar, zero horizontal overflow (`375.2 px <= 390 px`).
- **Font verification:** Google Fonts `<link>` tags (`Figtree`, `Newsreader`, `display=swap`) present and visibly rendered; `Georgia` / `system-ui` fallback stacks configured for offline/CSP resilience. (Note: the sandboxed webview request log tracks same-origin `127.0.0.1:5179` entries cleanly.)

| View | Screenshot |
| --- | --- |
| Desktop `1280×800` (`/plants/china_doll`) | [phase6c_after_desktop.png](./screenshots/phase6c_after_desktop.png) |
| Mobile `390×844` (3D stage & toolbar) | [phase6c_after_mobile.png](./screenshots/phase6c_after_mobile.png) |
| Mobile `390×844` (PlanterPicker carousel & sticky CTA) | [phase6c_after_mobile_carousel.png](./screenshots/phase6c_after_mobile_carousel.png) |

---

## 6. Known Limitations & Pending Work

- **In-memory `usePreparedStore`:** Full browser page reload resets the prepared AR List count to `0` (client-side navigation preserves it). Lightweight persistence of the prepared list is queued for evaluation in Phase 6D (separate from Phase 7 spatial layout persistence).
- **Google Fonts CDN vs self-hosting:** Offline environments fall back cleanly to `Georgia` / `system-ui`. Self-hosting subsetted WOFF2 files can be decided during Phase 6F.
- **Physical Android checks & Phase 6D–6F:** Pending user approval. No Phase 6D work, push, or Vercel deployment has been performed.
