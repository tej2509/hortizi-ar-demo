# Contributing to Hortizi AR

Thank you for contributing to Hortizi AR Customization!

## Branching Workflow

1. Branch off **`develop`** (never commit directly to `main` or `release/ar-beta`).
   ```bash
   git checkout develop && git pull origin develop
   git checkout -b feat/short-description
   ```
2. Keep pull requests focused and run the full validation suite before opening a PR:
   ```bash
   npm ci
   npm run typecheck
   npm run lint
   npm run test
   npm run validate:assets
   npm run build
   ```
3. Open a PR targeting **`develop`**. Once reviewed, tested, and green in CI (`validate`), maintainers promote `develop` → `main` via PR.
4. **Never force-push** `main`, `release/ar-beta`, or `backup/legacy-ar-demo`, and **never delete or move** release tags (`v0.1.0-beta`).

## Mandatory Regression Rules

Changes touching any of the following **require both automated tests and physical Android Chrome verification**:

- **AR placement authorization & gesture isolation:** placement must stay **explicit button-only** (`authorizeAndPlace()`), and all AR UI controls must carry `data-ar-ui="true"` inside the capture-phase `beforexrselect` guard (`preventDefault()` + `stopPropagation()`).
- **Object locking:** lock restrictions must be enforced inside `useArSceneStore` actions, not merely disabled buttons.
- **Scale policy:** standard AR stays locked at **`1:1` metric scale** (no pinch-to-resize).
- **Asset pipeline & `plant_anchor` alignment:** do not overwrite or destructively optimize standalone GLBs without a separate benchmarked optimization task.
- **Performance & dependencies:** do not introduce additional WebGL `<Canvas>` contexts, WebGL2 UI shaders, GSAP, or heavy runtime dependencies inside immersive AR.

## Secrets & Environment

- Never commit `.env`, `.env.local`, `.vercel`, tokens, or API keys.
- Use `.env.example` as the template for optional variables (`VITE_ALLOWED_HOSTS`).
- Keep `emulate: false` as the default for WebXR sessions.
