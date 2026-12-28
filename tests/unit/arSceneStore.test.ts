import { beforeEach, describe, expect, it } from 'vitest'
import {
  resetArrangementSequenceForTests,
  useArSceneStore,
  yawRadToDeg,
} from '../../src/store/useArSceneStore'
import type { PreparedArrangement } from '../../src/store/usePreparedStore'

const sampleSnapshot: PreparedArrangement[] = [
  { id: 'prep_1', plantId: 'areca_palm', planterId: 'dark_ribbed_ceramic_21' },
  { id: 'prep_2', plantId: 'monstera_deliciosa', planterId: 'terrazzo_egg_45' },
  { id: 'prep_3', plantId: 'lucky_bamboo', planterId: 'footed_ceramic_tripod_26' },
]

describe('useArSceneStore (revised Phase 5 explicit placement)', () => {
  beforeEach(() => {
    useArSceneStore.getState().clearSession()
    resetArrangementSequenceForTests()
    useArSceneStore.getState().initSession(sampleSnapshot)
  })

  it('never creates an object when selecting or switching prepared arrangements', () => {
    const store = useArSceneStore.getState()
    store.selectPrepared('prep_2')
    store.selectPrepared('prep_3')
    store.selectPrepared('prep_1')
    store.setHitAvailability(true)
    expect(useArSceneStore.getState().items).toHaveLength(0)
    expect(useArSceneStore.getState().interactionMode).toBe('PLACE_READY')
  })

  it('enforces explicit fresh-pose placement, debounce, and 1:1 duplicate prevention', () => {
    const store = useArSceneStore.getState()
    store.setHitAvailability(true)

    // Stale hit rejected
    const stale = store.authorizeAndPlace({
      position: [0, 0, -1],
      yawRad: 0,
      hitTimestampMs: 100,
      nowMs: 2000,
    })
    expect(stale).toBeNull()

    // Valid explicit placement succeeds
    const first = store.authorizeAndPlace({
      position: [0.2, 0, -1.2],
      yawRad: 0.4,
      hitTimestampMs: 1950,
      nowMs: 2000,
    })
    expect(first).not.toBeNull()
    expect(first!.scale).toBe(1)
    expect(first!.preparedId).toBe('prep_1')

    // Rapid duplicate tap blocked
    const dup1 = store.authorizeAndPlace({
      position: [0.2, 0, -1.2],
      yawRad: 0.4,
      hitTimestampMs: 2050,
      nowMs: 2100,
    })
    expect(dup1).toBeNull()

    // Even after debounce expires, same preparedId cannot be placed twice
    store.selectPrepared('prep_1')
    expect(useArSceneStore.getState().interactionMode).toBe('SELECTED')
    const dup2 = store.authorizeAndPlace({
      position: [1, 0, -1.2],
      yawRad: 0,
      hitTimestampMs: 3000,
      nowMs: 3050,
    })
    expect(dup2).toBeNull()
    expect(useArSceneStore.getState().items).toHaveLength(1)
  })

  it('places all three prepared arrangements independently without disturbing earlier ones', () => {
    const store = useArSceneStore.getState()
    store.setHitAvailability(true)
    const a = store.authorizeAndPlace({
      position: [0, 0, -1.2],
      yawRad: 0,
      hitTimestampMs: 1000,
      nowMs: 1050,
    })!

    store.selectPrepared('prep_2')
    store.setHitAvailability(true)
    const b = store.authorizeAndPlace({
      position: [0.8, 0, -1.4],
      yawRad: 0.3,
      hitTimestampMs: 2000,
      nowMs: 2050,
    })!

    store.selectPrepared('prep_3')
    store.setHitAvailability(true)
    const c = store.authorizeAndPlace({
      position: [-0.7, 0, -1.5],
      yawRad: -0.2,
      hitTimestampMs: 3000,
      nowMs: 3050,
    })!

    const items = useArSceneStore.getState().items
    expect(items).toHaveLength(3)
    expect(new Set([a.id, b.id, c.id]).size).toBe(3)
    expect(items[0].position).toEqual([0, 0, -1.2])
    expect(items[1].position).toEqual([0.8, 0, -1.4])
    expect(items[2].position).toEqual([-0.7, 0, -1.5])
    expect(items.every((i) => i.scale === 1)).toBe(true)
  })

  it('supports reposition cancel & confirm preserving id, rotation, scale, and unrelated items', () => {
    const store = useArSceneStore.getState()
    store.setHitAvailability(true)
    const a = store.authorizeAndPlace({
      position: [0, 0, -1.2],
      yawRad: 0.5,
      hitTimestampMs: 1000,
      nowMs: 1050,
    })!

    store.selectPrepared('prep_2')
    store.setHitAvailability(true)
    const b = store.authorizeAndPlace({
      position: [1, 0, -1.5],
      yawRad: 0,
      hitTimestampMs: 2000,
      nowMs: 2050,
    })!

    // Start reposition on A, then cancel -> position untouched
    expect(store.startReposition(a.id)).toBe(true)
    expect(useArSceneStore.getState().interactionMode).toBe('REPOSITIONING')
    store.cancelReposition()
    expect(useArSceneStore.getState().items.find((i) => i.id === a.id)?.position).toEqual([0, 0, -1.2])
    expect(useArSceneStore.getState().interactionMode).toBe('SELECTED')

    // Start reposition on A, confirm new position -> updates only position & poseVersion
    store.startReposition(a.id)
    expect(
      store.confirmReposition({
        id: a.id,
        position: [-0.5, 0, -2.1],
        hitTimestampMs: 3000,
        nowMs: 3050,
      }),
    ).toBe(true)

    const items = useArSceneStore.getState().items
    expect(items).toHaveLength(2)
    const aAfter = items.find((i) => i.id === a.id)!
    expect(aAfter.position).toEqual([-0.5, 0, -2.1])
    expect(aAfter.yawRad).toBeCloseTo(0.5, 5)
    expect(aAfter.scale).toBe(1)
    expect(aAfter.poseVersion).toBe(2)
    // Unrelated B untouched
    expect(items.find((i) => i.id === b.id)?.position).toEqual([1, 0, -1.5])
    expect(items.find((i) => i.id === b.id)?.poseVersion).toBe(1)
  })

  it('rotates only the selected object around world Y while preserving position and scale', () => {
    const store = useArSceneStore.getState()
    store.setHitAvailability(true)
    const a = store.authorizeAndPlace({
      position: [0, 0, -1],
      yawRad: 0,
      hitTimestampMs: 1000,
      nowMs: 1050,
    })!

    store.selectPrepared('prep_2')
    store.setHitAvailability(true)
    const b = store.authorizeAndPlace({
      position: [1, 0, -1],
      yawRad: 0,
      hitTimestampMs: 2000,
      nowMs: 2050,
    })!

    store.rotateObjectByDeg(a.id, 15)
    store.rotateObjectByDeg(a.id, 15)
    expect(yawRadToDeg(useArSceneStore.getState().items.find((i) => i.id === a.id)!.yawRad)).toBe(30)
    expect(useArSceneStore.getState().items.find((i) => i.id === a.id)!.position).toEqual([0, 0, -1])
    expect(useArSceneStore.getState().items.find((i) => i.id === a.id)!.scale).toBe(1)
    // Unrelated B untouched
    expect(yawRadToDeg(useArSceneStore.getState().items.find((i) => i.id === b.id)!.yawRad)).toBe(0)

    store.resetObjectRotation(a.id)
    expect(yawRadToDeg(useArSceneStore.getState().items.find((i) => i.id === a.id)!.yawRad)).toBe(0)
  })

  it('enforces lock state in store actions (blocks move, rotate, remove, clearUnlocked; stays selectable)', () => {
    const store = useArSceneStore.getState()
    store.setHitAvailability(true)
    const a = store.authorizeAndPlace({
      position: [0.3, 0, -1.2],
      yawRad: 0.4,
      hitTimestampMs: 1000,
      nowMs: 1050,
    })!

    store.selectPrepared('prep_2')
    store.setHitAvailability(true)
    const b = store.authorizeAndPlace({
      position: [1.1, 0, -1.6],
      yawRad: 0,
      hitTimestampMs: 2000,
      nowMs: 2050,
    })!

    // Lock A — must preserve position, rotation, scale, anchorStatus, poseVersion
    expect(store.setObjectLocked(a.id, true)).toBe(true)
    const lockedA = useArSceneStore.getState().items.find((i) => i.id === a.id)!
    expect(lockedA.locked).toBe(true)
    expect(lockedA.position).toEqual([0.3, 0, -1.2])
    expect(lockedA.yawRad).toBeCloseTo(0.4, 5)
    expect(lockedA.scale).toBe(1)
    expect(lockedA.poseVersion).toBe(1)
    expect(lockedA.anchorStatus).toBe('pending')

    // Locked object stays selectable
    store.selectPlaced(null)
    store.selectPlaced(a.id)
    expect(useArSceneStore.getState().selectedId).toBe(a.id)
    expect(useArSceneStore.getState().interactionMode).toBe('SELECTED')

    // Move, rotate, reset rotation, and remove are ALL blocked at the store layer
    expect(store.startReposition(a.id)).toBe(false)
    expect(
      store.confirmReposition({
        id: a.id,
        position: [9, 0, -9],
        hitTimestampMs: 3000,
        nowMs: 3050,
      }),
    ).toBe(false)
    expect(store.rotateObjectByDeg(a.id, 45)).toBe(false)
    expect(store.setObjectRotationDeg(a.id, 90)).toBe(false)
    expect(store.resetObjectRotation(a.id)).toBe(false)
    expect(store.removeArrangement(a.id)).toBe(false)

    // Verify transforms remain completely unchanged
    const stillLockedA = useArSceneStore.getState().items.find((i) => i.id === a.id)!
    expect(stillLockedA.position).toEqual([0.3, 0, -1.2])
    expect(stillLockedA.yawRad).toBeCloseTo(0.4, 5)
    expect(stillLockedA.poseVersion).toBe(1)

    // clearUnlocked removes B only, preserving locked A
    expect(store.clearUnlocked()).toBe(1)
    const afterBulk = useArSceneStore.getState().items
    expect(afterBulk).toHaveLength(1)
    expect(afterBulk[0].id).toBe(a.id)

    // Unlock A -> manipulation & removal work again cleanly
    expect(store.toggleObjectLock(a.id)).toBe(true)
    expect(store.rotateObjectByDeg(a.id, 15)).toBe(true)
    expect(store.removeArrangement(a.id)).toBe(true)
    expect(useArSceneStore.getState().items).toHaveLength(0)

    // Session exit always cleans up even locked items
    store.selectPrepared('prep_3')
    store.setHitAvailability(true)
    const c = store.authorizeAndPlace({
      position: [0, 0, -1],
      yawRad: 0,
      hitTimestampMs: 4000,
      nowMs: 4050,
    })!
    store.setObjectLocked(c.id, true)
    store.clearSession()
    expect(useArSceneStore.getState().items).toHaveLength(0)
    expect(b.id).not.toBe(a.id)
  })
})
