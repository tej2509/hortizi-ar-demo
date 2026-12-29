export {
  AssetManager,
  collectGpuResources,
  sharedAssetManager,
} from './assetManager'
export type {
  AssetHandle,
  AssetManagerOptions,
  AssetManagerStats,
  GpuResourceSet,
  LoadedAssetRecord,
} from './assetManager'
export {
  checkCompatibility,
  clearCatalogCache,
  findPlantById,
  findPlanterById,
  formatMegabytes,
  getPlantersForPlant,
  loadCatalog,
  validateCatalogShape,
} from './catalog'
export { createAssetLoaders, DEFAULT_DRACO_DECODER_PATH, loadGlb } from './gltfLoader'
export type { LoaderBundle } from './gltfLoader'
