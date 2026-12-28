import { createXRStore, type XRStore } from '@react-three/xr'

export interface HortiziXrStoreOptions {
  /** Only enable emulator explicitly (never fake AR support by default). */
  emulate?: boolean
}

/**
 * Creates a configured @react-three/xr v6 store for handheld mobile WebXR AR.
 * - `offerSession: false`: requires explicit user interaction to launch AR.
 * - `emulate: false` (default): never spoofs AR on desktop localhost.
 * - `hitTest: 'required'`: required for horizontal floor placement.
 * - `anchors: true` / `domOverlay: true`: optional so devices lacking them still run.
 * - Disables Quest-only headset features (controllers, hands, gaze, mesh/plane/body/depth).
 */
export function createHortiziXrStore(options: HortiziXrStoreOptions = {}): XRStore {
  return createXRStore({
    offerSession: false,
    emulate: options.emulate ? 'metaQuest3' : false,
    hitTest: 'required',
    domOverlay: true,
    anchors: true,
    handTracking: false,
    bodyTracking: false,
    layers: false,
    meshDetection: false,
    planeDetection: false,
    depthSensing: false,
    controller: false,
    hand: false,
    gaze: false,
    transientPointer: false,
    screenInput: true,
  })
}
