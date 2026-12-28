# Phase 6 Report — UI/UX Redesign (Phases 6A–6E Complete)

- **Date:** 2026-12-28
- **Status:** **Phase 6E Implementation & Automated/Preview Verification Complete — Awaiting User Approval & Physical Android Validation Before Phase 6F**
- **Local Checkpoints:** Phase 5 `a6e77ff` → Phase 6B `756cc08` → Phase 6C `d6e1351` → **Phase 6D `48c6b7e`** (`feat: redesign arrangement workspace and persist prepared selections`, no remote, no deployment). Phase 6E changes are ready in the working tree awaiting approval.
- **Original Reference Project (`D:/Hortizi/AR demo`):** **Verified unchanged** (`HEAD=8a362a49611762181b9774f4cd57c3325c9e8270`, working tree `?? .spannercg/`)

---

## 1. Milestone Status Overview

| Sub-phase | Scope | Status |
| --- | --- | --- |
| **Phase 6A** | React Bits 15-component source-code & licensing audit | **Completed** ([PHASE_6A_UI_EVALUATION.md](./PHASE_6A_UI_EVALUATION.md)) |
| **Phase 6B** | Kota Stone tokens, typography, Pill Nav, Catalogue redesign | **Completed & Committed (`756cc08`)** |
| **Phase 6C** | Plant Details split/sticky layout, View Transitions API, PlanterPicker carousel | **Completed & Committed (`d6e1351`)** |
| **Phase 6D** | `My Arrangements` workspace, validated `localStorage` persistence, Animated List, Hold Button, Specular CSS `Start AR` | **Completed & Committed (`48c6b7e`)** |
| **Phase 6E** | Immersive AR lightweight CSS Liquid Glass redesign, contextual UI states, object locking | **Completed — Awaiting Approval & Physical Android Validation** |
| **Phase 6F** | Full Phase 5 vs 6 QA, performance benchmarking, final commit | Pending approval |

---

## 2. Phase 6E Before vs After AR Interface Comparison

| Aspect | Phase 5 AR Overlay | Phase 6E Liquid Glass AR Overlay |
| --- | --- | --- |
| **Top navigation** | Stacked verbose dark status card + `Exit AR` + permanent `Diag` button | Single compact floating pill bar: `Exit` · concise status dot pill · `⋮` overflow menu |
| **Diagnostics** | Permanent `Diag` button floating on screen | Hidden inside `⋮` overflow menu (preserves `?ar-debug=1` default); `useFrame` sampling runs **only** while open |
| **Prepared selector** | Always-visible horizontal card strip | Collapsible bottom sheet (collapsed single row by default showing active plant thumbnail, name & remaining count) |
| **Selected controls** | Permanent rotation slider + `Reposition` + `Remove` stacked together | **Bubble Menu** pill toolbar (`Move`, `Rotate`, `Lock`/`Unlock`, `Remove`, `Deselect`); rotation panel opens **only** when `Rotate` is tapped |
| **Object locking** | Not implemented | **Store-enforced** `locked` flag blocking move, rotate, reset, remove, and `Clear Unlocked`; stays selectable for `Unlock` |
| **Exit dialog** | Basic inline alert box | Centered Liquid Glass `alertdialog` clearly separating temporary floor placement from saved prepared list |
| **AR launcher** | Generic bordered card | Matching Kota Stone Newsreader/Figtree launcher + Specular CSS `Start AR Session` CTA |
| **Camera viewport** | Cluttered top/bottom controls | Minimal floating pills maximizing unobstructed camera visibility |

---

## 3. New Modular Components & Architecture

Zero rewrites to XR session management, hit testing, anchors, asset loading, or plant-planter composition. Presentation-only UI state (`sheetExpanded`, `rotationOpen`, `overflowOpen`, `confirmExit`, `showDiag`) is decoupled inside `ArSessionScene.tsx` so opening/closing any panel never remounts `ArPlacedItem`, reloads GLBs, recreates anchors, or restarts WebXR.

