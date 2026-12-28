# Developer Handoff — Phase 1

## Repositories & Safety
- **Active Project:** `D:/Hortizi/AR Customization` (fresh `git init -b main`, **no remote configured**).
- **Protected Baseline:** `D:/Hortizi/AR demo` (read-only, remote `origin` = `https://github.com/tej2509/hortizi-ar-demo.git`, HEAD `8a362a49611762181b9774f4cd57c3325c9e8270`). **Never push from `AR Customization` to the baseline remote or edit files in `AR demo`.**

## Setup & Commands
```powershell
cd "D:\Hortizi\AR Customization"
npm install
npm run dev              # http://127.0.0.1:5173 (trusted hosts only)
npm run typecheck        # tsc --noEmit
npm run lint             # oxlint src tests
npm run test             # vitest run
npm run validate:assets  # Full 16-GLB + self-hosted Draco WASM + anchor check
npm run build            # Production build -> dist/
```

## Trusted Tunnel Testing (Optional)
Create `.env.local` (gitignored) with:
```env
VITE_ALLOWED_HOSTS=your-tunnel.example.com
```

## Key Files
- `public/models/catalog.json` — Normalized v2.0.0 single source of truth (`snake_case` IDs, above-soil vs total height, `plant_anchor` coords).
- `public/draco/gltf/` — Self-hosted Draco JS + WASM decoders.
- `src/types/catalog.ts` — Strict TypeScript asset catalog schema.
- `src/assets/catalog.ts` — Catalog loading, validation, strict/override compatibility helpers.
- `src/assets/gltfLoader.ts` — `GLTFLoader` + self-hosted `DRACOLoader` factory.
- `scripts/validate-assets.mjs` — Headless GLB + Draco WASM + anchor validator.

## Ready for Revised Phase 5 Deployment Approval & Physical Regression Test
Local commits: `8c17fe1` (Phase 1), `cc6eb9b` (Phase 2), `27be94f` (Phase 3), `37d2b86` (Phase 3 hardening), `d5a181c` (Phase 4 — currently live on Vercel), plus Phase 5 commit.
Revised Phase 5 is **implemented and automated/browser verified (46/46 tests, 0 lint warnings)**, NOT yet deployed to Vercel. Await explicit approval before deploying and running the physical Android accidental-placement regression checklist in `docs/reports/PHASE_5_REPORT.md`.
