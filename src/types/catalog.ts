export type SizeClass = 'S' | 'M' | 'L' | 'XL'

export type EnvironmentType = 'indoor' | 'indoor_outdoor' | 'outdoor'

export type Vec3Tuple = [number, number, number]

export interface SizeClassDefinition {
  label: string
  innerOpeningRangeM: [number, number]
}

export interface AssetMetrics {
  sizeBytes: number
  renderedTris: number
  drawCalls: number
  materials: number
  images: number
  textureFormats: Record<string, number>
}

export interface PlantDimensionsM {
  width: number
  depth: number
  /** Height from soil line (y = 0) to highest vertex. */
  aboveSoilHeightM: number
  /** Full mesh bounding height from lowest buried root vertex to highest vertex. */
  totalMeshHeightM: number
  /** Depth of vertices extending below soil line (y = 0), positive meters. */
  rootTuckDepthM: number
}

export interface AlignmentConfig {
  mode: 'soil_line_origin'
  offsetM: Vec3Tuple
  defaultScale: number
}

export interface PlantAsset {
  id: string
  legacyId: string
  name: string
  scientificName: string
  description: string
  modelUrl: string
  thumbnailUrl: string
  environment: EnvironmentType
  environmentLabel: string
  category: string
  light: string
  visualStyle: string
  defaultPlanterId: string
  compatibleSizeClasses: SizeClass[]
  compatiblePlanterIds: string[]
  dimensionsM: PlantDimensionsM
  stemClusterRadiusM: number
  alignment: AlignmentConfig
  compression: string
  requiresDraco: boolean
  extensionsUsed: string[]
  extensionsRequired: string[]
  textureResolution?: string
  sharedAtlasNote?: string
  metrics: AssetMetrics
}

export interface PlanterInnerOpening {
  shape: 'round' | 'square'
  diameter?: number
  width?: number
  depth?: number
}

export interface PlanterAnchorConfig {
  nodeName: string
  positionM: Vec3Tuple
}

export interface PlanterAsset {
  id: string
  name: string
  shortName: string
  subtitle: string
  sizeLabel: string
  sizeClass: SizeClass
  shape: 'round' | 'square'
  swatch: string
  modelUrl: string
  thumbnailUrl: string
  environment: EnvironmentType
  visualStyle: string
  surfaceDressing: string
  dimensionsM: {
    width: number
    height: number
    depth: number
  }
  innerOpeningM: PlanterInnerOpening
  soilHeightM: number
  soilRecessFromRimM: number
  anchor: PlanterAnchorConfig
  compatiblePlantIds: string[]
  compression: string
  requiresDraco: boolean
  extensionsUsed: string[]
  extensionsRequired: string[]
  textureResolution?: string
  metrics: AssetMetrics
}

export interface CatalogStandard {
  format: 'glb'
  glTFVersion: '2.0'
  upAxis: 'Y'
  forwardAxis: '+Z'
  units: 'meters'
  idConvention: 'snake_case'
  plantOrigin: string
  plantRootTuckRangeM: [number, number]
  planterOrigin: string
  attachmentNodeName: string
  dracoDecoderPath: string
}

export interface AssetCatalog {
  schemaVersion: string
  generatedFrom: string
  researchCompatibilityOverrideSupported: boolean
  standard: CatalogStandard
  sizeClasses: Record<SizeClass, SizeClassDefinition>
  plants: PlantAsset[]
  planters: PlanterAsset[]
}

export interface CompatibilityResult {
  compatible: boolean
  overridden: boolean
  reason?: string
}
