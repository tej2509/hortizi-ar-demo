# Phase 5 Report (Revised) — Catalogue Restoration, Pre-AR Builder, Placement Bug Fix, Reposition & Rotation

- **Date:** 2026-12-28
- **Implementation Status:** **Complete — Ready for Physical Android Validation**
- **Physical Android Regression Status:** **PENDING (Not yet deployed or tested on hardware)**
- **Previous Checkpoint:** `d5a181c feat: implement multi-object AR placement and selection` (deployed at `https://hortizi-ar-customization.vercel.app`)
- **Deployment Action:** Deployed commit `a6e77ff` to `https://hortizi-ar-customization.vercel.app` (`dpl_GPPJpsktCzA93eQMTNRvJSDuhL2C`; Phase 4 rollback `dpl_718cEEtULDZL1cEWxUMJ4Z7GqXmn` preserved)
- **Original Baseline (`D:/Hortizi/AR demo`):** Verified unchanged (`HEAD=8a362a49611762181b9774f4cd57c3325c9e8270`, `Status=?? .spannercg/`)

---

## 1. Root Cause of Accidental Placement Bug (Phase 4 Physical Testing)

Inspection of `src/components/ar-ui/ArSessionScene.tsx` at commit `d5a181c` revealed three compounding root causes:

1. **Global WebXR `select` listener auto-placing objects:** `session.addEventListener('select', onSelect)` called `handlePlaceNew()` whenever ANY un-suppressed screen touch, tap, or swipe release occurred inside the AR session.
2. **Incorrect `beforexrselect` cancellation:** Our Phase 4 listener called only `event.stopPropagation()` (bubble phase). Per the W3C WebXR DOM Overlay specification, **`event.preventDefault()`** (not `stopPropagation()`) is what suppresses the WebXR `select` event on interactive HTML overlays — so scrolling/swiping the in-session `Pick Plant` drawer and chip strip leaked transient `select` events straight to the global listener.
3. **Lack of centralized explicit authorization & 1:1 guard:** Placement wasn't restricted to a single dedicated confirmation button or debounced per prepared instance.

---

## 2. Implemented Interaction Fixes

1. **Removed `session.addEventListener('select', ...)` completely.** No global tap-to-place behavior exists anywhere in the AR scene.
2. **Centralized placement authorization in `useArSceneStore.authorizeAndPlace()`**, invoked **only** by the explicit **`Place <Plant>`** button `onClick` handler. Enforces:
   - Active unplaced `preparedId` exists (`1:1` uniqueness — cannot place the same prepared entry twice!).
   - Hit-test pose is fresh (`<= 750 ms`) and valid.
   - `350 ms` debounce preventing rapid double-tap / overlapping event duplicates.
3. **Fixed `beforexrselect` suppression:** Attached in **capture phase** on the overlay root calling **both `event.preventDefault()` and `event.stopPropagation()`** for every `[data-ar-ui]` element.
4. **Removed full in-session `Pick Plant` drawer:** Swiping/tapping the compact prepared-arrangement selector **never** triggers placement (tapping an already-placed entry switches to selecting that object).
5. **Fixed metric `1:1` scale retained:** No pinch-to-resize or arbitrary scaling controls exist in standard AR mode.

---

## 3. Restored Catalogue, Details Page & Pre-AR Arrangement Builder

Restored the authentic Hortizi mobile-first navigation from `D:/Hortizi/AR demo` using History API routing (`src/utils/routing.ts`, preserving `?ar-debug=1` / `?xr-emulate=1`):

```text
/ (CataloguePage)
   ↓ click plant card
/plants/:plantId?planter=<id> (PlantDetailPage — R3F 3D preview + compatible planters + Add to AR List)
   ↓ open AR List
/ar-list (ArrangementBuilderPage — edit planters, duplicate, remove, clear, launch AR)
   ↓ Start AR (immutable PreparedArrangement snapshot)
WebXR AR Session (compact prepared-only selector — no full catalogue)
```

