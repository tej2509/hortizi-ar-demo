# Phase 6 Report — UI/UX Redesign (Phases 6A–6D Complete)

- **Date:** 2026-12-28
- **Status:** **Phase 6D Implementation & Desktop/Mobile Browser Verification Complete — Awaiting User Approval Before Phase 6E**
- **Local Checkpoints:** Phase 5 `a6e77ff` → Phase 6B `756cc08` → **Phase 6C `d6e1351`** (`feat: redesign plant details and shared-element navigation`, no remote, no deployment). Phase 6D changes are ready in the working tree awaiting approval.
- **Original Reference Project (`D:/Hortizi/AR demo`):** **Verified unchanged** (`HEAD=8a362a49611762181b9774f4cd57c3325c9e8270`, working tree `?? .spannercg/`)

---

## 1. Milestone Status Overview

| Sub-phase | Scope | Status |
| --- | --- | --- |
| **Phase 6A** | React Bits 15-component source-code & licensing audit | **Completed** ([PHASE_6A_UI_EVALUATION.md](./PHASE_6A_UI_EVALUATION.md)) |
| **Phase 6B** | Kota Stone tokens, typography, Pill Nav, Catalogue redesign | **Completed & Committed (`756cc08`)** |
| **Phase 6C** | Plant Details editorial split/sticky layout, View Transitions API, PlanterPicker carousel | **Completed & Committed (`d6e1351`)** |
| **Phase 6D** | `My Arrangements` workspace, validated `localStorage` persistence, Animated List, Hold Button, Specular CSS `Start AR` | **Completed — Awaiting Approval** |
| **Phase 6E** | Immersive AR lightweight CSS Liquid Glass redesign, Bubble Menu toolbar, `Lock`/`Unlock` | Pending approval |
| **Phase 6F** | Full Phase 5 vs 6 performance, bundle, memory & regression sign-off + local commit | Pending approval |

---

## 2. Phase 6D Summary & Architectural Decisions

Implemented with **zero new npm runtime dependencies**, **zero additional WebGL contexts**, **zero GLB downloads on `/ar-list`**, and **no swipe-to-delete**:

- **Validated Prepared-List Persistence ([src/store/usePreparedStore.ts](../../src/store/usePreparedStore.ts), [src/App.tsx](../../src/App.tsx)):**
  - Persists *only* the pre-AR prepared arrangement list (`{ id, plantId, planterId }`) under `hortizi.prepared-arrangements.v1` (`PREPARED_SCHEMA_VERSION = 1`). Does **not** implement spatial layout saving or physical restoration (scheduled for Phase 7).
  - Pure exported validators (`serializePreparedList`, `parseAndValidatePreparedList`): rejects malformed JSON or wrong schema versions safely, drops unknown/missing plant or planter IDs with a dismissible recovery banner, normalizes legacy plant aliases via `findPlantById()`, regenerates unique IDs if duplicates are ever stored, and syncs sequence counter so future IDs never collide.
  - `clearAll()` intentionally removes the persisted storage key and resets any hydration notice.
- **Personal Landscaping Workspace ([src/pages/ArrangementBuilderPage.tsx](../../src/pages/ArrangementBuilderPage.tsx)):**
  - Zero e-commerce/pricing/checkout language.
  - Calm empty state (`kota-card`, leaf emblem, balanced Newsreader heading `"No arrangements prepared yet"`, `+ Browse Plant Catalogue` CTA) and populated state with summary (`N arrangements prepared · M species · Scale locked at 1:1 metric`).
  - Clear navigation to `Back to Catalogue`, `+ Add Plant`, `Edit` (opens `/plants/:id?planter=<id>` in 3D viewer), and `Start AR (N)`.
- **ArrangementCard ([src/components/builder/ArrangementCard.tsx](../../src/components/builder/ArrangementCard.tsx)):**
  - Lightweight `.webp` plant thumbnail + overlapping circular planter thumbnail (**0 GLB loads**).
  - Newsreader plant name, italic verified scientific name (honest fallback for `lobby_shrub`), index mark (`01`, `02`), verified dimensions (`plant height` + `~total height` from `plant.dimensionsM.aboveSoilHeightM + planter.soilHeightM`), inline planter `<select>`, `Override` badge if applicable, and explicit visible **`Edit`**, **`Duplicate`**, **`Remove`** buttons.
  - Finite CSS `AnimatedList`-inspired entrance (`kota-row-enter`) and exit (`kota-row-exit`, `185 ms`, skipped under `prefers-reduced-motion`). No swipe-to-delete.
- **HoldButton ([src/components/ui/HoldButton.tsx](../../src/components/ui/HoldButton.tsx)):**
  - Adapted from React Bits `HoldButton` (MIT + Commons Clause License v1.0, `Copyright (c) 2026 David Haz`) using pure CSS `scaleX` progress fill over `650 ms` (zero RAF loop).
  - Includes an **accessible explicit confirmation alternative**: brief click/tap, keyboard `Enter`/`Space`, programmatic `.click()`, or `prefers-reduced-motion` opens inline **`Confirm clear` / `Cancel`** buttons.
