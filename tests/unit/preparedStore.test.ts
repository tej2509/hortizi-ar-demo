import fs from 'node:fs'
import path from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  PREPARED_SCHEMA_VERSION,
  PREPARED_STORAGE_KEY,
  parseAndValidatePreparedList,
  resetPreparedSequenceForTests,
  serializePreparedList,
  usePreparedStore,
} from '../../src/store/usePreparedStore'
import { buildRouteHref, parseAppRoute } from '../../src/utils/routing'
import type { AssetCatalog } from '../../src/types/catalog'

const catalog = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'public/models/catalog.json'), 'utf8'),
) as AssetCatalog

function createMemoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    clear: () => map.clear(),
    getItem: (key) => map.get(key) ?? null,
    key: (index) => Array.from(map.keys())[index] ?? null,
    removeItem: (key) => {
      map.delete(key)
    },
    setItem: (key, value) => {
      map.set(key, value)
    },
  }
}

describe('usePreparedStore (Pre-AR Arrangement Builder & Persistence)', () => {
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

  it('round-trips valid entries and preserves unique IDs across hydration', () => {
    const storage = createMemoryStorage()
    const entries = [
      { id: 'prep_4_abc', plantId: 'areca_palm', planterId: 'dark_ribbed_ceramic_21' },
      { id: 'prep_7_def', plantId: 'china_doll', planterId: 'harlequin_ceramic_40' },
    ]
    storage.setItem(PREPARED_STORAGE_KEY, serializePreparedList(entries))

    const report = usePreparedStore.getState().hydrateFromStorage(catalog, storage)
    expect(report.hadError).toBe(false)
    expect(report.droppedCount).toBe(0)
    expect(usePreparedStore.getState().arrangements).toEqual(entries)

    // Subsequent generated IDs must stay unique and avoid colliding with restored sequence
    const added = usePreparedStore
      .getState()
      .addArrangement(catalog, 'monstera_deliciosa', 'terrazzo_egg_45')
    expect(added?.id).toMatch(/^prep_8_/)
  })

  it('safely drops unknown IDs, normalizes legacy plant aliases, and deduplicates duplicate IDs', () => {
    const payload = JSON.stringify({
      version: PREPARED_SCHEMA_VERSION,
      items: [
        { id: 'dup_1', plantId: 'areca-palm', planterId: 'dark_ribbed_ceramic_21' },
        { id: 'dup_1', plantId: 'china_doll', planterId: 'harlequin_ceramic_40' },
        { id: 'bad_plant', plantId: 'ghost_fern', planterId: 'terrazzo_egg_45' },
        { id: 'bad_planter', plantId: 'china_doll', planterId: 'missing_pot' },
        { id: '', plantId: 'china_doll', planterId: 'harlequin_ceramic_40' },
        null,
      ],
    })

    const report = parseAndValidatePreparedList(payload, catalog)
    expect(report.hadError).toBe(false)
    expect(report.droppedCount).toBe(4)
    expect(report.arrangements).toHaveLength(2)
    expect(report.arrangements[0].plantId).toBe('areca_palm')
    expect(report.arrangements[0].id).toBe('dup_1')
    expect(report.arrangements[1].id).not.toBe('dup_1')
  })

  it('handles corrupt JSON and outdated schema versions safely by clearing storage', () => {
    const storage = createMemoryStorage()
    storage.setItem(PREPARED_STORAGE_KEY, '{not valid json')
    const badJsonReport = usePreparedStore.getState().hydrateFromStorage(catalog, storage)
    expect(badJsonReport.hadError).toBe(true)
    expect(storage.getItem(PREPARED_STORAGE_KEY)).toBeNull()
    expect(usePreparedStore.getState().hydrationNotice).toContain('reset')

    storage.setItem(
      PREPARED_STORAGE_KEY,
      JSON.stringify({ version: 99, items: [{ id: 'x', plantId: 'china_doll', planterId: 'harlequin_ceramic_40' }] }),
    )
    const oldSchemaReport = usePreparedStore.getState().hydrateFromStorage(catalog, storage)
    expect(oldSchemaReport.hadError).toBe(true)
    expect(storage.getItem(PREPARED_STORAGE_KEY)).toBeNull()
    expect(usePreparedStore.getState().arrangements).toHaveLength(0)
  })

  it('clears persisted notice and storage cleanly on clearAll', () => {
    const storage = createMemoryStorage()
    storage.setItem(PREPARED_STORAGE_KEY, '{broken')
    usePreparedStore.getState().hydrateFromStorage(catalog, storage)
    expect(usePreparedStore.getState().hydrationNotice).not.toBeNull()

    usePreparedStore.getState().clearAll()
    expect(usePreparedStore.getState().arrangements).toHaveLength(0)
    expect(usePreparedStore.getState().hydrationNotice).toBeNull()
  })
})