- **Pre-AR Store (`src/store/usePreparedStore.ts`):** Holds `PreparedArrangement[]` (`{ id, plantId, planterId }`) — pure selection list (**zero pricing, cart, or checkout concepts**). Always assigns unique IDs (even for duplicate combinations), enforces strict compatibility (optional research override), and persists cleanly across navigation & AR exit.
- **Removed superseded:** `src/pages/HomePage.tsx`.
- **Legacy links preserved:** `/?plant=<id>&planter=<id>` and `kebab-case` `legacyId` aliases route cleanly to `/plants/:snake_case_id`.

---

## 4. Revised AR Interaction Architecture, Repositioning & Rotation

- **Explicit Interaction Modes (`useArSceneStore.ts`):** `SCANNING`, `PLACE_READY`, `SELECTED`, `REPOSITIONING`.
- **Repositioning Existing Objects (`startReposition` → `confirmReposition` / `cancelReposition`):**
  - Original object stays visible at its original pose while the reticle aims at the new floor spot.
  - **`Cancel`** restores/retains the exact original pose without changes.
  - **`Confirm Position`** updates ONLY `position` and increments `poseVersion`, preserving `id`, `preparedId`, `plantId`, `planterId`, `yawRad`, `scale: 1`, and ALL unrelated objects. Never duplicates.
- **Anchor Lifecycle (`ArPlacedItem.tsx`):**
  - Re-creates the optional in-session `XRAnchor` when `poseVersion` increments, deleting the obsolete anchor first.
  - Guards unresolved async `requestAnchor()` promises via `anchorGenRef` so stale anchors on removed/relocated items are immediately deleted. Falls back cleanly to world-space pose when anchors are unavailable.
- **Y-Axis Rotation Controls (`SELECTED` mode):**
  - **`−15°`**, **`+15°`**, range slider (`−180°` to `+180°`, step `5°`), and **`0°` Reset**.
  - Rotates the entire `ArrangementGroup` around world-up Y while maintaining floor contact, `plant_anchor` alignment, position, and metric `1:1` scale.
- **Session Exit Warning:** If placed objects exist, tapping `Exit AR` opens an inline confirmation stating the placed arrangement is temporary while the prepared list stays saved.

---

## 5. Automated Checks & Browser Verification

### Automated Validation (All `EXIT 0`)
| Command | Exit Code | Result |
| --- | :---: | --- |
| `npm run typecheck` | `0` | 0 errors |
| `npm run lint` | `0` | **0 warnings, 0 errors** (53 files, 116 rules) |
| `npm run test` | `0` | **9 test files, 46/46 tests passed** (898 ms) |
| `npm run validate:assets` | `0` | 16/16 GLBs parsed (incl. 4 Draco WASM), 6/6 `plant_anchor` OK |
| `npm run build` | `0` | Built in 1.71 s (`index-*.js`: `270.96 kB` / `85.05 kB` gzip; `ArExperience-*.js`: `128.92 kB` / `36.81 kB` gzip) |

New/updated tests:
- `tests/unit/preparedStore.test.ts` (4 tests): unique IDs for duplicates, compatibility enforcement + override, planter updates/removal, routing preservation.
- `tests/unit/arSceneStore.test.ts` (5 tests): selecting without placing, stale hit rejection, debounce & 1:1 duplicate prevention, placing ≥3 independent arrangements, reposition cancel/confirm preserving rotation/scale/unrelated items, single-object Y-axis rotation & reset.

### Browser Verification (`http://127.0.0.1:5176/`)
- **0 console errors, 0 failed network requests.**
- Verified `/` (10 plant cards, `AR List 0`), `/plants/areca_palm` (3D preview, swap to Harlequin `1.78 m`, `Add to AR List` → `1`), `/plants/monstera_deliciosa` (`Add to AR List` → `2`), `/ar-list` (planter dropdown update, `Duplicate` → `3`, honest disabled `Start AR (3)` desktop fallback, `Remove` → `2`, double-click `Clear All` → empty state with disabled `Start AR (0)`).
- Screenshot saved: [phase5_ar_list_empty_state.png](./screenshots/phase5_ar_list_empty_state.png).

