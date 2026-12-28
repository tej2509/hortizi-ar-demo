# Phase 6 Report — UI/UX Redesign (Phases 6A & 6B Complete)

- **Date:** 2026-12-28
- **Status:** **Phase 6B Implementation & Desktop/Mobile Browser Verification Complete — Awaiting User Approval Before Phases 6C–6F**
- **Baseline Checkpoint:** Phase 5 commit `a6e77ff` (not yet committed for Phase 6B; no remote, no deployment)
- **Original Reference Project (`D:/Hortizi/AR demo`):** **Verified unchanged** (`HEAD=8a362a49611762181b9774f4cd57c3325c9e8270`, working tree `?? .spannercg/`)

---

## 1. Milestone Status Overview

| Sub-phase | Scope | Status |
| --- | --- | --- |
| **Phase 6A** | React Bits 15-component source-code & licensing audit | **Completed** ([PHASE_6A_UI_EVALUATION.md](./PHASE_6A_UI_EVALUATION.md)) |
| **Phase 6B** | Kota Stone tokens, typography, Pill Nav, Catalogue redesign (Rubber Segment, Search, Spotlight PlantTile) | **Completed — Awaiting Approval** |
| **Phase 6C** | Plant Details split/sticky layout, View Transitions API, Planter Carousel | Pending approval |
| **Phase 6D** | `My Arrangements` Animated List, Hold Button `Clear All`, Specular CSS `Start AR` | Pending approval |
| **Phase 6E** | Immersive AR lightweight CSS Liquid Glass redesign, Bubble Menu toolbar, `Lock`/`Unlock` | Pending approval |
| **Phase 6F** | Full Phase 5 vs 6 performance, bundle, memory & regression sign-off + local commit | Pending approval |

---

## 2. Phase 6B Summary & Design Decisions

Implemented the approved **Botanical Editorial + Refined Soft Neumorphism** system (light mode only) with **zero new npm runtime dependencies** and **zero new WebGL contexts**:

- **Kota Stone semantic CSS tokens** ([src/styles/index.css](../../src/styles/index.css)):
  - Primary `#33402F`, Secondary `#756550`, Accent `#7B3F6B`, Background `#E9E8E2`, Card Surface `#F8F7F3`, Primary Text `#1C1F1A`, Secondary Text `#55584F`, Border `#CFCDC2`, Success `#3D6B35`, Error `#A8322D`.
  - Derived hover, pressed, soft tint, warning, disabled, and focus-ring states, plus backward-compatible aliases so Phase 2–5 screens (`/plants/:id`, `/ar-list`, `StudioViewer`, `StatusBadge`, `PlanterCard`) inherit the palette cleanly without regressions.
  - Spacing scale (`4 / 8 / 12 / 16 / 24 / 32 / 48 px`), restrained radii, one coherent soft-neumorphic elevation system (`.kota-card`, `.kota-inset-track`), and full `@media (prefers-reduced-motion: reduce)` handling.
- **Typography** ([index.html](../../index.html)):
  - `Newsreader` (optical-size variable, roman & italic, weights 400–600) for display headings, brand wordmark, plant names, and verified scientific names.
  - `Figtree` (weights 400–700) for navigation, controls, search, metadata, and body copy.
  - Loaded via Google Fonts `preconnect` + `display=swap` (automatic browser WOFF2 subsetting, instant system-font fallbacks when offline, zero repo/npm bloat).
  - *Taxonomy honesty guard:* `hasVerifiedScientificName()` in [src/utils/catalogueFilter.ts](../../src/utils/catalogueFilter.ts) ensures descriptive placeholders like `"Indoor Ficus / Shrub Specimen"` (`lobby_shrub`) are never italicized as Latin binomials; `lobby_shrub` shows `Indoor Architectural` in upright sans instead.
- **Reference check:** Confirmed `Hortizi UI_UX proposal.md` is not present under `D:/Hortizi/`; design decisions are anchored to the actual Phase 5 application, Kota Stone brief, and [PHASE_6A_UI_EVALUATION.md](./PHASE_6A_UI_EVALUATION.md).
- **Adapted React Bits components** (MIT + Commons Clause License v1.0, `Copyright (c) 2026 David Haz` attribution preserved in headers):
  - [PillNavigation.tsx](../../src/components/ui/PillNavigation.tsx) (`PillNav` pattern): zero-dep CSS sliding pill thumb inside an inset track, `ResizeObserver` sizing, `aria-current="page"`, live count badge on `My Arrangements` / `Arrangements`.
  - [CatalogueFilterBar.tsx](../../src/components/catalogue/CatalogueFilterBar.tsx) (`RubberSegment` pattern): zero-dep CSS spring thumb, `role="radiogroup"` + arrow/Home/End keyboard navigation, strictly derived from verified `catalog.json` `environment` values (`All 10`, `Indoor 5`, `Indoor & Patio 5`).
  - [PlantTile.tsx](../../src/components/catalogue/PlantTile.tsx) (`SpotlightCard` pattern): museum-plate framed thumbnail (preserves full frond silhouettes without clipping), Newsreader title (no mobile truncation), italic verified scientific name, minimal single-line footer (`environment · height m`), desktop-only (`pointerType === 'mouse'`) CSS variable radial sheen — zero React re-renders, zero RAF loops.
