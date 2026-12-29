import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import type { AssetCatalog } from '../../src/types/catalog'
import {
  filterPlants,
  getEnvironmentFilterOptions,
  hasVerifiedScientificName,
} from '../../src/utils/catalogueFilter'

const catalogPath = path.resolve(process.cwd(), 'public/models/catalog.json')
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as AssetCatalog

describe('catalogueFilter', () => {
  it('derives environment filter counts strictly from verified catalog metadata', () => {
    const options = getEnvironmentFilterOptions(catalog.plants)
    expect(options).toEqual([
      { value: 'all', label: 'All', count: 10 },
      { value: 'indoor', label: 'Indoor', count: 5 },
      { value: 'indoor_outdoor', label: 'Indoor & Patio', count: 5 },
    ])
  })

  it('distinguishes verified Latin binomial/hybrid names from descriptive placeholders', () => {
    const lobby = catalog.plants.find((p) => p.id === 'lobby_shrub')!
    const begonia = catalog.plants.find((p) => p.id === 'flowering_begonia')!
    const chinaDoll = catalog.plants.find((p) => p.id === 'china_doll')!

    expect(hasVerifiedScientificName(lobby)).toBe(false)
    expect(hasVerifiedScientificName(begonia)).toBe(true)
    expect(hasVerifiedScientificName(chinaDoll)).toBe(true)
  })

  it('filters by indoor and indoor_outdoor environments without losing items', () => {
    const indoor = filterPlants(catalog.plants, { environment: 'indoor', query: '' })
    const patio = filterPlants(catalog.plants, { environment: 'indoor_outdoor', query: '' })

    expect(indoor.length).toBe(5)
    expect(patio.length).toBe(5)
    expect(indoor.every((p) => p.environment === 'indoor')).toBe(true)
    expect(patio.every((p) => p.environment === 'indoor_outdoor')).toBe(true)
  })

  it('searches by common name, verified scientific name, and category case-insensitively', () => {
    expect(filterPlants(catalog.plants, { environment: 'all', query: 'areca' }).map((p) => p.id)).toEqual([
      'areca_palm',
    ])
    expect(
      filterPlants(catalog.plants, { environment: 'all', query: 'radermachera' }).map((p) => p.id),
    ).toEqual(['china_doll'])
    expect(
      filterPlants(catalog.plants, { environment: 'all', query: 'succulent' }).map((p) => p.id),
    ).toEqual(['golden_barrel_cactus'])
    // Placeholder scientificName should not masquerade as verified Latin taxonomy during search
    expect(
      filterPlants(catalog.plants, { environment: 'all', query: 'ficus' }).map((p) => p.id),
    ).toEqual([])
  })

  it('combines environment filter and search query cleanly and returns empty when unmatched', () => {
    expect(
      filterPlants(catalog.plants, { environment: 'indoor', query: 'bougainvillea' }),
    ).toEqual([])
    expect(
      filterPlants(catalog.plants, { environment: 'indoor_outdoor', query: 'bougainvillea' }).map(
        (p) => p.id,
      ),
    ).toEqual(['bougainvillea'])
  })
})