---

## 6. Known Limitations
- Physical Android regression testing of the touch/swipe accidental-placement fix is **PENDING** (not yet deployed to Vercel).
- Row thumbnails on `/ar-list` show each plant's static catalogue WebP thumbnail rather than dynamically rendering a mini preview when changing the planter dropdown.
- In-session layout persistence and manual two-point floor calibration wait until Phase 7.
- In-session plant/planter *replacement* on placed objects is withdrawn per revised Phase 5 product direction.

---

## 7. Deployment Verification & Physical Android Regression Checklist (PENDING)

### Vercel Deployment Verification (2026-12-28)
- **Source Commit Deployed:** `a6e77ff` (clean tree confirmed before deploy; live entry `/assets/index-5AQBp3AI.js` confirmed `hasPhase5=True`, `hasAddToArList=True`, `hasEmulateOptIn=True`)
- **Testing URL:** `https://hortizi-ar-customization.vercel.app`
- **Diagnostics URL:** `https://hortizi-ar-customization.vercel.app/?ar-debug=1`
- **Current Deployment (Phase 5, `a6e77ff`):** `dpl_GPPJpsktCzA93eQMTNRvJSDuhL2C` (`https://hortizi-ar-customization-lk3dghpcl-charantejkodur1608-6055.vercel.app`)
- **Preserved Rollback (Phase 4, `d5a181c`):** `dpl_718cEEtULDZL1cEWxUMJ4Z7GqXmn` (`https://hortizi-ar-customization-i839muven-charantejkodur1608-6055.vercel.app` — `● Ready`)
- **Preserved Rollback (Phase 3, `37d2b86`):** `dpl_22mCxaXKFhHnAzsfygfpQhpY8LxJ` (`https://hortizi-ar-customization-d8zp456i3-charantejkodur1608-6055.vercel.app` — `● Ready`)
- **Unauthenticated HTTPS Probe (43/43 HTTP 200, 0 failures, 0 redirects):**
  - 7/7 direct & SPA refresh routes (`/`, `/?ar-debug=1`, `/plants/areca_palm`, `/plants/areca_palm?planter=harlequin_ceramic_40`, `/plants/china-doll`, `/ar-list`, `/ar-list?ar-debug=1`)
  - 36/36 assets (`catalog.json`, 3 Draco decoder files, 16 GLB assets, 16 WebP previews — `CORS=*`, exact `Content-Type`s & byte sizes)
- **Remove → Re-place Logic Verified (`useArSceneStore.ts` lines 315–327):** `removeArrangement(id)` deletes only that placed item, clears `selectedId` if active, sets `activePreparedId = removed.preparedId`, and resets `interactionMode` to `'SCANNING'` so its prepared entry is immediately available for intentional re-placement (never auto-placed).

### Physical Android Regression Checklist (PENDING)
- [ ] Browse catalogue & open individual plant details (`/plants/:plantId`)
- [ ] Select planters and prepare ≥3 arrangements in `/ar-list`
- [ ] Launch AR from `/ar-list`
- [ ] Swiping/scrolling the prepared-arrangement selector repeatedly places **0** objects
- [ ] Switching between prepared arrangements creates **0** objects
- [ ] Objects are placed **only** via the explicit **`Place`** button
- [ ] **`Reposition` → `Confirm Position`** moves only the selected object and replaces its anchor cleanly
- [ ] **`Reposition` → `Cancel`** preserves the original position unchanged
- [ ] **`−15°` / `+15°` / slider / `0°`** rotates only the selected object while preserving alignment & scale
- [ ] Removing an arrangement frees its prepared entry for intentional re-placement
- [ ] Other objects remain unaffected during every operation
- [ ] Real-world `1:1` metric dimensions remain unchanged (no pinch-to-resize)
- [ ] Exiting & restarting AR shows temporary-arrangement warning and preserves the prepared list
