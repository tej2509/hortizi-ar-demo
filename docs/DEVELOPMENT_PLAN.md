# Development Plan

| Phase | Title | Status |
| --- | --- | --- |
| 0 | Audit and Technical Planning | Complete (approved) |
| 1 | Independent Project Initialization | Complete (committed locally: `8c17fe1`) |
| 2 | Custom 3D Rendering Foundation (R3F preview, ref-counted cache, `plant_anchor` composition) | Complete (committed locally: `cc6eb9b`) |
| 3 | Custom WebXR Proof of Concept (support detection, hit-test reticle, single placement) | Complete — physically confirmed on Android (`27be94f`, `37d2b86`) |
| 4 | Multi-Object AR Placement (object registry, ≥3 simultaneous objects, tap/chip selection, metric 1:1 scale) | Complete — physically tested on Android (`d5a181c`; accidental placement bug reported & fixed in Phase 5) |
| 5 | **Revised Phase 5:** Restored Catalogue, Plant Details, Pre-AR Arrangement Builder, explicit placement fix, reposition & Y-axis rotation | **Implemented — Awaiting Deployment Approval & Physical Android Validation** |
| 6 | Remaining Object Management & Interaction Refinements (including object locking, polish) | Planned |
| 7 | Layout Management (versioned schema, IndexedDB persistence, manual two-point calibration) | Planned |
| 8 | Optimization and Compatibility Testing (asset optimization, profiling, memory audit) | Planned |
| 9 | Main Hortizi Application Integration & Final Documentation | Planned |

> Mandatory in-session plant and planter replacement has been withdrawn from the standard application workflow (plants and planters are configured before entering AR). Advanced CV research (semantic segmentation, depth estimation/occlusion, AI surface detection, independent SLAM) remains deferred to [DEFERRED_RESEARCH.md](./DEFERRED_RESEARCH.md).

## Proposed Phase 2 Scope
1. Build reference-counted GLB asset cache and safe GPU disposal manager on top of `src/assets/gltfLoader.ts`.
2. Implement parent/child plant–planter composition using embedded `plant_anchor` node lookup with `catalog.json` fallback.
3. Build interactive R3F 3D preview (`src/components/viewer/`) with orbit controls, contact shadows, lighting rig, and independent plant/planter swapping.
4. Perform visual fidelity verification for all 10 plants and 6 planters, explicitly inspecting Draco assets and `KHR_materials_specular` rendering (`areca_palm`, `dark_ribbed_ceramic_21`) vs baseline `AR demo`.
5. Add unit tests for composition alignment calculations and cache ref-counting/disposal.
