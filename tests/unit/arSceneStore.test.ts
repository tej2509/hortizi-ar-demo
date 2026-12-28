import { beforeEach, describe, expect, it } from 'vitest'
import {
  resetArrangementSequenceForTests,
  useArSceneStore,
} from '../../src/store/useArSceneStore'

describe('useArSceneStore (multi-object AR registry)', () => {
  beforeEach(() => {
    useArSceneStore.getState().clearAll()
    resetArrangementSequenceForTests()
  })

  it('places three+ independent arrangements with unique IDs and locked metric 1:1 scale', () => {
    const store = useArSceneStore.getState()
    const a = store.addArrangement({
      plantId: 'areca_palm',
      planterId: 'dark_ribbed_ceramic_21',
      position: [0, 0, -1.2],
      quaternion: [0, 0, 0, 1],
    })
    const b = store.addArrangement({
      plantId: 'china_doll',
      planterId: 'harlequin_ceramic_40',
      position: [0.8, 0, -1.4],
      quaternion: [0, 0.3, 0, 0.95],
    })
    const c = store.addArrangement({
      plantId: 'lobby_shrub',
      planterId: 'espresso_square_60',
      position: [-0.9, 0, -1.6],
      quaternion: [0, -0.2, 0, 0.98],
    })

    const state = useArSceneStore.getState()
    expect(state.items).toHaveLength(3)
    expect(new Set([a.id, b.id, c.id]).size).toBe(3)
    expect(state.items.every((i) => i.scale === 1)).toBe(true)

    // Existing poses remain completely unchanged after subsequent placements
    expect(state.items[0].position).toEqual([0, 0, -1.2])
    expect(state.items[1].position).toEqual([0.8, 0, -1.4])
    expect(state.items[2].position).toEqual([-0.9, 0, -1.6])
    expect(state.selectedId).toBe(c.id)
  })

  it('supports independent selection, deselection, anchor status updates, and removal', () => {
    const store = useArSceneStore.getState()
    const first = store.addArrangement({
      plantId: 'areca_palm',
      planterId: 'dark_ribbed_ceramic_21',
      position: [0, 0, -1],
      quaternion: [0, 0, 0, 1],
    })
    const second = store.addArrangement({
      plantId: 'lucky_bamboo',
      planterId: 'footed_ceramic_tripod_26',
      position: [0.6, 0, -1],
      quaternion: [0, 0, 0, 1],
    })

    store.setAnchorStatus(first.id, 'anchored')
    store.setAnchorStatus(second.id, 'world_fallback')
    store.selectArrangement(first.id)

    let state = useArSceneStore.getState()
    expect(state.selectedId).toBe(first.id)
    expect(state.items.find((i) => i.id === first.id)?.anchorStatus).toBe('anchored')
    expect(state.items.find((i) => i.id === second.id)?.anchorStatus).toBe('world_fallback')

    // Invalid selection ID clears safely
    store.selectArrangement('missing_id')
    expect(useArSceneStore.getState().selectedId).toBeNull()

    // Removing first leaves second completely intact
    store.removeArrangement(first.id)
    state = useArSceneStore.getState()
    expect(state.items).toHaveLength(1)
    expect(state.items[0].id).toBe(second.id)
    expect(state.items[0].position).toEqual([0.6, 0, -1])
  })

  it('clears all arrangements and resets mode to scan_place', () => {
    const store = useArSceneStore.getState()
    store.addArrangement({
      plantId: 'monstera_deliciosa',
      planterId: 'terrazzo_egg_45',
      position: [0, 0, -1.5],
      quaternion: [0, 0, 0, 1],
    })
    store.setInteractionMode('select')
    store.clearAll()

    const state = useArSceneStore.getState()
    expect(state.items).toHaveLength(0)
    expect(state.selectedId).toBeNull()
    expect(state.interactionMode).toBe('scan_place')
  })
})
