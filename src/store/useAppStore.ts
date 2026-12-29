import { create } from 'zustand'
import type { AssetCatalog } from '../types/catalog'

export type ViewerMode = 'studio' | 'benchmark'

interface AppState {
  catalog: AssetCatalog | null
  catalogError: string | null
  isLoadingCatalog: boolean
  selectedPlantId: string
  selectedPlanterId: string
  researchOverrideEnabled: boolean
  viewerMode: ViewerMode
  setCatalog: (catalog: AssetCatalog) => void
  setCatalogError: (error: string | null) => void
  setLoadingCatalog: (loading: boolean) => void
  setSelectedPlantId: (plantId: string) => void
  setSelectedPlanterId: (planterId: string) => void
  setResearchOverrideEnabled: (enabled: boolean) => void
  setViewerMode: (mode: ViewerMode) => void
}

export const useAppStore = create<AppState>((set) => ({
  catalog: null,
  catalogError: null,
  isLoadingCatalog: false,
  selectedPlantId: 'areca_palm',
  selectedPlanterId: 'dark_ribbed_ceramic_21',
  researchOverrideEnabled: false,
  viewerMode: 'studio',
  setCatalog: (catalog) => {
    const defaultPlant = catalog.plants.find((p) => p.id === 'areca_palm') ?? catalog.plants[0]
    set({
      catalog,
      catalogError: null,
      isLoadingCatalog: false,
      selectedPlantId: defaultPlant.id,
      selectedPlanterId: defaultPlant.defaultPlanterId,
    })
  },
  setCatalogError: (catalogError) => set({ catalogError, isLoadingCatalog: false }),
  setLoadingCatalog: (isLoadingCatalog) => set({ isLoadingCatalog }),
  setSelectedPlantId: (selectedPlantId) =>
    set((state) => {
      if (!state.catalog) return { selectedPlantId }
      const plant = state.catalog.plants.find((p) => p.id === selectedPlantId)
      if (!plant) return { selectedPlantId }
      const keepPlanter =
        state.researchOverrideEnabled || plant.compatiblePlanterIds.includes(state.selectedPlanterId)
      return {
        selectedPlantId,
        selectedPlanterId: keepPlanter ? state.selectedPlanterId : plant.defaultPlanterId,
      }
    }),
  setSelectedPlanterId: (selectedPlanterId) => set({ selectedPlanterId }),
  setResearchOverrideEnabled: (researchOverrideEnabled) =>
    set((state) => {
      if (researchOverrideEnabled || !state.catalog) {
        return { researchOverrideEnabled }
      }
      const plant = state.catalog.plants.find((p) => p.id === state.selectedPlantId)
      const planterValid = plant?.compatiblePlanterIds.includes(state.selectedPlanterId)
      return {
        researchOverrideEnabled,
        selectedPlanterId:
          planterValid || !plant ? state.selectedPlanterId : plant.defaultPlanterId,
      }
    }),
  setViewerMode: (viewerMode) => set({ viewerMode }),
}))
