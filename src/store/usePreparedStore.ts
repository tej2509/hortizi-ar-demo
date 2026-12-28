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

interface PreparedStoreState {
  arrangements: PreparedArrangement[]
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

export function resetPreparedSequenceForTests(): void {
  nextPreparedSeq = 1
}

export const usePreparedStore = create<PreparedStoreState>((set, get) => ({
  arrangements: [],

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
    set((state) => ({ arrangements: [...state.arrangements, entry] }))
    return entry
  },

  updatePlanter: (catalog, id, planterId, options) => {
    const target = get().arrangements.find((a) => a.id === id)
    if (!target) return false
    const plant = findPlantById(catalog, target.plantId)
    const planter = findPlanterById(catalog, planterId)
    if (!plant || !planter) return false
    if (!checkCompatibility(plant, planter, options).compatible) return false

    set((state) => ({
      arrangements: state.arrangements.map((a) =>
        a.id === id ? { ...a, planterId: planter.id } : a,
      ),
    }))
    return true
  },

  duplicateArrangement: (catalog, id) => {
    const target = get().arrangements.find((a) => a.id === id)
    if (!target) return null
    return get().addArrangement(catalog, target.plantId, target.planterId, {
      allowResearchOverride: true,
    })
  },

  removeArrangement: (id) =>
    set((state) => ({
      arrangements: state.arrangements.filter((a) => a.id !== id),
    })),

  clearAll: () => set({ arrangements: [] }),
}))
