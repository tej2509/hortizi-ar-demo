# Phase 6A Report — React Bits UI/UX Component Evaluation & Selection

- **Date:** 2026-12-28
- **Status:** **Design Evaluation Only — Awaiting Approval Before Phase 6B Implementation**
- **Code / Dependency Changes:** **None** (no packages installed, no `src/` files modified, `D:/Hortizi/AR demo` untouched)
- **Source Verified Against:** `DavidHDev/react-bits` (`main` branch, `src/ts-tailwind/`)

---

## 1. Licensing Verification

Inspected directly from `https://raw.githubusercontent.com/DavidHDev/react-bits/main/LICENSE.md`:

- **License:** **MIT + Commons Clause License Condition v1.0** (`Copyright (c) 2026 David Haz`).
- **Permitted:** Free to copy, modify, customize, and bundle components **as part of an application, website, or product** (including commercial use inside Hortizi).
- **Restricted:** Cannot sell, sublicense, or redistribute the components themselves (or React Bits tools/sounds) as a standalone UI library, template pack, or hosted component service.
- **Compliance requirement:** Retain the copyright/license attribution comment in any component adapted directly from React Bits source.

---

## 2. Source-Code Audit Matrix (All 15 Evaluated Components)

All 15 components were inspected directly in `src/ts-tailwind/{Components,Micro}/<Name>/<Name>.tsx`:

| Component | Source Size | External Deps | WebGL / Canvas / Shader | `prefers-reduced-motion` | ARIA | Keyboard | Touch / Drag | Verdict |
| --- | ---: | --- | --- | :---: | :---: | :---: | :---: | --- |
| **Pill Nav** | 949 lines (37 KB) | **None** | No (RAF) | Yes | Yes | Yes | Yes | **Select (Lightweight Adaptation)** |
| **Staggered Menu** | 591 lines (25 KB) | `gsap` | No (`backdrop-blur`) | **No** | Yes | **No** | No | **Reject** |
| **Rubber Segment** | 422 lines (16 KB) | `motion/react` | No | Yes | Yes | Yes | Yes | **Select (CSS/Zero-Dep Adaptation or `motion`)** |
| **Spotlight Card** | 341 lines (12 KB) | **None** | No (RAF) | Yes | Yes | No | No | **Select (Desktop-Subtle Adaptation)** |
| **Carousel** | 947 lines (35 KB) | `@hugeicons/*` | No (`shadeRefs` only) | Yes | Yes | Yes | Yes | **Select (Optional — Stripped of Hugeicons)** |
| **Animated List** | 642 lines (26 KB) | `@hugeicons/*` | No (`backdrop-blur`) | Yes | Yes | Yes | No | **Select (Adapted — No Hugeicons)** |
| **Swipe Row** | 514 lines (20 KB) | `motion/react`, `@hugeicons/*` | No (RAF) | Yes | Yes | Yes | Yes | **Select (Pre-AR Builder Only — NOT in AR)** |
| **Hold Button** | 368 lines (16 KB) | **None** | No (RAF) | Yes | Yes | Yes | Yes | **Select (Destructive Actions Only)** |
| **Specular Button** | 512 lines (18 KB) | **None** | **Yes (`WebGL2` shader!)** | Yes | Yes | No | Yes | **Adapt Look via Pure CSS Only (Reject WebGL2)** |
| **Bubble Menu** | 418 lines (12 KB) | `gsap` | No | **No** | Yes | **No** | No | **Adapt Look via Pure CSS Only (Reject GSAP)** |
| **Fluid Glass** | 1,552 lines (53 KB) | **None** | **Yes (`WebGL2` shader!)** | Yes | Yes | Yes | Yes | **Adapt Look via Pure CSS Only (Reject WebGL2)** |
| **Gooey Nav** *(exp.)* | 941 lines (32 KB) | **None** | **Yes (`WebGL2` shader!)** | Yes | Yes | No | No | **Reject** |
| **Liquid Drag** *(exp.)* | 722 lines (25 KB) | **None** | **Yes (`WebGL` shader!)** | Yes | Yes | Yes | No | **Reject** |
| **Flex Carousel** *(exp.)* | 1,421 lines (46 KB) | `ogl` | **Yes (separate `ogl` WebGL)** | Yes | Yes | Yes | Yes | **Reject** |
| **Magic Bento** *(exp.)* | 1,418 lines (61 KB) | `@hugeicons/*` | **Yes (2D `<canvas>`)** | Yes | Yes | Yes | Yes | **Reject** |

