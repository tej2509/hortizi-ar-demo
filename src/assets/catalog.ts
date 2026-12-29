import type {
  AssetCatalog,
  CompatibilityResult,
  PlantAsset,
  PlanterAsset,
} from '../types/catalog'

const CATALOG_URL = '/models/catalog.json'

let cachedCatalog: AssetCatalog | null = null

export async function loadCatalog(fetchImpl: typeof fetch = fetch): Promise<AssetCatalog> {
  if (cachedCatalog) {
    return cachedCatalog
  }
  const response = await fetchImpl(CATALOG_URL, { cache: 'no-cache' })
  if (!response.ok) {
    throw new Error(`Failed to load asset catalog (${response.status} ${response.statusText})`)
  }
  const data = (await response.json()) as AssetCatalog
  validateCatalogShape(data)
  cachedCatalog = data
  return data
}

export function clearCatalogCache(): void {
  cachedCatalog = null
}

export function validateCatalogShape(catalog: AssetCatalog): void {
  if (!catalog || typeof catalog !== 'object') {
    throw new Error('Catalog must be an object')
  }
  if (!catalog.schemaVersion) {
    throw new Error('Catalog is missing schemaVersion')
  }
  if (!Array.isArray(catalog.plants) || catalog.plants.length === 0) {
    throw new Error('Catalog must contain a non-empty plants array')
  }
  if (!Array.isArray(catalog.planters) || catalog.planters.length === 0) {
    throw new Error('Catalog must contain a non-empty planters array')
  }

  const snakeCasePattern = /^[a-z0-9_]+$/
  const planterIds = new Set<string>()
  for (const planter of catalog.planters) {
    if (!snakeCasePattern.test(planter.id)) {
      throw new Error(`Planter id must be snake_case: ${planter.id}`)
    }
    if (planterIds.has(planter.id)) {
      throw new Error(`Duplicate planter id: ${planter.id}`)
    }
    planterIds.add(planter.id)
  }

  const plantIds = new Set<string>()
  for (const plant of catalog.plants) {
    if (!snakeCasePattern.test(plant.id)) {
      throw new Error(`Plant id must be snake_case: ${plant.id}`)
    }
    if (plantIds.has(plant.id)) {
      throw new Error(`Duplicate plant id: ${plant.id}`)
    }
    plantIds.add(plant.id)
    if (!planterIds.has(plant.defaultPlanterId)) {
      throw new Error(`Plant ${plant.id} references unknown defaultPlanterId: ${plant.defaultPlanterId}`)
    }
    for (const compatId of plant.compatiblePlanterIds) {
      if (!planterIds.has(compatId)) {
        throw new Error(`Plant ${plant.id} references unknown compatiblePlanterId: ${compatId}`)
      }
    }
  }
}

export function findPlantById(catalog: AssetCatalog, plantId: string): PlantAsset | undefined {
  return catalog.plants.find((plant) => plant.id === plantId || plant.legacyId === plantId)
}

export function findPlanterById(catalog: AssetCatalog, planterId: string): PlanterAsset | undefined {
  return catalog.planters.find((planter) => planter.id === planterId)
}

export function checkCompatibility(
  plant: PlantAsset,
  planter: PlanterAsset,
  options?: { allowResearchOverride?: boolean },
): CompatibilityResult {
  const isStrictMatch = plant.compatiblePlanterIds.includes(planter.id)
  if (isStrictMatch) {
    return { compatible: true, overridden: false }
  }
  if (options?.allowResearchOverride) {
    return {
      compatible: true,
      overridden: true,
      reason: `Outside strict size class match (${plant.compatibleSizeClasses.join('/')} vs planter ${planter.sizeClass}) — allowed via research override.`,
    }
  }
  return {
    compatible: false,
    overridden: false,
    reason: `${plant.name} requires size class ${plant.compatibleSizeClasses.join(' or ')}; ${planter.shortName} is ${planter.sizeClass}.`,
  }
}

export function getPlantersForPlant(
  catalog: AssetCatalog,
  plant: PlantAsset,
  options?: { allowResearchOverride?: boolean },
): PlanterAsset[] {
  if (options?.allowResearchOverride) {
    return catalog.planters
  }
  return plant.compatiblePlanterIds
    .map((id) => findPlanterById(catalog, id))
    .filter((item): item is PlanterAsset => Boolean(item))
}

export function formatMegabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
