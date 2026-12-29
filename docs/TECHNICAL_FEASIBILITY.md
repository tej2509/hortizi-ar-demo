# Technical Feasibility Assessment

| Requirement | Feasibility | Platform Reality & Notes |
| --- | --- | --- |
| FR-01 Custom AR Session | High (Android Chrome) | Feature-detect via `navigator.xr.isSessionSupported('immersive-ar')` + `@react-three/xr` v6 `createXRStore` |
| FR-02 Surface Detection | High (Android Chrome) | WebXR `hit-test` via ARCore horizontal planes; reticle shown only on valid hits |
| FR-03 Multi-Object Placement | High | Parent scene nodes per placed arrangement; polygon count of `china_doll.glb` (393k tris) is the main FPS bottleneck |
| FR-04/05 Independent Selection & Replacement | High | Parent/child group (`planter` + `plant` mounted at `plant_anchor`); dynamic swap without session restart |
| FR-06 Plant-Planter Alignment | Very High | All 6 planters expose `plant_anchor` nodes; all 10 plants have baked soil-line origins (`y = 0`) |
| FR-07/08/09 Selection, Move, Rotate | Medium-High | Requires explicit interaction mode gating and `beforexrselect` guards so DOM overlay taps do not trigger placement |
| FR-10 Real-World Scale | High | Metric (`1 unit = 1 m`) convention matches ARCore and GLBs; physical accuracy requires device tape-measure validation |
| FR-11 Object Management | High | Zustand store mutations enforce lock checks directly in state logic |
| FR-12 Layout Saving | High | Versioned JSON schema in IndexedDB (`idb`) without Three.js runtime references |
| FR-13 Layout Restoration | Medium | Session-relative reconstruction is reliable; **cross-session `persistent-anchors` is NOT broadly supported on standard Chrome Android**. Use in-session `XRAnchor` + manual two-point floor calibration |
| FR-14 Custom AR UI | High (Android Chrome) | WebXR `dom-overlay` via `<XRDomOverlay>` with `pointer-events: none` container and `auto` controls |

## iOS Limitation
Mobile Safari on iOS/iPadOS does not support WebXR `immersive-ar`. Apple Quick Look is restricted to a single sandboxed USDZ file per launch and cannot support dynamic multi-object runtime manipulation. iOS users will receive the interactive 3D preview experience with clear compatibility messaging.
