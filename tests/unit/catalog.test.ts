import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  checkCompatibility,
  findPlantById,
  findPlanterById,
  getPlantersForPlant,
  validateCatalogShape,
} from '../../src/assets/catalog'
import type { AssetCatalog } from '../../src/types/catalog'

const PUBLIC_DIR = path.resolve(process.cwd(), 'public')
const CATALOG_PATH = path.join(PUBLIC_DIR, 'models', 'catalog.json')

function readCatalog(): AssetCatalog {
  return JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8')) as AssetCatalog
}

describe('normalized asset catalog', () => {
  const catalog = readCatalog()

  it('passes strict schema validation', () => {
    expect(() => validateCatalogShape(catalog)).not.toThrow()
    expect(catalog.schemaVersion).toBe('2.0.0')
    expect(catalog.plants).toHaveLength(10)
    expect(catalog.planters).toHaveLength(6)
    expect(catalog.standard.units).toBe('meters')
    expect(catalog.standard.idConvention).toBe('snake_case')
  })

  it('uses snake_case IDs and separates above-soil vs total mesh height', () => {
    for (const plant of catalog.plants) {
      expect(plant.id).toMatch(/^[a-z0-9_]+$/)
      expect(plant.dimensionsM.aboveSoilHeightM).toBeGreaterThan(0)
      expect(plant.dimensionsM.rootTuckDepthM).toBeGreaterThan(0)
      expect(plant.dimensionsM.totalMeshHeightM).toBeCloseTo(
        plant.dimensionsM.aboveSoilHeightM + plant.dimensionsM.rootTuckDepthM,
        3,
      )
    }
  })

  it('flags the 4 Draco-compressed assets accurately', () => {
    const dracoIds = [
      ...catalog.plants.filter((p) => p.requiresDraco).map((p) => p.id),
      ...catalog.planters.filter((p) => p.requiresDraco).map((pl) => pl.id),
    ].sort()
    expect(dracoIds).toEqual([
      'china_doll',
      'espresso_square_60',
      'harlequin_ceramic_40',
      'lobby_shrub',
    ])
  })

  it('preserves plant_anchor metadata on every planter', () => {
    for (const planter of catalog.planters) {
      expect(planter.anchor.nodeName).toBe('plant_anchor')
      expect(planter.anchor.positionM).toHaveLength(3)
      expect(planter.anchor.positionM[1]).toBeGreaterThan(0)
      expect(planter.anchor.positionM[1]).toBeLessThan(planter.dimensionsM.height)
    }
  })

  it('resolves strict compatibility and optional research override', () => {
    const cactus = findPlantById(catalog, 'golden_barrel_cactus')
    const square = findPlanterById(catalog, 'espresso_square_60')
    expect(cactus).toBeDefined()
    expect(square).toBeDefined()

    const strict = checkCompatibility(cactus!, square!)
    expect(strict.compatible).toBe(false)
    expect(strict.overridden).toBe(false)

    const overridden = checkCompatibility(cactus!, square!, { allowResearchOverride: true })
    expect(overridden.compatible).toBe(true)
    expect(overridden.overridden).toBe(true)

    expect(getPlantersForPlant(catalog, cactus!).length).toBeLessThan(catalog.planters.length)
    expect(
      getPlantersForPlant(catalog, cactus!, { allowResearchOverride: true }),
    ).toHaveLength(catalog.planters.length)
  })

  it('resolves legacy kebab-case plant IDs via legacyId alias', () => {
    const plant = findPlantById(catalog, 'areca-palm')
    expect(plant?.id).toBe('areca_palm')
  })

  it('points to existing GLB, WebP preview, and Draco decoder files', () => {
    for (const asset of [...catalog.plants, ...catalog.planters]) {
      expect(fs.existsSync(path.join(PUBLIC_DIR, asset.modelUrl))).toBe(true)
      expect(fs.existsSync(path.join(PUBLIC_DIR, asset.thumbnailUrl))).toBe(true)
    }
    const dracoDir = path.join(PUBLIC_DIR, catalog.standard.dracoDecoderPath)
    expect(fs.existsSync(path.join(dracoDir, 'draco_decoder.js'))).toBe(true)
    expect(fs.existsSync(path.join(dracoDir, 'draco_decoder.wasm'))).toBe(true)
    expect(fs.existsSync(path.join(dracoDir, 'draco_wasm_wrapper.js'))).toBe(true)
  })
})
