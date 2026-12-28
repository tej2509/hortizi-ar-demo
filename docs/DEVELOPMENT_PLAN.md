# Development Plan

| Phase | Title | Status |
| --- | --- | --- |
| 0 | Audit and Technical Planning | Complete (approved) |
| 1 | Independent Project Initialization | Complete (committed locally: `8c17fe1`) |
| 2 | Custom 3D Rendering Foundation (R3F preview, ref-counted cache, `plant_anchor` composition) | Complete (committed locally: `cc6eb9b`) |
| 3 | Custom WebXR Proof of Concept (support detection, hit-test reticle, single placement) | Complete — physically confirmed on Android (`27be94f`, `37d2b86`) |
| 4 | Multi-Object AR Placement (object registry, ≥3 simultaneous objects, tap/chip selection, metric 1:1 scale) | **Implemented — Awaiting Physical Android Validation** |
| 5 | Dynamic Plant and Planter Replacement (swap child in active AR, preserve parent transform) | Planned |
| 6 | Custom Interaction Controls (move, yaw rotate, duplicate, lock/unlock, delete, reset; **pinch-to-resize disabled in standard AR**) | Planned |
| 7 | Layout Management (versioned schema, IndexedDB persistence, two-point calibration) | Planned |
| 8 | Optimization and Compatibility Testing (asset optimization, profiling, memory audit) | Planned |
| 9 | Deployment Config and Final Documentation (integrate into main Hortizi app) | Planned |

> Advanced CV research (semantic segmentation, monocular depth estimation/occlusion, AI surface detection, independent SLAM) is intentionally deferred to [DEFERRED_RESEARCH.md](./DEFERRED_RESEARCH.md) until after the functional AR module is integrated into the main Hortizi application.

## Proposed Phase 2 Scope
1. Build reference-counted GLB asset cache and safe GPU disposal manager on top of `src/assets/gltfLoader.ts`.
2. Implement parent/child plant–planter composition using embedded `plant_anchor` node lookup with `catalog.json` fallback.
3. Build interactive R3F 3D preview (`src/components/viewer/`) with orbit controls, contact shadows, lighting rig, and independent plant/planter swapping.
4. Perform visual fidelity verification for all 10 plants and 6 planters, explicitly inspecting Draco assets and `KHR_materials_specular` rendering (`areca_palm`, `dark_ribbed_ceramic_21`) vs baseline `AR demo`.
5. Add unit tests for composition alignment calculations and cache ref-counting/disposal.
