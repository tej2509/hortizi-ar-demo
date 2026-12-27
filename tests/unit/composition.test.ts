import { Box3, BoxGeometry, Group, Mesh, MeshBasicMaterial, Object3D } from 'three'
import { describe, expect, it } from 'vitest'
import {
  applyComposition,
  createArrangementRig,
  replacePlanterOnRig,
  replacePlantOnRig,
  resolvePlanterAnchor,
} from '../../src/scene/composition'
import { useAppStore } from '../../src/store/useAppStore'
import type { AssetCatalog, PlantAsset, PlanterAsset } from '../../src/types/catalog'

function makePlanterMeta(id: string, anchorY: number, height: number): PlanterAsset {
  return {
    id,
    name: id,
    shortName: id,
    subtitle: '',
    sizeLabel: '40 cm',
    sizeClass: 'L',
    shape: 'round',
    swatch: '#333333',
    modelUrl: `/models/planters/${id}.glb`,
    thumbnailUrl: `/models/previews/planter_${id}.webp`,
    environment: 'indoor',
    visualStyle: 'test',
    surfaceDressing: 'soil',
    dimensionsM: { width: 0.4, height, depth: 0.4 },
    innerOpeningM: { shape: 'round', diameter: 0.35 },
    soilHeightM: anchorY,
    soilRecessFromRimM: height - anchorY,
    anchor: { nodeName: 'plant_anchor', positionM: [0, anchorY, 0] },
    compatiblePlantIds: ['plant_a', 'plant_b'],
    compression: 'none',
    requiresDraco: false,
    extensionsUsed: [],
    extensionsRequired: [],
    metrics: { sizeBytes: 100, renderedTris: 12, drawCalls: 1, materials: 1, images: 0, textureFormats: {} },
  }
}

function makePlantMeta(id: string, aboveSoil: number, tuck: number, offsetM: [number, number, number] = [0, 0, 0]): PlantAsset {
  return {
    id,
    legacyId: id,
    name: id,
    scientificName: id,
    description: '',
    modelUrl: `/models/plants/${id}.glb`,
    thumbnailUrl: `/models/previews/plant_${id}_thumb.webp`,
    environment: 'indoor',
    environmentLabel: 'Indoor',
    category: 'test',
    light: 'bright',
    visualStyle: 'test',
    defaultPlanterId: 'pot_a',
    compatibleSizeClasses: ['L'],
    compatiblePlanterIds: ['pot_a'],
    dimensionsM: {
      width: 0.5,
      depth: 0.5,
      aboveSoilHeightM: aboveSoil,
      totalMeshHeightM: aboveSoil + tuck,
      rootTuckDepthM: tuck,
    },
    stemClusterRadiusM: 0.05,
    alignment: { mode: 'soil_line_origin', offsetM, defaultScale: 1 },
    compression: 'none',
    requiresDraco: false,
    extensionsUsed: [],
    extensionsRequired: [],
    metrics: { sizeBytes: 100, renderedTris: 12, drawCalls: 1, materials: 1, images: 0, textureFormats: {} },
  }
}

function makePlanterMesh(opts: {
  height: number
  anchorY: number
  includeAnchor?: boolean
  bottomOffset?: number
  nestedScale?: number
  nestedRotationY?: number
}): Group {
  const root = new Group()
  const inner = new Group()
  const s = opts.nestedScale ?? 1
  inner.scale.setScalar(s)
  inner.rotation.y = opts.nestedRotationY ?? 0
  inner.position.set(0, opts.bottomOffset ?? 0, 0)

  const geo = new BoxGeometry(0.4 / s, opts.height / s, 0.4 / s)
  const mesh = new Mesh(geo, new MeshBasicMaterial())
  mesh.position.y = opts.height / (2 * s)
  inner.add(mesh)

  if (opts.includeAnchor !== false) {
    const anchor = new Object3D()
    anchor.name = 'plant_anchor'
    anchor.position.set(0, opts.anchorY / s, 0)
    inner.add(anchor)
  }

  root.add(inner)
  return root
}