- **Specular Button CSS `Start AR (N)` ([src/styles/index.css](../../src/styles/index.css)):**
  - Pure CSS gradient + top rim highlight + hover-only sheen (`::after`) — **zero WebGL2, zero continuous loops, zero click delay** so WebXR transient user activation and prepared-list session snapshotting remain immediate.
  - Displayed in a raised card on desktop and a sticky bottom bar (`env(safe-area-inset-bottom)`) on mobile; disabled cleanly when the list is empty or AR is unavailable.
- **QA Bug Caught & Fixed (`PillNavigation` & `CatalogueFilterBar`):**
  - Replaced `getBoundingClientRect()` thumb calculation with layout-relative `offsetLeft` / `offsetWidth`, disabled transition on initial mount / resize / badge-count updates (animating **only** when the active tab or filter segment actually changes). Eliminated the stray pill bar overhang seen during mobile `Clear All` (`2 → 0`).

---

## 3. Automated Verification & Bundle Deltas

| Check | Result |
| --- | --- |
| `npm run typecheck` | Exit `0` |
| `npm run lint` (`oxlint src tests`) | Exit `0` (`0` warnings, `0` errors across 63 files) |
| `npm run test` (`vitest run`) | Exit `0` (**11 files / 61 tests passed**, incl. 4 new persistence/recovery tests in [preparedStore.test.ts](../../tests/unit/preparedStore.test.ts)) |
| `npm run validate:assets` | Exit `0` (16/16 GLBs, 3/3 Draco decoders, 6/6 `plant_anchor` nodes) |
| `npm run build` (`vite build`) | Exit `0` (`3.15 s`) |
| New npm runtime dependencies | **`0`** |
| New WebGL rendering contexts | **`0`** |

### Bundle Size Comparison (Phase 5 → 6B → 6C → 6D)

| Asset | Phase 5 (`a6e77ff`) | Phase 6C (`d6e1351`) | Phase 6D (Current) | Δ vs 6C |
| --- | ---: | ---: | ---: | ---: |
| `index-*.js` | 270.96 kB (85.05 gz) | 294.85 kB (90.75 gz) | **307.59 kB (93.36 gz)** | +12.74 kB (+2.61 kB gz) |
| `index-*.css` | 35.69 kB (6.98 gz) | 54.80 kB (10.47 gz) | **58.14 kB (11.02 gz)** | +3.34 kB (+0.55 kB gz) |
| `StudioViewer-*.js` | 35.32 kB (10.90 gz) | 35.56 kB (10.89 gz) | 35.56 kB (10.89 gz) | 0 B |
| `ArExperience-*.js` | 128.92 kB (36.81 gz) | 128.92 kB (36.81 gz) | 128.92 kB (36.81 gz) | 0 B |
| `composer-*.js` | 1,042.13 kB (280.97 gz) | 1,042.13 kB (280.97 gz) | 1,042.13 kB (280.97 gz) | 0 B |

---

## 4. Browser Verification & Screenshots

Verified live across desktop (`1280×800`) and mobile (`390×844`):

- **Console errors:** **`0`**
- **Failed HTTP requests:** **`0`**
- **`.glb` files requested on `/ar-list` direct load & reloads:** **`0`**
- **Functional checks passed:**
  - Empty state (`No arrangements prepared yet`, disabled `Start AR (0)`)
  - Add `China Doll` + `Areca Palm`, `Duplicate` `Areca Palm` (`3 arrangements prepared · 2 species`), inline planter `<select>` swap (`~1.78 m` total)
  - `Edit` opens `/plants/china_doll?planter=harlequin_ceramic_40`, returning preserves all entries
  - **Refresh persistence:** full `page.reload()` on desktop & mobile restored all `3` entries and exact pairings
  - Individual `Remove` (`3 → 2`), `HoldButton` tap-to-confirm (`Cancel` keeps `2`, `Confirm clear` empties to `0` and persists empty across reload)
  - **Mobile `390×844` layout:** zero horizontal overflow (`375.2 px <= 390 px`), unobstructed sticky bottom `Start AR` bar, pixel-locked `PillNavigation` thumb (`4.49 px` inside track, `1.85 px` clear of `Catalogue`, unchanged across `2 → 0` badge update)

| View | Screenshot |
| --- | --- |
| Desktop `1280×800` Empty State | [phase6d_empty_desktop.png](./screenshots/phase6d_empty_desktop.png) |
| Desktop `1280×800` Populated State | [phase6d_populated_desktop.png](./screenshots/phase6d_populated_desktop.png) |
| Mobile `390×844` Populated State | [phase6d_populated_mobile.png](./screenshots/phase6d_populated_mobile.png) |
| Mobile `390×844` Empty State (post-fix verified) | [phase6d_empty_mobile.png](./screenshots/phase6d_empty_mobile.png) |

---

## 5. Known Limitations & Pending Work

- **Prepared-list persistence only:** Physical AR placement coordinates, rotations, and spatial anchors remain temporary per session until Phase 7.
- **Physical Android checks & Phase 6E–6F:** Pending user approval. No Phase 6E work, commit of 6D, push, or Vercel deployment has been performed.