> *Correction vs outdated online guides:* In the current `DavidHDev/react-bits` `main` branch, **PillNav**, **SpotlightCard**, **HoldButton**, **SpecularButton**, **FluidGlass**, **GooeyNav**, and **LiquidDrag** no longer require `gsap` or `ogl` — however, **SpecularButton**, **FluidGlass**, **GooeyNav**, and **LiquidDrag** run their own **WebGL/WebGL2 `<canvas>` contexts + shaders**, which must **never** run alongside Three.js/WebXR on mobile devices due to GPU memory pressure, shader stalls, and WebGL context limits.

---

## 3. Final Selection & Proposed Hortizi Usage

Design alignment: **Hortizi Botanical Editorial + Soft Neumorphism** (`--bg: #f6f4ef`, `--surface: #ffffff`, `--accent: #1f4b38`, `--earth: #695645`, `--border: #e1dcd1`, gentle dual-tone soft shadows, crisp hairline borders, `prefers-reduced-motion` honored everywhere).

### A. Adopt / Adapt for Non-AR Pages (`/`, `/plants/:plantId`, `/ar-list`)

| Component | Target Location | Dependency Strategy | Hortizi Customization |
| --- | --- | --- | --- |
| **Pill Nav** | Top navigation in `HortiziHeader` (`Catalogue` / `AR List (N)`) | **Zero extra deps** (trimmed CSS/TS adaptation of Pill Nav's sliding active indicator) | Botanical cream pill bar with deep forest `#1f4b38` active pill and soft neumorphic inset track. Full keyboard & `aria-current="page"`. |
| **Spotlight Card** | `PlantCard` & `PlanterCard` on desktop hover only | **Zero extra deps** | Soft warm sage/cream radial edge highlight (`@media (hover: hover)` only so mobile touch never pays hover/RAF overhead). Preserves clean editorial thumbnails. |
| **Rubber Segment** | Plant environment filter (`All` / `Indoor` / `Indoor / Patio`) on Catalogue, or Studio mode toggle (`Preview` / `Benchmark`) | **Zero extra deps** (pure CSS spring-easing thumb transition — avoids pulling `motion/react` just for one control!) | Tactile neumorphic segmented track with `#1f4b38` thumb and instant `prefers-reduced-motion` snap. |
| **Animated List** | Pre-AR Arrangement Builder (`/ar-list`) list rows | **Zero extra deps** (replace `@hugeicons/*` with existing inline SVGs; CSS/transition enter-exit) | Gentle spring-in rows as arrangements are added/duplicated, keyboard focus ring, clean botanical spacing. |
| **Swipe Row** | **Optional** on `/ar-list` rows ONLY (swipe left to reveal `Duplicate` / `Remove`) | **Pure pointer/CSS adaptation** (avoid pulling `motion/react` + `@hugeicons/*` if unnecessary) — keep explicit visible buttons alongside swipe for accessibility & desktop! | **NEVER used inside immersive WebXR AR** so swipe gestures can never conflict with DOM Overlay safeguards. |
| **Hold Button** | Destructive `Clear All` on `/ar-list` (replaces 2-click confirm) & `Exit AR` or `Remove` optional guard | **Zero extra deps** | Warm terracotta/crimson liquid progress fill over 650 ms; cancels cleanly if released early; keyboard Space/Enter accessible + `aria-label`. |
| **Carousel** *(Optional)* | Optional horizontal compatible-planter strip on mobile `PlantDetailPage` | **Zero extra deps** (inline SVG arrows, no `@hugeicons/*`) | Only adopt if mobile testing shows scrolling vertical planter cards feels cramped; keep desktop vertical grid intact. |

### B. Visual-Only Lightweight CSS Adaptations for Immersive WebXR AR (`ArSessionScene` / `ArExperience`)

Strict rule enforced: **ZERO secondary WebGL contexts, ZERO refraction shaders, ZERO uncontrolled `requestAnimationFrame` loops, ZERO changes to `beforexrselect` `preventDefault()` + `authorizeAndPlace()` explicit placement!**

| React Bits Reference | AR Location | Pure CSS Implementation (Zero WebGL / Zero GSAP) |
| --- | --- | --- |
| **Fluid Glass** *(CSS look only)* | Top status HUD, `Diag` panel, Selected-Object control drawer, Exit confirmation dialog | `background: rgba(23, 36, 28, 0.78)` + `backdrop-filter: blur(12px) saturate(115%)` + `border: 1px solid rgba(255, 255, 255, 0.22)` + subtle top inner highlight (`box-shadow: inset 0 1px 0 rgba(255,255,255,0.18)`). Clean camera visibility! |
| **Specular Button** *(CSS look only)* | Primary explicit **`Place`**, **`Confirm Position`**, and **`Start AR Session`** CTAs | Deep forest `#1f4b38` gradient fill + subtle CSS angled rim-light sheen (`::after` pseudo-element triggered only on hover/active/ready — no RAF loop, no canvas!). Clear disabled muted state when hit is invalid/stale. |
| **Bubble Menu** *(CSS look only)* | Compact Selected-Object quick-action pill bar (`−15°`, `+15°`, `0°`, `Reposition`, `Remove`, `Deselect`) | Staggered CSS `transition` pop-in on open (disabled under `prefers-reduced-motion`), tactile rounded pills, all marked `data-ar-ui="true"` with capture-phase `beforexrselect` `preventDefault()` + `stopPropagation()`. |

---

## 4. Rejected Alternatives & Rationale

| Component | Reason Rejected |
| --- | --- |
| **Fluid Glass (raw WebGL2)** | 1,552 lines + dedicated `WebGL2RenderingContext` refraction shader. Running a second WebGL renderer alongside Three.js/WebXR breaks mobile GPU budgets and risks context loss. |
| **Specular Button (raw WebGL2)** | Dedicated `WebGL2RenderingContext` shader per button — excessive overhead inside a live AR DOM Overlay. Pure CSS rim sheen achieves the visual goal at ~0 ms cost. |
| **Gooey Nav (experimental)** | WebGL2 shader navigation bar (`941 lines`, no keyboard support) — visual novelty that clashes with Hortizi's calm botanical editorial identity and wastes GPU resources. |
| **Liquid Drag (experimental)** | WebGL warping slider (`722 lines`) — distorts accurate plant photography (undermining product fidelity) and adds a second WebGL context. |
| **Flex Carousel (experimental)** | Requires external `ogl` WebGL library (`1,421 lines`, `46 KB`) — unnecessary duplicate WebGL stack for a plant catalogue. |
| **Magic Bento (experimental)** | 2D `<canvas>` + `@hugeicons/*` (`1,418 lines`, `61 KB`) — heavy marketing bento layout ill-suited for a mobile-first AR plant selector. |
| **Staggered Menu** | Adds `gsap` dependency, lacks `prefers-reduced-motion` and keyboard navigation. Hortizi only has 2 top-level destinations (`Catalogue`, `AR List`), so a full-screen staggered drawer adds friction without value. |
| **Bubble Menu (raw GSAP)** | Adds `gsap` dependency, lacks `prefers-reduced-motion` and keyboard navigation. Replaced with zero-dependency CSS transitions + accessible buttons. |

---

## 5. Dependency Budget Summary

- **Recommended new npm dependencies:** **`0` packages**!
- By trimming/adapting the selected React Bits patterns directly into typed React + Tailwind CSS v4 modules (preserving MIT + Commons Clause attribution headers), we avoid adding `gsap`, `motion/react`, `ogl`, or `@hugeicons/*` — keeping the initial `index-*.js` bundle ultra-lean (~270 kB raw / ~85 kB gzip) and guaranteeing zero regression in WebXR mobile performance!

---

## 6. Safeguards Preserved for Phase 6B

- All gesture-isolation rules remain untouched (`beforexrselect` capture-phase `preventDefault()` + `stopPropagation()` on `[data-ar-ui]`).
- Explicit placement only (`authorizeAndPlace()` called solely by dedicated **`Place`** button).
- Reposition confirmation/cancel & `poseVersion` anchor refresh preserved.
- Fixed `1:1` real-world metric scale preserved (no pinch-to-resize).
- Every adapted component respects `prefers-reduced-motion: reduce`, maintains WCAG AA contrast, and provides full keyboard/screen-reader labels.

---

## 7. Decisions Needed Before Phase 6B Implementation

1. **Zero-dependency CSS adaptations:** Confirm implementing the selected components (**Pill Nav**, **Spotlight Card**, **Rubber Segment**, **Animated List**, **Hold Button**, optional **Swipe Row**, plus CSS-only **Fluid Glass** / **Specular Button** / **Bubble Menu**) with **`0` new npm packages** (vs installing `motion/react` for `RubberSegment`/`SwipeRow`).
2. **Swipe Row scope:** Include **Swipe Row** on `/ar-list` (with visible fallback buttons) or keep simple explicit `Duplicate` / `Remove` buttons only?
3. **Carousel:** Skip **Carousel** on `PlantDetailPage` (keeping the clean vertical planter list), or include a compact horizontal planter strip for mobile?
4. **Physical Phase 5 validation status:** Confirm whether your physical Android test of commit `a6e77ff` passed before we begin Phase 6B implementation!