function makePlantMesh(aboveSoil: number, tuck: number): Group {
  const root = new Group()
  const totalH = aboveSoil + tuck
  const geo = new BoxGeometry(0.3, totalH, 0.3)
  const mesh = new Mesh(geo, new MeshBasicMaterial())
  mesh.position.y = aboveSoil - totalH / 2
  root.add(mesh)
  return root
}

describe('composition engine', () => {
  it('grounds planter at y=0 and seats plant root tuck below plant_anchor', () => {
    const rig = createArrangementRig('test')
    const planterMeta = makePlanterMeta('pot_a', 0.42, 0.46)
    const plantMeta = makePlantMeta('plant_a', 1.0, 0.025)

    // Intentionally float planter +0.15 m above floor to verify grounding correction
    const planterObj = makePlanterMesh({ height: 0.46, anchorY: 0.42, bottomOffset: 0.15 })
    const plantObj = makePlantMesh(1.0, 0.025)

    const report = applyComposition(rig, planterObj, plantObj, planterMeta, plantMeta)

    expect(report.anchorSource).toBe('node')
    expect(report.planterFloorOffsetY).toBeCloseTo(-0.15, 3)
    expect(report.anchorLocalPosition[1]).toBeCloseTo(0.42, 3)
    expect(report.rootTuckDepthM).toBeCloseTo(0.025, 3)
    expect(report.totalHeightM).toBeCloseTo(1.42, 3)

    const planterBox = new Box3().setFromObject(rig.planterGroup)
    expect(planterBox.min.y).toBeCloseTo(0, 3)

    const plantBox = new Box3().setFromObject(rig.plantGroup)
    expect(plantBox.min.y).toBeCloseTo(0.42 - 0.025, 3)
  })

  it('resolves nested scaled/rotated/translated plant_anchor transforms accurately', () => {
    const rig = createArrangementRig('nested')
    rig.arrangementGroup.position.set(1.5, 0.2, -0.5)
    rig.arrangementGroup.rotation.y = Math.PI / 4

    const planterMeta = makePlanterMeta('pot_nested', 0.4, 0.5)
    const planterObj = makePlanterMesh({
      height: 0.5,
      anchorY: 0.4,
      nestedScale: 2,
      nestedRotationY: Math.PI / 3,
      bottomOffset: 0.1,
    })

    rig.planterGroup.add(planterObj)
    const anchor = resolvePlanterAnchor(rig.planterGroup, planterObj, planterMeta)
    expect(anchor.source).toBe('node')
    expect(anchor.localPosition.x).toBeCloseTo(0, 3)
    expect(anchor.localPosition.y).toBeCloseTo(0.5, 3) // 0.4 + 0.1 before grounding
    expect(anchor.localPosition.z).toBeCloseTo(0, 3)
  })

  it('falls back to catalog metadata anchor when plant_anchor node is missing', () => {
    const rig = createArrangementRig('fallback')
    const planterMeta = makePlanterMeta('pot_no_anchor', 0.35, 0.4)
    const plantMeta = makePlantMeta('plant_a', 0.8, 0.02)

    const planterObj = makePlanterMesh({ height: 0.4, anchorY: 0.35, includeAnchor: false })
    const plantObj = makePlantMesh(0.8, 0.02)

    const report = applyComposition(rig, planterObj, plantObj, planterMeta, plantMeta)
    expect(report.anchorSource).toBe('metadata_fallback')
    expect(report.anchorLocalPosition).toEqual([0, 0.35, 0])
  })

  it('supports independent child replacement without disturbing parent transform', () => {
    const rig = createArrangementRig('swap')
    rig.arrangementGroup.position.set(2, 0, -1)
    rig.arrangementGroup.rotation.y = 0.7

    const potA = makePlanterMeta('pot_a', 0.25, 0.28)
    const potB = makePlanterMeta('pot_b', 0.75, 0.85)
    const plantA = makePlantMeta('plant_a', 1.0, 0.02)
    const plantB = makePlantMeta('plant_b', 0.6, 0.02)

    applyComposition(
      rig,
      makePlanterMesh({ height: 0.28, anchorY: 0.25 }),
      makePlantMesh(1.0, 0.02),
      potA,
      plantA,
    )

    // Swap only planter: plant moves up to potB's higher anchor; parent stays put
    const report1 = replacePlanterOnRig(
      rig,
      makePlanterMesh({ height: 0.85, anchorY: 0.75 }),
      potB,
      plantA,
    )
    expect(report1.anchorLocalPosition[1]).toBeCloseTo(0.75, 3)
    expect(report1.totalHeightM).toBeCloseTo(1.75, 3)
    expect(rig.arrangementGroup.position.x).toBeCloseTo(2, 5)
    expect(rig.arrangementGroup.rotation.y).toBeCloseTo(0.7, 5)

    // Swap only plant: planter remains untouched; total height updates to potB anchor + plantB
    const report2 = replacePlantOnRig(rig, makePlantMesh(0.6, 0.02), potB, plantB)
    expect(report2.totalHeightM).toBeCloseTo(1.35, 3)
    expect(rig.arrangementGroup.position.z).toBeCloseTo(-1, 5)
  })

  it('applies per-pair offset overrides when provided', () => {
    const rig = createArrangementRig('override')
    const pot = makePlanterMeta('pot_a', 0.4, 0.45)
    const plant = makePlantMeta('plant_a', 1.0, 0.02, [0, 0.01, 0])

    const report = applyComposition(
      rig,
      makePlanterMesh({ height: 0.45, anchorY: 0.4 }),
      makePlantMesh(1.0, 0.02),
      pot,
      plant,
      { plant_a__pot_a: [0.02, -0.005, 0] },
    )
    expect(report.appliedPlantOffsetM[0]).toBeCloseTo(0.02, 4)
    expect(report.appliedPlantOffsetM[1]).toBeCloseTo(0.005, 4)
  })
})

