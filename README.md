# Hortizi AR Customization

Independent TypeScript, React Three Fiber, and WebXR-ready web application for customizable multi-object plant and planter visualization.

## Status

**Phase 1 — Independent Project Initialization** (complete after validation; awaiting approval for Phase 2).

The original baseline project at `D:/Hortizi/AR demo` remains untouched and read-only.

## Stack

- React 19 + TypeScript 5.9 + Vite 8
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Three.js + React Three Fiber + `@react-three/drei` + `@react-three/xr` v6
- Zustand 5 + `idb` (IndexedDB persistence planned for Phase 7)
- Vitest + Oxlint
- Self-hosted Draco WASM/JS decoders (`public/draco/gltf/`)

## Commands

```bash
npm run dev              # Start Vite dev server on 127.0.0.1:5173
npm run build            # Production build to dist/
npm run preview          # Serve production build locally
npm run typecheck        # TypeScript check (tsc --noEmit)
npm run lint             # Oxlint check on src/ and tests/
npm run test             # Run Vitest suite
npm run validate:assets  # Parse all 16 GLBs (incl. Draco) + validate anchors & schema
```

To allow an additional trusted hostname during mobile tunnel testing (instead of unrestricted `allowedHosts: true`), create `.env.local`:

```env
VITE_ALLOWED_HOSTS=your-tunnel.example.com
```

## Documentation

All project documentation lives under [`docs/`](./docs/), with per-phase reports saved in [`docs/reports/`](./docs/reports/).
