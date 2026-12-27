import { create } from 'zustand'
import type { AssetCatalog } from '../types/catalog'

interface AppState {
  catalog: AssetCatalog | null
  catalogError: string | null
  isLoadingCatalog: boolean
  researchOverrideEnabled: boolean
  setCatalog: (catalog: AssetCatalog) => void
  setCatalogError: (error: string | null) => void
  setLoadingCatalog: (loading: boolean) => void
  setResearchOverrideEnabled: (enabled: boolean) => void
}

export const useAppStore = create<AppState>((set) => ({
  catalog: null,
  catalogError: null,
  isLoadingCatalog: false,
  researchOverrideEnabled: false,
  setCatalog: (catalog) => set({ catalog, catalogError: null, isLoadingCatalog: false }),
  setCatalogError: (catalogError) => set({ catalogError, isLoadingCatalog: false }),
  setLoadingCatalog: (isLoadingCatalog) => set({ isLoadingCatalog }),
  setResearchOverrideEnabled: (researchOverrideEnabled) => set({ researchOverrideEnabled }),
}))
