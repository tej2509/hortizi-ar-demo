import fs from 'node:fs'
import path from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  resetPreparedSequenceForTests,
  usePreparedStore,
} from '../../src/store/usePreparedStore'
import { buildRouteHref, parseAppRoute } from '../../src/utils/routing'
import type { AssetCatalog } from '../../src/types/catalog'

const catalog = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'public/models/catalog.json'), 'utf8'),
) as AssetCatalog

describe('usePreparedStore (Pre-AR Arrangement Builder)', () => {
  beforeEach(() => {
    usePreparedStore.getState().clearAll()
    resetPreparedSequenceForTests()
  })

  it('creates unique IDs even for repeated identical plant-planter combinations', () => {
    const store = usePreparedStore.getState()
    const a = store.addArrangement(catalog, 'areca_palm', 'dark_ribbed_ceramic_21')
    const b = store.addArrangement(catalog, 'areca_palm', 'dark_ribbed_ceramic_21')
    const c = store.duplicateArrangement(catalog, a!.id)

    expect(a).not.toBeNull()
    expect(b).not.toBeNull()
    expect(c).not.toBeNull()
    expect(new Set([a!.id, b!.id, c!.id]).size).toBe(3)
    expect(usePreparedStore.getState().arrangements).toHaveLength(3)
  })

  it('enforces compatibility rules unless research override is enabled', () => {
    const store = usePreparedStore.getState()
    const blocked = store.addArrangement(catalog, 'golden_barrel_cactus', 'espresso_square_60')
    expect(blocked).toBeNull()
    expect(usePreparedStore.getState().arrangements).toHaveLength(0)

    const allowed = store.addArrangement(catalog, 'golden_barrel_cactus', 'espresso_square_60', {
      allowResearchOverride: true,
    })
    expect(allowed).not.toBeNull()
  })

  it('updates planter before AR and removes only the targeted entry', () => {
    const store = usePreparedStore.getState()
    const a = store.addArrangement(catalog, 'areca_palm', 'dark_ribbed_ceramic_21')!
    const b = store.addArrangement(catalog, 'monstera_deliciosa', 'terrazzo_egg_45')!

    expect(store.updatePlanter(catalog, a.id, 'harlequin_ceramic_40')).toBe(true)
    expect(usePreparedStore.getState().arrangements.find((x) => x.id === a.id)?.planterId).toBe(
      'harlequin_ceramic_40',
    )
    // Incompatible update rejected without mutating
    expect(store.updatePlanter(catalog, a.id, 'terracotta_rolled_rim_22')).toBe(false)
    expect(usePreparedStore.getState().arrangements.find((x) => x.id === a.id)?.planterId).toBe(
      'harlequin_ceramic_40',
    )

    store.removeArrangement(a.id)
    const remaining = usePreparedStore.getState().arrangements
    expect(remaining).toHaveLength(1)
    expect(remaining[0].id).toBe(b.id)
  })

  it('preserves prepared list independently of routing transitions', () => {
    const store = usePreparedStore.getState()
    store.addArrangement(catalog, 'areca_palm', 'dark_ribbed_ceramic_21')

    const detail = parseAppRoute('/plants/areca-palm', '?planter=harlequin_ceramic_40&ar-debug=1', catalog)
    expect(detail).toEqual({
      view: 'detail',
      plantId: 'areca_palm',
      planterId: 'harlequin_ceramic_40',
    })
    expect(buildRouteHref({ view: 'builder' }, '?ar-debug=1')).toBe('/ar-list?ar-debug=1')
    expect(usePreparedStore.getState().arrangements).toHaveLength(1)
  })
})