| File | Responsibility |
| --- | --- |
| [src/components/ar-ui/LiquidGlassSurface.tsx](../../src/components/ar-ui/LiquidGlassSurface.tsx) | Reusable CSS-only Liquid Glass surface (`data-ar-ui="true"` stamped on every surface; `@supports (backdrop-filter)` progressive enhancement with readable translucent fallback) |
| [src/components/ar-ui/ArFloatingHeader.tsx](../../src/components/ar-ui/ArFloatingHeader.tsx) | Minimal `Exit` · status dot pill · `⋮` overflow menu (`Show/Hide Diagnostics`, `Clear Unlocked`, scale note) |
| [src/components/ar-ui/ArArrangementSheet.tsx](../../src/components/ar-ui/ArArrangementSheet.tsx) | Collapsible prepared-arrangement bottom sheet (prepared entries only, `Placed` / `Locked` / `Ready` indicators, bounded max-height scroll) |
| [src/components/ar-ui/ArContextToolbar.tsx](../../src/components/ar-ui/ArContextToolbar.tsx) | Bubble Menu-inspired contextual toolbar (`Move`, `Rotate`, `Lock`/`Unlock`, `Remove`, `Deselect`) — pure CSS, zero GSAP |
| [src/components/ar-ui/ArRotationPanel.tsx](../../src/components/ar-ui/ArRotationPanel.tsx) | Dedicated Y-axis rotation panel (`−15°`, slider, `+15°`, `Reset`, `Done`) shown **only** when `Rotate` is selected |
| [src/components/ar-ui/ArExitDialog.tsx](../../src/components/ar-ui/ArExitDialog.tsx) | Accessible `alertdialog` exit confirmation |
| [src/components/ar-ui/ArUiPreview.dev.tsx](../../src/components/ar-ui/ArUiPreview.dev.tsx) | **Dev-only** (`import.meta.env.DEV`) UI overlay preview harness — verified **100% tree-shaken out of production `dist/`** |

Adapted React Bits attribution (`MIT + Commons Clause License Condition v1.0, Copyright (c) 2026 David Haz`) preserved in source comments and [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md).

---

## 4. Object Locking & Gesture Isolation Safeguards

- **Store-level enforcement ([src/store/useArSceneStore.ts](../../src/store/useArSceneStore.ts)):**
  - `locked: boolean` added to `PlacedArrangement` (default `false`).
  - `setObjectLocked()` / `toggleObjectLock()` preserve `position`, `yawRad`, `scale: 1`, `anchorStatus`, and `poseVersion`.
  - When `locked === true`: `startReposition()`, `confirmReposition()`, `rotateObjectByDeg()`, `setObjectRotationDeg()`, `resetObjectRotation()`, and `removeArrangement()` all return `false` without mutating state.
  - `selectPlaced()` continues to allow selecting locked objects so users can inspect or `Unlock` them.
  - `clearUnlocked()` deletes only unlocked items while preserving locked items; `clearSession()` on AR exit always cleans up all items, handles, and anchors.
  - Selection ring inside [ArPlacedItem.tsx](../../src/components/ar-ui/ArPlacedItem.tsx) shifts subtly from green `#3D6B35` to warm Kota stone `#A6967A` when locked (zero extra draw calls).
- **Phase 5 gesture isolation preserved intact:**
  - `[data-ar-ui="true"]` on every interactive AR control, menu, sheet, slider, and dialog.
  - Capture-phase `beforexrselect` calling BOTH `event.preventDefault()` and `event.stopPropagation()`.
  - Global `session.addEventListener('select')` placement remains permanently removed.
  - Explicit button-only `authorizeAndPlace()` with `750 ms` stale-pose guard, `350 ms` debounce, and strict `1:1` `preparedId` uniqueness.

---

## 5. Automated Verification & Bundle Deltas

| Check | Result |
| --- | --- |
| `npm run typecheck` | Exit `0` |
| `npm run lint` (`oxlint src tests`) | Exit `0` (`0` warnings, `0` errors across 70 files) |
| `npm run test` (`vitest run`) | Exit `0` (**11 files / 62 tests passed**, incl. comprehensive store-level lock tests in [arSceneStore.test.ts](../../tests/unit/arSceneStore.test.ts)) |
| `npm run validate:assets` | Exit `0` (16/16 GLBs, 3/3 Draco decoders, 6/6 `plant_anchor` nodes) |
| `npm run build` (`vite build`) | Exit `0` (`3.07 s`) |
| Production `dist/` dev-preview check | `Select-String "Dev UI Preview"` returned **0 matches** (completely tree-shaken) |
| New npm runtime dependencies | **`0`** |
| New WebGL rendering contexts | **`0`** |

### Bundle Size Comparison (Phase 5 → 6D → 6E)

