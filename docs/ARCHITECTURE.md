# Architecture — Hortizi AR Customization

## Current State (Phase 1)
Independent TypeScript + React 19 + Vite 8 + Tailwind CSS v4 project scaffolded with normalized catalogue loading, self-hosted Draco decoding infrastructure, and placeholder module boundaries for Phases 2–7.

## Planned Layered Architecture
```text
Hortizi AR Customization
├── src/assets/               # Catalog loader, compatibility rules, GLTFLoader + self-hosted DRACOLoader (Phase 1)
│                             # Reference-counted GLB cache & GPU disposal (Phase 2)
├── src/store/                # Zustand app store (Phase 1); scene object & XR state stores (Phases 3–6)
├── src/scene/
│   ├── composition/          # Parent/child plant+planter assembly via plant_anchor (Phase 2)
│   ├── transforms/           # Ground clamping, yaw rotation, uniform/independent scaling (Phase 6)
│   └── serialization/        # Versioned layout schema & two-point floor calibration (Phase 7)
├── src/ar/
│   ├── session/              # Feature detection, createXRStore lifecycle, error handling (Phase 3)
│   ├── placement/            # WebXR hit-test controller, reticle, XRAnchor binding (Phases 3–4)
│   ├── interactions/         # Tap-to-select, move, rotate, DOM overlay gesture guards (Phases 4–6)
│   └── rendering/            # Lighting, shadow catcher, selection indicator (Phases 2–3)
├── src/services/             # IndexedDB repository via idb (Phase 7)
├── src/components/
│   ├── catalogue/            # PlantCard, PlanterCard, compatibility UI (Phase 1)
│   ├── viewer/               # Interactive R3F 3D preview fallback (Phase 2)
│   ├── ar-ui/                # Compact mobile-first DOM Overlay HUD (Phases 3–6)
│   └── ui/                   # StatusBadge, QrHandoff (Phase 1)
├── src/pages/                # HomePage (Phase 1), Studio/AR/Layouts pages (Phases 2–7)
└── public/
    ├── draco/gltf/           # Self-hosted Draco decoder (JS + WASM)
    └── models/               # Standalone plants/, planters/, previews/, catalog.json (v2.0.0)
```

## Key Architectural Decisions
- **Single Source of Truth:** `public/models/catalog.json` (schema v2.0.0) with `snake_case` IDs and GLB-header-verified dimensions.
- **No Pre-Baked Combos:** Standalone assets (15.91 MB total) replace 60.54 MB of static combos, enabling dynamic plant/planter swaps inside active sessions.
- **Research Override Flag:** `checkCompatibility()` enforces strict `compatiblePlanterIds` by default and supports an explicit `allowResearchOverride` flag for R&D testing.
- **Trusted Dev Hosts:** `vite.config.ts` defaults to `localhost`, `127.0.0.1`, `[::1]`, extendable via `VITE_ALLOWED_HOSTS` in `.env.local`.
