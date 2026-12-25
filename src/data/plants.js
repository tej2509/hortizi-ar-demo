export const PLANTERS = {
  espresso_square_60: {
    id: 'espresso_square_60',
    name: 'Espresso Wood Square',
    subtitle: 'XL · 60 × 60 cm · Lava rock & river stones',
    sizeClass: 'XL',
    environment: 'indoor',
    widthM: 0.6,
    heightM: 0.85,
    soilHeightM: 0.756,
    previewImg: '/models/modular/previews/planter_espresso_square_60.png',
    swatch: '#2c1e16',
  },
  harlequin_ceramic_40: {
    id: 'harlequin_ceramic_40',
    name: 'Harlequin Ceramic Cylinder',
    subtitle: 'L · Ø 40 cm · Bark mulch',
    sizeClass: 'L',
    environment: 'indoor',
    widthM: 0.4,
    heightM: 0.46,
    soilHeightM: 0.4285,
    previewImg: '/models/modular/previews/planter_harlequin_ceramic_40.png',
    swatch: '#9f9487',
  },
  dark_ribbed_ceramic_21: {
    id: 'dark_ribbed_ceramic_21',
    name: 'Dark Ribbed Ceramic',
    subtitle: 'S · Ø 21 cm · Textured soil',
    sizeClass: 'S',
    environment: 'indoor',
    widthM: 0.211,
    heightM: 0.2845,
    soilHeightM: 0.2659,
    previewImg: '/models/modular/previews/planter_dark_ribbed_ceramic_21.png',
    swatch: '#162024',
  },
}

export const PLANTS = [
  {
    id: 'lobby-shrub',
    name: 'Lobby Shrub-Tree',
    scientificName: 'Indoor Ficus / Shrub Specimen',
    modelUrl: '/models/modular/combos/lobby_shrub__espresso_square_60.glb',
    fileName: 'lobby_shrub__espresso_square_60.glb',
    category: 'Indoor Architectural',
    environment: 'indoor',
    light: 'Bright indirect light',
    placement: 'Floor placement',
    description:
      'Tall multi-stem indoor shrub-tree paired by default with an espresso square planter, white river stone border, and black lava rock.',
    isModular: true,
    defaultPlanterId: 'espresso_square_60',
    compatiblePlanterIds: ['espresso_square_60', 'harlequin_ceramic_40'],
    combos: {
      espresso_square_60: {
        comboId: 'lobby_shrub__espresso_square_60',
        modelUrl: '/models/modular/combos/lobby_shrub__espresso_square_60.glb',
        fileName: 'lobby_shrub__espresso_square_60.glb',
        totalHeightM: 2.45,
        sizeMb: 1.13,
        usesDraco: true,
        assetTag: 'p2-1',
      },
      harlequin_ceramic_40: {
        comboId: 'lobby_shrub__harlequin_ceramic_40',
        modelUrl: '/models/modular/combos/lobby_shrub__harlequin_ceramic_40.glb',
        fileName: 'lobby_shrub__harlequin_ceramic_40.glb',
        totalHeightM: 2.12,
        sizeMb: 1.23,
        usesDraco: true,
        assetTag: 'p2-1',
      },
    },
  },
  {
    id: 'china-doll',
    name: 'China Doll',
    scientificName: 'Radermachera sinica',
    modelUrl: '/models/modular/combos/china_doll__harlequin_ceramic_40.glb',
    fileName: 'china_doll__harlequin_ceramic_40.glb',
    category: 'Indoor Shrub-Tree',
    environment: 'indoor',
    light: 'Bright indirect light',
    placement: 'Floor placement',
    description:
      'Upright, densely clustered bipinnate foliage paired by default with a 20-faceted harlequin ceramic planter ready for interactive 3D and AR preview.',
    isModular: true,
    defaultPlanterId: 'harlequin_ceramic_40',
    compatiblePlanterIds: ['harlequin_ceramic_40', 'espresso_square_60'],
    combos: {
      harlequin_ceramic_40: {
        comboId: 'china_doll__harlequin_ceramic_40',
        modelUrl: '/models/modular/combos/china_doll__harlequin_ceramic_40.glb',
        fileName: 'china_doll__harlequin_ceramic_40.glb',
        totalHeightM: 1.33,
        sizeMb: 2.27,
        usesDraco: true,
        assetTag: 'p2-1',
      },
      espresso_square_60: {
        comboId: 'china_doll__espresso_square_60',
        modelUrl: '/models/modular/combos/china_doll__espresso_square_60.glb',
        fileName: 'china_doll__espresso_square_60.glb',
        totalHeightM: 1.66,
        sizeMb: 2.18,
        usesDraco: true,
        assetTag: 'p2-1',
      },
    },
  },
  {
    id: 'areca-palm',
    name: 'Areca Palm',
    scientificName: 'Dypsis lutescens',
    modelUrl: '/models/modular/combos/areca_palm__dark_ribbed_ceramic_21.glb',
    fileName: 'areca_palm__dark_ribbed_ceramic_21.glb',
    category: 'Indoor Tropical',
    environment: 'indoor',
    light: 'Bright indirect light',
    placement: 'Floor placement',
    description:
      'Graceful, arching palm fronds suited for sunlit interiors, corners, and spacious entryways.',
    isModular: true,
    defaultPlanterId: 'dark_ribbed_ceramic_21',
    compatiblePlanterIds: ['dark_ribbed_ceramic_21', 'harlequin_ceramic_40'],
    combos: {
      dark_ribbed_ceramic_21: {
        comboId: 'areca_palm__dark_ribbed_ceramic_21',
        modelUrl: '/models/modular/combos/areca_palm__dark_ribbed_ceramic_21.glb',
        fileName: 'areca_palm__dark_ribbed_ceramic_21.glb',
        totalHeightM: 1.62,
        sizeMb: 0.71,
        usesDraco: false,
        assetTag: 'p1b-1',
      },
      harlequin_ceramic_40: {
        comboId: 'areca_palm__harlequin_ceramic_40',
        modelUrl: '/models/modular/combos/areca_palm__harlequin_ceramic_40.glb',
        fileName: 'areca_palm__harlequin_ceramic_40.glb',
        totalHeightM: 1.78,
        sizeMb: 2.71,
        usesDraco: false,
        assetTag: 'p1b-1',
      },
    },
  },
  {
    id: 'untitled-plant',
    name: 'Garden Specimen',
    scientificName: 'Botanical 3D Model',
    modelUrl: '/models/Untitled.glb',
    fileName: 'Untitled.glb',
    category: 'Botanical Collection',
    environment: 'indoor',
    light: 'Detailed 3D mesh',
    placement: 'Floor placement',
    description:
      'High-detail botanical 3D model ready for interactive 360-degree inspection and floor-scale AR preview.',
    isModular: false,
    defaultPlanterId: null,
    compatiblePlanterIds: [],
    combos: null,
  },
]

export function getActivePlantAsset(plant, planterId) {
  if (!plant.isModular || !plant.combos) {
    return {
      comboId: plant.id,
      modelUrl: plant.modelUrl,
      fileName: plant.fileName,
      totalHeightM: null,
      sizeMb: null,
      usesDraco: false,
      assetTag: null,
      planter: null,
      isDefaultPlanter: true,
    }
  }

  const validPlanterId =
    planterId && plant.compatiblePlanterIds.includes(planterId) && plant.combos[planterId]
      ? planterId
      : plant.defaultPlanterId

  const combo = plant.combos[validPlanterId]
  return {
    ...combo,
    planter: PLANTERS[validPlanterId] ?? null,
    isDefaultPlanter: validPlanterId === plant.defaultPlanterId,
  }
}
