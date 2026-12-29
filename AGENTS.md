# AGENTS.md — Architectural Safeguards for Hortizi AR

Read this file before modifying code in `hortizi-ar-demo`.

## Critical Invariants (Do Not Break)

1. **Explicit button-only AR placement**
   - Placement occurs **only** when the user taps the dedicated **Place** button calling `authorizeAndPlace()` in `src/store/useArSceneStore.ts`.
   - Never re-add a global `session.addEventListener('select', ...)` handler.
   - Maintain hit-test freshness (`DEFAULT_STALE_HIT_MS = 750`), debounce (`350 ms`), and strict `1:1` `preparedId` uniqueness.

2. **DOM Overlay gesture isolation**
   - Every interactive AR control, toolbar, sheet, slider, menu, and dialog must carry `data-ar-ui="true"` (via `LiquidGlassSurface` or explicitly).
   - Keep the capture-phase `beforexrselect` listener in `src/components/ar-ui/ArSessionScene.tsx` calling **both** `event.preventDefault()` and `event.stopPropagation()`.

3. **Store-enforced object locking**
   - `locked: boolean` on `PlacedArrangement` must remain enforced inside `useArSceneStore` mutators (`startReposition`, `confirmReposition`, `rotateObjectByDeg`, `setObjectRotationDeg`, `resetObjectRotation`, `removeArrangement`, `clearUnlocked`).
   - Locked objects stay selectable so users can `Unlock` them; `clearSession()` on AR exit always releases everything.

4. **Real-world `1:1` metric scale**
   - Standard AR mode keeps `scale: 1`. Do not add arbitrary pinch-to-resize.
   - Composition uses `ArrangementGroup → PlanterGroup + PlantMountGroup → PlantGroup` via the planter's `plant_anchor` node (`src/scene/composition/composer.ts`).

5. **XR anchor lifecycle & resource cleanup**
   - Keep `poseVersion`, `anchorGenRef`, stale-anchor `.delete()`, and unmount cleanup in `src/components/ar-ui/ArPlacedItem.tsx`.
   - Never call `store.destroy()` inside React effect cleanup in `ArExperience.tsx` (breaks React 19 StrictMode remounts).
   - Preserve ref-counted sharing and disposal in `src/assets/assetManager.ts`.

6. **Prepared-list persistence vs spatial layout persistence**
   - `src/store/usePreparedStore.ts` (`hortizi.prepared-arrangements.v1`) persists **only** pre-AR `{ id, plantId, planterId }` pairings.
   - Floor placements are temporary per session; do not claim cross-session spatial persistence until Phase 7 implements calibration/persistence.

7. **AR performance & rendering budget**
   - Only **two** `<Canvas>` instances exist (`StudioViewer.tsx`, `ArExperience.tsx`). Never add decorative WebGL/WebGL2 canvases or optical refraction shaders to UI controls.
   - Keep `StudioViewer` and `ArExperience` lazily imported and `ArUiPreview.dev.tsx` gated behind `import.meta.env.DEV`.
   - Keep `emulate: false` by default (`?xr-emulate=1` is dev-only).

## Protected Git Refs

- Do **not** force-push or delete `main`, `release/ar-beta`, `backup/legacy-ar-demo`, or `v0.1.0-beta`.
- Target feature branches at `develop` and run `npm run typecheck && npm run lint && npm run test && npm run validate:assets && npm run build`.
