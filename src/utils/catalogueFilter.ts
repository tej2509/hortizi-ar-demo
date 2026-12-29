import type { PlantAsset } from '../types/catalog'

export type CatalogueEnvironmentFilter = 'all' | 'indoor' | 'indoor_outdoor'

export interface FilterOption {
  value: CatalogueEnvironmentFilter
  label: string
  count: number
}

const BINOMIAL_RE = /^[A-Z][a-z]+(\s+[×x])?\s+[a-z][a-z-]+$/

/**
 * Returns true only when `plant.scientificName` matches a botanical binomial
 * or hybrid name (e.g., "Radermachera sinica", "Begonia × tuberhybrida"),
 * preventing placeholder descriptors like "Indoor Ficus / Shrub Specimen"
 * from being rendered in italic taxonomy typography.
 */
export function hasVerifiedScientificName(plant: PlantAsset): boolean {
  return BINOMIAL_RE.test(plant.scientificName.trim())
}

/**
 * Builds filter options strictly from verified `environment` values in catalog.json.
 */
export function getEnvironmentFilterOptions(plants: PlantAsset[]): FilterOption[] {
  let indoorCount = 0
  let indoorOutdoorCount = 0

  for (const plant of plants) {
    if (plant.environment === 'indoor') indoorCount += 1
    else if (plant.environment === 'indoor_outdoor') indoorOutdoorCount += 1
  }

  return [
    { value: 'all', label: 'All', count: plants.length },
    { value: 'indoor', label: 'Indoor', count: indoorCount },
    { value: 'indoor_outdoor', label: 'Indoor & Patio', count: indoorOutdoorCount },
  ]
}

/**
 * Pure catalogue filter over verified catalog fields (`environment`, `name`,
 * `scientificName`, `category`, and `environmentLabel`).
 */
export function filterPlants(
  plants: PlantAsset[],
  options: { environment: CatalogueEnvironmentFilter; query: string },
): PlantAsset[] {
  const trimmed = options.query.trim().toLowerCase()

  return plants.filter((plant) => {
    if (options.environment !== 'all' && plant.environment !== options.environment) {
      return false
    }
    if (!trimmed) return true

    const haystack = [
      plant.name,
      hasVerifiedScientificName(plant) ? plant.scientificName : '',
      plant.category,
      plant.environmentLabel,
    ]
      .join(' ')
      .toLowerCase()

    return haystack.includes(trimmed)
  })
}
