import { create } from 'zustand'
import { checkCompatibility, findPlantById, findPlanterById } from '../assets/catalog'
import type { AssetCatalog } from '../types/catalog'

/**
 * A single pre-AR plant+planter combination configured by the user.
 * Not an e-commerce cart item — contains zero pricing/checkout fields.
 */
export interface PreparedArrangement {
  id: string
  plantId: string
  planterId: string
}

export const PREPARED_STORAGE_KEY = 'hortizi.prepared-arrangements.v1'
export const PREPARED_SCHEMA_VERSION = 1

interface PersistedPreparedPayload {
  version: number
  items: unknown[]
}

export interface HydrationReport {
  arrangements: PreparedArrangement[]
  droppedCount: number
  hadError: boolean
}

interface PreparedStoreState {
  arrangements: PreparedArrangement[]
  hydrationNotice: string | null
  hydrateFromStorage: (catalog: AssetCatalog, storage?: Storage | null) => HydrationReport
  dismissHydrationNotice: () => void
  addArrangement: (
    catalog: AssetCatalog,
    plantId: string,
    planterId: string,
    options?: { allowResearchOverride?: boolean },
  ) => PreparedArrangement | null
  updatePlanter: (
    catalog: AssetCatalog,
    id: string,
    planterId: string,
    options?: { allowResearchOverride?: boolean },
  ) => boolean
  duplicateArrangement: (catalog: AssetCatalog, id: string) => PreparedArrangement | null
  removeArrangement: (id: string) => void
  clearAll: () => void
}

let nextPreparedSeq = 1

function generatePreparedId(): string {
  const seq = nextPreparedSeq++
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `prep_${seq}_${crypto.randomUUID().slice(0, 8)}`
  }
  return `prep_${seq}_${Date.now().toString(36)}`
}

function getDefaultStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage
    }
  } catch {
    // Private browsing or blocked storage
  }
  return null
}

function syncSequenceFromIds(entries: PreparedArrangement[]): void {
  for (const entry of entries) {
    const match = entry.id.match(/^prep_(\d+)_/)
    if (match) {
      const parsed = Number.parseInt(match[1], 10)
      if (Number.isFinite(parsed) && parsed >= nextPreparedSeq) {
        nextPreparedSeq = parsed + 1
      }
    }
  }
}

export function serializePreparedList(arrangements: PreparedArrangement[]): string {
  const payload: PersistedPreparedPayload = {
    version: PREPARED_SCHEMA_VERSION,
    items: arrangements.map(({ id, plantId, planterId }) => ({ id, plantId, planterId })),
  }
  return JSON.stringify(payload)
}

/**
 * Validates raw persisted JSON strictly against the loaded catalog.
 * Drops unknown/corrupt entries safely and guarantees unique IDs.
 */
export function parseAndValidatePreparedList(
  raw: string | null,
  catalog: AssetCatalog,
): HydrationReport {
  if (!raw) {
    return { arrangements: [], droppedCount: 0, hadError: false }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { arrangements: [], droppedCount: 0, hadError: true }
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    (parsed as { version?: unknown }).version !== PREPARED_SCHEMA_VERSION ||
    !Array.isArray((parsed as { items?: unknown }).items)
  ) {
    return { arrangements: [], droppedCount: 0, hadError: true }
  }

  const rawItems = (parsed as { items: unknown[] }).items
  const valid: PreparedArrangement[] = []
  const seenIds = new Set<string>()
  let droppedCount = 0

  for (const item of rawItems) {
    if (!item || typeof item !== 'object') {
      droppedCount += 1
      continue
    }
    const rec = item as { id?: unknown; plantId?: unknown; planterId?: unknown }
    if (
      typeof rec.id !== 'string' ||
      rec.id.trim().length === 0 ||
      typeof rec.plantId !== 'string' ||
      typeof rec.planterId !== 'string'
    ) {
      droppedCount += 1
      continue
    }

    const plant = findPlantById(catalog, rec.plantId)
    const planter = findPlanterById(catalog, rec.planterId)
    if (!plant || !planter) {
      droppedCount += 1
      continue
    }

    let uniqueId = rec.id.trim()
    if (seenIds.has(uniqueId)) {
      uniqueId = generatePreparedId()
    }
    seenIds.add(uniqueId)

    valid.push({
      id: uniqueId,
      plantId: plant.id,
      planterId: planter.id,
    })
  }

  return { arrangements: valid, droppedCount, hadError: false }
}