| Asset | Phase 5 (`a6e77ff`) | Phase 6D (`48c6b7e`) | Phase 6E (Current) | Δ vs 6D |
| --- | ---: | ---: | ---: | ---: |
| `index-*.js` | 270.96 kB (85.05 gz) | 307.59 kB (93.36 gz) | **309.63 kB (93.69 gz)** | +2.04 kB (+0.33 kB gz) |
| `index-*.css` | 35.69 kB (6.98 gz) | 58.14 kB (11.02 gz) | **62.25 kB (11.87 gz)** | +4.11 kB (+0.85 kB gz) |
| `ArExperience-*.js` *(lazy)* | 128.92 kB (36.81 gz) | 128.92 kB (36.81 gz) | **138.55 kB (39.43 gz)** | +9.63 kB (+2.62 kB gz) |
| `StudioViewer-*.js` *(lazy)* | 35.32 kB (10.90 gz) | 35.56 kB (10.89 gz) | **35.55 kB (10.88 gz)** | −0.01 kB |
| `composer-*.js` *(lazy)* | 1,042.13 kB (280.97 gz) | 1,042.13 kB (280.97 gz) | 1,042.13 kB (280.97 gz) | 0 B |

---

## 6. Verification Scope (Clearly Separated)

### A. Verified via Automated Tests & Headless Desktop/Mobile Browser
- `My Arrangements` (`?xr-emulate=1`) → Specular CSS `Start AR (2)` → Kota Stone AR Launcher → clean error classification when desktop Chromium reports OpenXR VR support (bypassing `@react-three/xr` `injectEmulator`) → `Cancel` returns with both prepared items preserved (**`0` console errors**, **`0` failed HTTP requests**).
- Dev-only UI overlay preview (`?ar-ui-preview=1&state=...`, **NOT live WebXR camera**):
  - **Caught & fixed during visual QA:** removed `opacity: 0` animation delay on `ArContextToolbar` Bubble pills (ensuring all 4 buttons paint cleanly at `t=0` across software/mobile compositors), strengthened `Remove` button contrast, deepened `.liquid-glass` / `.liquid-glass-strong` base opacity for bright environments, and locked `document.body.style.overflow = 'hidden'` while the AR screen is mounted.
- Verified host-observed screenshots archived:
  - [phase6e_ar_error_diag_mobile.png](./screenshots/phase6e_ar_error_diag_mobile.png) (`My Arrangements` w/ enabled Specular `Start AR (2)`)
  - [phase6e_state_scanning.png](./screenshots/phase6e_state_scanning.png) (Dev UI Preview — collapsed scanning state)
  - [phase6e_state_rotating.png](./screenshots/phase6e_state_rotating.png) (Dev UI Preview — rotation panel settled state)

### B. Known Liquid Glass & Environment Limitations
- **`backdrop-filter` cost & support:** Applied sparingly only to small floating pills/sheets (`blur(12–14px)`) with readable opaque-translucent fallback (`@supports`). Physical mid-range Android FPS impact (`< 5%` target vs Phase 5) is **unmeasured** until device validation.
- **No desktop WebXR camera feed:** Headless Chromium's OpenXR stub skips `@react-three/xr`'s `iwer` emulator (`if (ar || vr) return false`), so full in-session hit-testing, reticle, DOM Overlay interaction, and multi-object visuals require **physical Android Chrome**.
- **No CPU/RAM hardware claims:** Only bundle size, draw-call count parity (0 new passes), and zero extra WebGL contexts are claimed from desktop checks.

### C. Pending Physical Android Regression Checklist (NOT Yet Executed)
- [ ] Launch AR from `My Arrangements` using Specular `Start AR` button
- [ ] Verify uncluttered floating top bar (`Exit` · status pill · `⋮`) and live camera visibility
- [ ] Expand, scroll, and select inside `ArArrangementSheet` — **confirm 0 accidental placements**
- [ ] Place ≥3 prepared arrangements explicitly via `Place` button
- [ ] Select object → verify Bubble Menu (`Move`, `Rotate`, `Lock`, `Remove`, `Deselect`)
- [ ] Open `Rotate` panel → test `−15°`, slider, `+15°`, `Reset`, `Done`
- [ ] Tap `Lock` → confirm `Move`/`Rotate`/`Remove` disable and selection ring turns warm stone; confirm `Clear Unlocked` keeps locked items intact
- [ ] Tap `Unlock` → verify `Move` (`Confirm Position` + `Cancel`) and `Remove` + intentional re-placement work
- [ ] Open `⋮` → toggle `Show Diagnostics` / verify `?ar-debug=1` → verify FPS/tris readout
- [ ] Confirm Exit dialog appears with placed items and prepared list survives exit
- [ ] Measure perceived FPS and visual readability in bright outdoor / dim indoor lighting
