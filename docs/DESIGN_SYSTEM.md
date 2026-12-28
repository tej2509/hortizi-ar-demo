# Hortizi Design System — Kota Stone (Light Mode Only)

- **Introduced:** Phase 6B (2026-12-28)
- **Direction:** **Botanical Editorial + Refined Soft Neumorphism** outside immersive AR; **Lightweight CSS Liquid Glass** planned for immersive AR (Phase 6E).
- **Theme:** Light mode only (dark mode explicitly excluded in Phase 6).
- **Runtime Dependencies Added:** `0`
- **WebGL Contexts Added:** `0`

---

## 1. Kota Stone Colour Palette

All tokens live in [src/styles/index.css](../src/styles/index.css) as semantic CSS custom properties.

| Role | Token | HEX | Usage |
| --- | --- | --- | --- |
| Primary | `--color-primary` | `#33402F` | Active navigation pill, primary CTAs, focus rings, key values |
| Secondary | `--color-secondary` | `#756550` | Eyebrow labels, metadata, earth accents |
| Accent | `--color-accent` | `#7B3F6B` | Prepared arrangement count badge (>0), restrained bougainvillea touches |
| Background | `--color-bg` | `#E9E8E2` | Limestone page canvas |
| Card Surface | `--color-surface` | `#F8F7F3` | Raised specimen cards, panels |
| Recessed Track | `--color-surface-recessed` | `#DFDDD5` | Inset Pill Nav, Rubber Segment & Search tracks |
| Plate Background | `--color-plate-bg` | `#D4D3CE` | Botanical thumbnail plate frame matching studio `.webp` renders |
| Primary Text | `--color-text` | `#1C1F1A` | Headings, plant names, active labels |
| Secondary Text | `--color-text-muted` | `#55584F` | Descriptions, scientific names, helper copy |
| Border | `--color-border` | `#CFCDC2` | Subtle limestone hairlines |
| Success | `--color-success` | `#3D6B35` | Ready/confirmed status badges |
| Error | `--color-error` | `#A8322D` | Destructive/error states |

Derived states cover hover (`--color-primary-hover`), pressed (`--color-primary-pressed`), soft tints (`--color-primary-soft`, `--color-accent-soft`, `--color-success-soft`, `--color-error-soft`), warning tokens, and disabled tokens.

---

## 2. Typography

- **Display / Editorial Serif (`--font-display`):** `Newsreader` (optical size variable, weights 400–600, roman + italic) → fallback `Georgia, 'Iowan Old Style', 'Times New Roman', serif`.
  - Used for brand wordmark, page display headings, plant common names, and **verified** scientific names (italic).
  - *Honesty guard:* `hasVerifiedScientificName()` prevents placeholder labels such as `"Indoor Ficus / Shrub Specimen"` (`lobby_shrub`) from rendering as italic taxonomy.
- **UI Sans (`--font-sans`):** `Figtree` (weights 400–700) → fallback `system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`.
  - Used for navigation, filters, search, buttons, metadata, and body copy.
- **Loading Strategy:** Google Fonts `<link rel="preconnect">` + `display=swap` (zero npm dependencies, automatic browser WOFF2 subsetting, instant system-font fallback when offline).

---

## 3. Spacing, Radii & Soft-Neumorphism Elevation

- **Spacing scale:** `4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px` (`--space-1`..`--space-7`).
- **Radii:** `8px` (`--radius-sm`), `14px` (`--radius-md`), `20px` (`--radius-lg`), `9999px` (`--radius-pill`).
- **Single elevation system:**
  - `.kota-card` (`--shadow-raised` + crisp white top-edge highlight `rgba(255,255,255,0.62)`)
  - `.kota-inset-track` (`--shadow-inset` + soft limestone border)
  - Desktop-only hover lift (`--shadow-raised-hover`) strictly inside `@media (hover: hover) and (pointer: fine)`
- **Motion & Accessibility:**
  - Minimum interactive touch targets of `38–44px+`.
  - Visible `2px solid #33402F` focus rings with `2px` offset.
  - All transforms/sheen/thumb transitions disabled under `@media (prefers-reduced-motion: reduce)`.

---

## 4. Adapted React Bits Patterns & Licensing Attribution

License verified in [PHASE_6A_UI_EVALUATION.md](./reports/PHASE_6A_UI_EVALUATION.md): **MIT + Commons Clause License Condition v1.0** (`Copyright (c) 2026 David Haz`).

| Component | Source Pattern | Phase | Implementation |
| --- | --- | --- | --- |
| `PillNavigation.tsx` | React Bits `PillNav` | 6B–6D | Zero-dep CSS sliding pill thumb (`offsetLeft`/`offsetWidth`, key-change-only animation) + `aria-current="page"` + `ResizeObserver` |
| `CatalogueFilterBar.tsx` | React Bits `RubberSegment` | 6B/6D | Zero-dep CSS spring thumb (`offsetLeft`/`offsetWidth`, value-change-only animation), `role="radiogroup"`, arrow-key navigation |
| `PlantTile.tsx` | React Bits `SpotlightCard` | 6B/6C | Desktop-only (`pointerType === 'mouse'`) CSS variable radial sheen, zero RAF, `view-transition-name` hero source |
| `PlanterPicker.tsx` | React Bits `Carousel` | 6C | Zero-dep CSS scroll-snap carousel on mobile (`< lg`), 2-col grid on desktop (`>= lg`), no autoplay/loop, clamped keyboard nav |
| `ArrangementCard.tsx` | React Bits `AnimatedList` | 6D | Finite CSS `kota-row-enter`/`kota-row-exit` transitions, explicit `Edit`/`Duplicate`/`Remove`, NO swipe-to-delete |
| `HoldButton.tsx` | React Bits `HoldButton` | 6D | Pure CSS `scaleX` `650 ms` hold fill + accessible tap/keyboard `Confirm clear`/`Cancel` alternative |
| `.specular-btn` | React Bits `SpecularButton` | 6D/6E | Visual-only CSS gradient + hover sheen (`Start AR`, `Start AR Session`), zero WebGL2, zero click delay for XR activation |
| `LiquidGlassSurface.tsx` | React Bits `FluidGlass` (CSS only) | 6E | Progressive `@supports (backdrop-filter)` translucent forest surface w/ dark readable fallback, `data-ar-ui="true"`, zero WebGL2/shaders |
| `ArContextToolbar.tsx` | React Bits `BubbleMenu` (CSS only) | 6E | Pure CSS pop-in pill toolbar (`Move`, `Rotate`, `Lock`/`Unlock`, `Remove`, `Deselect`), zero GSAP, `44–54px` touch targets |
| `ArFloatingHeader.tsx` / `ArArrangementSheet.tsx` / `ArRotationPanel.tsx` / `ArExitDialog.tsx` | Native | 6E | Contextual WebXR DOM Overlay controls prioritizing camera visibility; diagnostics tucked inside `⋮` overflow menu |
| `viewTransition.ts` | Native View Transitions API | 6C | Morphs `hortizi-plant-hero` plate with `flushSync`, handles `ready`/`updateCallbackDone`/`finished` aborts, CSS fade fallback, respects `prefers-reduced-motion` |
| `SearchField.tsx` | Native | 6B | Soft-inset search input, `Escape` clear, `aria-live` result count |
| Inline `Icons.tsx` | Lucide-inspired SVG | 6B–6D | Zero npm icon dependencies |