function writePreparedStorage(
  arrangements: PreparedArrangement[],
  storage: Storage | null = getDefaultStorage(),
): void {
  if (!storage) return
  try {
    if (arrangements.length === 0) {
      storage.removeItem(PREPARED_STORAGE_KEY)
    } else {
      storage.setItem(PREPARED_STORAGE_KEY, serializePreparedList(arrangements))
    }
  } catch {
    // Ignore quota / security errors gracefully
  }
}

export function resetPreparedSequenceForTests(): void {
  nextPreparedSeq = 1
}

export const usePreparedStore = create<PreparedStoreState>((set, get) => ({
  arrangements: [],
  hydrationNotice: null,

  hydrateFromStorage: (catalog, storage = getDefaultStorage()) => {
    if (!storage) {
      return { arrangements: [], droppedCount: 0, hadError: false }
    }
    let raw: string | null = null
    try {
      raw = storage.getItem(PREPARED_STORAGE_KEY)
    } catch {
      return { arrangements: [], droppedCount: 0, hadError: true }
    }

    const report = parseAndValidatePreparedList(raw, catalog)
    syncSequenceFromIds(report.arrangements)

    let notice: string | null = null
    if (report.hadError) {
      writePreparedStorage([], storage)
      notice = 'Previous saved arrangement list was unreadable or outdated and has been reset.'
    } else if (report.droppedCount > 0) {
      writePreparedStorage(report.arrangements, storage)
      notice = `Skipped ${report.droppedCount} unavailable saved entr${report.droppedCount === 1 ? 'y' : 'ies'} that no longer match the catalogue.`
    }

    set({ arrangements: report.arrangements, hydrationNotice: notice })
    return report
  },

  dismissHydrationNotice: () => set({ hydrationNotice: null }),

  addArrangement: (catalog, plantId, planterId, options) => {
    const plant = findPlantById(catalog, plantId)
    const planter = findPlanterById(catalog, planterId)
    if (!plant || !planter) return null
    if (!checkCompatibility(plant, planter, options).compatible) return null

    const entry: PreparedArrangement = {
      id: generatePreparedId(),
      plantId: plant.id,
      planterId: planter.id,
    }
    const next = [...get().arrangements, entry]
    set({ arrangements: next })
    writePreparedStorage(next)
    return entry
  },

  updatePlanter: (catalog, id, planterId, options) => {
    const target = get().arrangements.find((a) => a.id === id)
    if (!target) return false
    const plant = findPlantById(catalog, target.plantId)
    const planter = findPlanterById(catalog, planterId)
    if (!plant || !planter) return false
    if (!checkCompatibility(plant, planter, options).compatible) return false

    const next = get().arrangements.map((a) =>
      a.id === id ? { ...a, planterId: planter.id } : a,
    )
    set({ arrangements: next })
    writePreparedStorage(next)
    return true
  },

  duplicateArrangement: (catalog, id) => {
    const target = get().arrangements.find((a) => a.id === id)
    if (!target) return null
    return get().addArrangement(catalog, target.plantId, target.planterId, {
      allowResearchOverride: true,
    })
  },

  removeArrangement: (id) => {
    const next = get().arrangements.filter((a) => a.id !== id)
    set({ arrangements: next })
    writePreparedStorage(next)
  },

  clearAll: () => {
    set({ arrangements: [], hydrationNotice: null })
    writePreparedStorage([])
  },
}))
