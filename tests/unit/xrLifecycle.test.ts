import { describe, expect, it } from 'vitest'
import {
  canRequestArSession,
  isArSessionActive,
  transitionArState,
} from '../../src/ar/session/xrLifecycle'

describe('AR session lifecycle state machine', () => {
  it('prevents launching when unsupported and guards duplicate requests', () => {
    expect(transitionArState('unsupported', { type: 'REQUEST_START' })).toBe('unsupported')
    expect(canRequestArSession('unsupported')).toBe(false)

    expect(transitionArState('ready', { type: 'REQUEST_START' })).toBe('requesting')
    expect(canRequestArSession('requesting')).toBe(false)
    // Duplicate start ignored while already requesting
    expect(transitionArState('requesting', { type: 'REQUEST_START' })).toBe('requesting')
  })

  it('walks through scanning -> placement_available -> object_placed -> reposition -> reset -> exit', () => {
    let s = transitionArState('ready', { type: 'REQUEST_START' })
    expect(s).toBe('requesting')

    s = transitionArState(s, { type: 'SESSION_STARTED' })
    expect(s).toBe('scanning')
    expect(isArSessionActive(s)).toBe(true)

    s = transitionArState(s, { type: 'HIT_TEST_VALID' }, { hasPlacedObject: false })
    expect(s).toBe('placement_available')

    s = transitionArState(s, { type: 'HIT_TEST_LOST' }, { hasPlacedObject: false })
    expect(s).toBe('scanning')

    s = transitionArState(s, { type: 'HIT_TEST_VALID' }, { hasPlacedObject: false })
    s = transitionArState(s, { type: 'OBJECT_PLACED' }, { hasPlacedObject: true })
    expect(s).toBe('object_placed')

    s = transitionArState(s, { type: 'OBJECT_REPOSITION' }, { hasPlacedObject: false })
    expect(s).toBe('scanning')

    s = transitionArState(s, { type: 'HIT_TEST_VALID' }, { hasPlacedObject: false })
    s = transitionArState(s, { type: 'OBJECT_PLACED' }, { hasPlacedObject: true })
    s = transitionArState(s, { type: 'OBJECT_REMOVED', hasValidHit: true }, { hasPlacedObject: false })
    expect(s).toBe('placement_available')

    s = transitionArState(s, { type: 'SESSION_ENDING' })
    expect(s).toBe('ending')

    s = transitionArState(s, { type: 'SESSION_ENDED', supported: true })
    expect(s).toBe('ready')
    expect(isArSessionActive(s)).toBe(false)
  })

  it('handles tracking pause/resume accurately with or without a placed object', () => {
    expect(
      transitionArState('object_placed', { type: 'TRACKING_PAUSED' }, { hasPlacedObject: true }),
    ).toBe('tracking_unavailable')

    expect(
      transitionArState(
        'tracking_unavailable',
        { type: 'TRACKING_RESUMED', hasValidHit: false },
        { hasPlacedObject: true },
      ),
    ).toBe('object_placed')

    expect(
      transitionArState(
        'tracking_unavailable',
        { type: 'TRACKING_RESUMED', hasValidHit: false },
        { hasPlacedObject: false },
      ),
    ).toBe('scanning')

    expect(
      transitionArState(
        'tracking_unavailable',
        { type: 'TRACKING_RESUMED', hasValidHit: true },
        { hasPlacedObject: false },
      ),
    ).toBe('placement_available')
  })

  it('returns cleanly to ready after error retry or session end', () => {
    const err = transitionArState('requesting', { type: 'SESSION_ERROR' })
    expect(err).toBe('error')
    expect(canRequestArSession(err)).toBe(true)
    expect(transitionArState(err, { type: 'REQUEST_START' })).toBe('requesting')
    expect(transitionArState(err, { type: 'SESSION_ENDED', supported: false })).toBe('unsupported')
  })
})
