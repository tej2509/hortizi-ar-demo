export type ArSessionState =
  | 'unsupported'
  | 'ready'
  | 'requesting'
  | 'scanning'
  | 'placement_available'
  | 'object_placed'
  | 'tracking_unavailable'
  | 'ending'
  | 'error'

export type ArSessionEvent =
  | { type: 'SUPPORT_RESULT'; supported: boolean }
  | { type: 'REQUEST_START' }
  | { type: 'SESSION_STARTED' }
  | { type: 'HIT_TEST_VALID' }
  | { type: 'HIT_TEST_LOST' }
  | { type: 'TRACKING_PAUSED' }
  | { type: 'TRACKING_RESUMED'; hasValidHit: boolean }
  | { type: 'OBJECT_PLACED' }
  | { type: 'OBJECT_REPOSITION' }
  | { type: 'OBJECT_REMOVED'; hasValidHit: boolean }
  | { type: 'SESSION_ENDING' }
  | { type: 'SESSION_ENDED'; supported: boolean }
  | { type: 'SESSION_ERROR' }

/**
 * Pure state machine governing the single-object Phase 3 WebXR AR lifecycle.
 * Prevents duplicate session requests and never fabricates valid surface hits.
 */
export function transitionArState(
  current: ArSessionState,
  event: ArSessionEvent,
  context: { hasPlacedObject: boolean } = { hasPlacedObject: false },
): ArSessionState {
  switch (event.type) {
    case 'SUPPORT_RESULT':
      if (current === 'ready' || current === 'unsupported' || current === 'error') {
        return event.supported ? 'ready' : 'unsupported'
      }
      return current

    case 'REQUEST_START':
      // Prevent duplicate concurrent requests and launches when unsupported
      if (current === 'ready' || current === 'error') {
        return 'requesting'
      }
      return current

    case 'SESSION_STARTED':
      return current === 'requesting' ? 'scanning' : current

    case 'HIT_TEST_VALID':
      if (current === 'scanning' || current === 'tracking_unavailable') {
        return context.hasPlacedObject ? 'object_placed' : 'placement_available'
      }
      return current

    case 'HIT_TEST_LOST':
      if (current === 'placement_available') {
        return 'scanning'
      }
      return current

    case 'TRACKING_PAUSED':
      if (
        current === 'scanning' ||
        current === 'placement_available' ||
        current === 'object_placed'
      ) {
        return 'tracking_unavailable'
      }
      return current

    case 'TRACKING_RESUMED':
      if (current === 'tracking_unavailable') {
        if (context.hasPlacedObject) return 'object_placed'
        return event.hasValidHit ? 'placement_available' : 'scanning'
      }
      return current

    case 'OBJECT_PLACED':
      if (current === 'placement_available' || current === 'object_placed') {
        return 'object_placed'
      }
      return current

    case 'OBJECT_REPOSITION':
      if (current === 'object_placed') {
        return 'scanning'
      }
      return current

    case 'OBJECT_REMOVED':
      if (current === 'object_placed' || current === 'tracking_unavailable') {
        return event.hasValidHit ? 'placement_available' : 'scanning'
      }
      return current

    case 'SESSION_ENDING':
      if (
        current === 'requesting' ||
        current === 'scanning' ||
        current === 'placement_available' ||
        current === 'object_placed' ||
        current === 'tracking_unavailable'
      ) {
        return 'ending'
      }
      return current

    case 'SESSION_ENDED':
      return event.supported ? 'ready' : 'unsupported'

    case 'SESSION_ERROR':
      return 'error'

    default:
      return current
  }
}

export function getArStatusLabel(state: ArSessionState): string {
  switch (state) {
    case 'unsupported':
      return 'AR unsupported on this device/browser'
    case 'ready':
      return 'Ready for immersive AR'
    case 'requesting':
      return 'Starting AR session…'
    case 'scanning':
      return 'Move your phone slowly to scan a flat floor surface'
    case 'placement_available':
      return 'Floor detected — tap Place to add arrangement'
    case 'object_placed':
      return 'Scan another spot to place more, or tap a plant to select'
    case 'tracking_unavailable':
      return 'Tracking temporarily paused — move slowly in good lighting'
    case 'ending':
      return 'Exiting AR session…'
    case 'error':
      return 'AR session error'
  }
}

export function canRequestArSession(state: ArSessionState): boolean {
  return state === 'ready' || state === 'error'
}

export function isArSessionActive(state: ArSessionState): boolean {
  return (
    state === 'scanning' ||
    state === 'placement_available' ||
    state === 'object_placed' ||
    state === 'tracking_unavailable'
  )
}