describe('store compatibility & override behavior', () => {
  it('enforces compatible planter fallback when override is disabled', () => {
    const potA = makePlanterMeta('pot_a', 0.25, 0.28)
    const potB = makePlanterMeta('pot_b', 0.75, 0.85)
    const plantA = makePlantMeta('plant_a', 1.0, 0.02)
    plantA.defaultPlanterId = 'pot_a'
    plantA.compatiblePlanterIds = ['pot_a']

    const catalog: AssetCatalog = {
      schemaVersion: '2.0.0',
      generatedFrom: 'test',
      researchCompatibilityOverrideSupported: true,
      standard: {
        format: 'glb',
        glTFVersion: '2.0',
        upAxis: 'Y',
        forwardAxis: '+Z',
        units: 'meters',
        idConvention: 'snake_case',
        plantOrigin: 'soil_line_stem_centroid',
        plantRootTuckRangeM: [-0.03, -0.015],
        planterOrigin: 'bottom_center_floor',
        attachmentNodeName: 'plant_anchor',
        dracoDecoderPath: '/draco/gltf/',
      },
      sizeClasses: {
        S: { label: 'S', innerOpeningRangeM: [0.15, 0.22] },
        M: { label: 'M', innerOpeningRangeM: [0.23, 0.33] },
        L: { label: 'L', innerOpeningRangeM: [0.34, 0.44] },
        XL: { label: 'XL', innerOpeningRangeM: [0.45, 0.65] },
      },
      plants: [plantA],
      planters: [potA, potB],
    }

    const store = useAppStore.getState()
    store.setCatalog(catalog)
    store.setResearchOverrideEnabled(true)
    store.setSelectedPlanterId('pot_b')
    expect(useAppStore.getState().selectedPlanterId).toBe('pot_b')

    // Disabling override resets incompatible selection back to plant default
    store.setResearchOverrideEnabled(false)
    expect(useAppStore.getState().selectedPlanterId).toBe('pot_a')
  })
})