- **Additional files created / updated:**
  - Created: [src/components/ui/Icons.tsx](../../src/components/ui/Icons.tsx), [src/components/catalogue/SearchField.tsx](../../src/components/catalogue/SearchField.tsx), [src/utils/catalogueFilter.ts](../../src/utils/catalogueFilter.ts), [tests/unit/catalogueFilter.test.ts](../../tests/unit/catalogueFilter.test.ts), [docs/DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md).
  - Updated: [src/components/ui/HortiziHeader.tsx](../../src/components/ui/HortiziHeader.tsx), [src/components/ui/StatusBadge.tsx](../../src/components/ui/StatusBadge.tsx), [src/pages/CataloguePage.tsx](../../src/pages/CataloguePage.tsx).
  - Removed dead replaced file: `src/components/catalogue/PlantCard.tsx`.

---

## 3. Automated Verification & Bundle Deltas

All checks ran independently and exited `0`:

| Check | Result |
| --- | --- |
| `npm run typecheck` | Exit `0` |
| `npm run lint` (`oxlint src tests`) | Exit `0` (`0` warnings, `0` errors across 59 files) |
| `npm run test` (`vitest run`) | Exit `0` (**10 files / 51 tests passed**, incl. 5 new `catalogueFilter` tests) |
| `npm run validate:assets` | Exit `0` (16/16 GLBs, 3/3 Draco decoder files, 6/6 `plant_anchor` nodes) |
| `npm run build` (`vite build`) | Exit `0` (`3.68 s`) |
| New npm runtime dependencies | **`0`** |
| New WebGL rendering contexts | **`0`** |

### Bundle Size Comparison (Phase 5 `a6e77ff` → Phase 6B)

| Asset | Phase 5 Raw (Gzip) | Phase 6B Raw (Gzip) | Delta |
| --- | ---: | ---: | ---: |
| `index-*.js` | 270.96 kB (85.05 kB) | **280.98 kB (88.06 kB)** | +10.02 kB (+3.01 kB gzip) |
| `index-*.css` | 35.69 kB (6.98 kB) | **47.89 kB (9.32 kB)** | +12.20 kB (+2.34 kB gzip) |
| `StudioViewer-*.js` | 35.32 kB (10.90 kB) | 35.32 kB (10.90 kB) | 0 B |
| `ArExperience-*.js` | 128.92 kB (36.81 kB) | 128.92 kB (36.81 kB) | 0 B |
| `composer-*.js` | 1,042.13 kB (280.97 kB) | 1,042.13 kB (280.97 kB) | 0 B |

---

## 4. Browser Verification & Before/After Evidence

Tested live on `http://127.0.0.1:5178/` via headless webview browser at desktop (`1280×800`) and mobile (`390×844`):

- **Console errors:** `0`
- **Failed HTTP requests:** `0`
- **Filter verification:** `All` = `10`, `Indoor` = `5`, `Indoor & Patio` = `5`
- **Search & empty state:** `"radermachera"` → `1` card (`China Doll`); `"zzzzzz"` → `0` cards (`"No matching specimens"` + `Reset filters` restores `10`)
- **Navigation regression check:** `China Doll` → `/plants/china_doll?planter=harlequin_ceramic_40`; `My Arrangements` → `/ar-list`; `Catalogue` → `/`
- **Mobile 390×844 layout:** `html`/`body` width `375.2 px <= 390 px` (zero horizontal overflow); `27.62 px` clear gap between `Hortizi` brand and Pill Nav; `"Lobby Shrub-Tree"` renders in full with zero truncation.

| Viewport | Before (Phase 5) | After (Phase 6B) |
| --- | --- | --- |
| Desktop `1280×800` | [phase6b_before_desktop.png](./screenshots/phase6b_before_desktop.png) | [phase6b_after_desktop.png](./screenshots/phase6b_after_desktop.png) |
| Mobile `390×844` | [phase6b_before_mobile.png](./screenshots/phase6b_before_mobile.png) | [phase6b_after_mobile.png](./screenshots/phase6b_after_mobile.png) |

---

## 5. Known Limitations & Pending Checks

- **External font loading:** Newsreader and Figtree currently load from Google Fonts CDN; offline devices or strict CSP deployments fall back gracefully to `Georgia` / `system-ui`. Self-hosting subsetted WOFF2 files can be considered in Phase 6F if strict offline font parity is required.
- **Immersive AR unchanged in Phase 6B:** All Phase 5 WebXR safeguards (`beforexrselect` `preventDefault()` + `stopPropagation()`, button-only `authorizeAndPlace()`, `poseVersion` anchor refresh, fixed `1:1` metric scale) remain completely untouched.
- **Physical Android validation for Phase 6:** Not yet performed; will be run after Phase 6E/6F.
- **Phase 6B visual sign-off required** before starting Phase 6C (Plant Details & Planter Carousel), 6D (`My Arrangements`), 6E (AR Liquid Glass), and 6F (Final QA & local commit).
