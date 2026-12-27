import { Box3, Group, Quaternion, Vector3, type Object3D } from 'three'
import type { PlantAsset, PlanterAsset, Vec3Tuple } from '../../types/catalog'

export interface ArrangementRig {
  arrangementGroup: Group
  planterGroup: Group
  plantMountGroup: Group
  plantGroup: Group
}

export interface AnchorResolution {
  source: 'node' | 'metadata_fallback'
  nodeName: string
  /** Position in PlanterGroup local space (meters, after floor grounding). */
  localPosition: Vector3
  /** Optional local quaternion extracted from the anchor node relative to PlanterGroup. */
  localQuaternion: Quaternion
}

export interface CompositionReport {
  planterId: string
  plantId: string
  anchorSource: 'node' | 'metadata_fallback'
  anchorLocalPosition: Vec3Tuple
  planterFloorOffsetY: number
  appliedPlantOffsetM: Vec3Tuple
  totalHeightM: number
  planterHeightM: number
  plantAboveSoilM: number
  rootTuckDepthM: number
  boundsMin: Vec3Tuple
  boundsMax: Vec3Tuple
}

export interface ObjectSceneMetrics {
  triangles: number
  meshes: number
  drawCalls: number
  materials: number
  textures: number
}

const DEFAULT_ATTACHMENT_NODE = 'plant_anchor'

/**
 * Optional per-(plantId__planterId) fine alignment overrides in meters.
 * Keep empty unless visual inspection reveals a specific pair needing adjustment.
 */
export const PAIR_ALIGNMENT_OVERRIDES: Record<string, Vec3Tuple> = {}

export function createArrangementRig(name = 'Arrangement'): ArrangementRig {
  const arrangementGroup = new Group()
  arrangementGroup.name = `ArrangementGroup:${name}`

  const planterGroup = new Group()
  planterGroup.name = 'PlanterGroup'

  const plantMountGroup = new Group()
  plantMountGroup.name = 'PlantMountGroup'

  const plantGroup = new Group()
  plantGroup.name = 'PlantGroup'

  plantMountGroup.add(plantGroup)
  arrangementGroup.add(planterGroup)
  arrangementGroup.add(plantMountGroup)

  return { arrangementGroup, planterGroup, plantMountGroup, plantGroup }
}

/**
 * Resolves the planting anchor inside PlanterGroup space, accurately accounting for
 * any nested translations, rotations, or scales inside the loaded planter hierarchy.
 */
export function resolvePlanterAnchor(
  planterGroup: Object3D,
  planterRoot: Object3D,
  planterMeta: Pick<PlanterAsset, 'anchor'>,
): AnchorResolution {
  const nodeName = planterMeta.anchor.nodeName || DEFAULT_ATTACHMENT_NODE
  planterGroup.updateMatrixWorld(true)

  const anchorNode = planterRoot.getObjectByName(nodeName)
  if (anchorNode) {
    const worldPos = new Vector3()
    const worldQuat = new Quaternion()
    const groupWorldQuat = new Quaternion()

    anchorNode.getWorldPosition(worldPos)
    anchorNode.getWorldQuaternion(worldQuat)
    planterGroup.getWorldQuaternion(groupWorldQuat)

    const localPosition = planterGroup.worldToLocal(worldPos.clone())
    const localQuaternion = groupWorldQuat.clone().invert().multiply(worldQuat)

    return {
      source: 'node',
      nodeName,
      localPosition,
      localQuaternion,
    }
  }

  return {
    source: 'metadata_fallback',
    nodeName,
    localPosition: new Vector3(...planterMeta.anchor.positionM),
    localQuaternion: new Quaternion(),
  }
}

/**
 * Grounds a planter inside its PlanterGroup so its lowest vertex sits strictly at y = 0.
 */
export function groundPlanterObject(planterGroup: Object3D, planterObject: Object3D): number {
  planterObject.position.set(0, 0, 0)
  planterGroup.updateMatrixWorld(true)

  const box = new Box3().setFromObject(planterObject)
  if (box.isEmpty()) return 0

  // Convert lowest world Y back into PlanterGroup space if the rig is transformed
  const minPoint = new Vector3(0, box.min.y, 0)
  const localMin = planterGroup.worldToLocal(minPoint.clone())
  const offsetY = -localMin.y
  planterObject.position.y += offsetY
  planterGroup.updateMatrixWorld(true)
  return offsetY
}

export function clearGroupChildren(group: Group): void {
  while (group.children.length > 0) {
    group.remove(group.children[0])
  }
}

export function getPairAlignmentOffset(
  plantMeta: Pick<PlantAsset, 'id' | 'alignment'>,
  planterMeta: Pick<PlanterAsset, 'id'>,
  pairOverrides: Record<string, Vec3Tuple> = PAIR_ALIGNMENT_OVERRIDES,
): Vec3Tuple {
  const pairKey = `${plantMeta.id}__${planterMeta.id}`
  const pair = pairOverrides[pairKey]
  const base = plantMeta.alignment.offsetM
  return [
    base[0] + (pair?.[0] ?? 0),
    base[1] + (pair?.[1] ?? 0),
    base[2] + (pair?.[2] ?? 0),
  ]
}

/**
 * Applies independent child replacement & accurate anchor alignment on an ArrangementRig.
 * Never merges plant and planter meshes.
 */
export function applyComposition(
  rig: ArrangementRig,
  planterObject: Object3D,
  plantObject: Object3D,
  planterMeta: PlanterAsset,
  plantMeta: PlantAsset,
  pairOverrides: Record<string, Vec3Tuple> = PAIR_ALIGNMENT_OVERRIDES,
): CompositionReport {
  clearGroupChildren(rig.planterGroup)
  clearGroupChildren(rig.plantGroup)

  rig.planterGroup.add(planterObject)
  const floorOffsetY = groundPlanterObject(rig.planterGroup, planterObject)

  const anchor = resolvePlanterAnchor(rig.planterGroup, planterObject, planterMeta)

  rig.plantMountGroup.position.copy(anchor.localPosition)
  rig.plantMountGroup.quaternion.copy(anchor.localQuaternion)
  rig.plantMountGroup.scale.set(1, 1, 1)

  const offset = getPairAlignmentOffset(plantMeta, planterMeta, pairOverrides)
  plantObject.position.set(offset[0], offset[1], offset[2])
  plantObject.scale.setScalar(plantMeta.alignment.defaultScale || 1)
  rig.plantGroup.add(plantObject)

  rig.arrangementGroup.updateMatrixWorld(true)

  const planterBox = new Box3().setFromObject(planterObject)
  const plantBox = new Box3().setFromObject(plantObject)
  const combinedBox = new Box3().union(planterBox).union(plantBox)

  // Compute local height relative to arrangementGroup origin
  const planterHeightM = planterBox.isEmpty() ? 0 : planterBox.max.y - planterBox.min.y
  const anchorWorldY = anchor.localPosition.y + rig.arrangementGroup.position.y
  const plantAboveSoilM = plantBox.isEmpty() ? 0 : Math.max(0, plantBox.max.y - anchorWorldY)
  const rootTuckDepthM = plantBox.isEmpty() ? 0 : Math.max(0, anchorWorldY - plantBox.min.y)
  const totalHeightM = combinedBox.isEmpty() ? 0 : combinedBox.max.y - combinedBox.min.y

  return {
    planterId: planterMeta.id,
    plantId: plantMeta.id,
    anchorSource: anchor.source,
    anchorLocalPosition: [
      +anchor.localPosition.x.toFixed(4),
      +anchor.localPosition.y.toFixed(4),
      +anchor.localPosition.z.toFixed(4),
    ],
    planterFloorOffsetY: +floorOffsetY.toFixed(4),
    appliedPlantOffsetM: offset,
    totalHeightM: +totalHeightM.toFixed(4),
    planterHeightM: +planterHeightM.toFixed(4),
    plantAboveSoilM: +plantAboveSoilM.toFixed(4),
    rootTuckDepthM: +rootTuckDepthM.toFixed(4),
    boundsMin: combinedBox.isEmpty()
      ? [0, 0, 0]
      : [+combinedBox.min.x.toFixed(4), +combinedBox.min.y.toFixed(4), +combinedBox.min.z.toFixed(4)],
    boundsMax: combinedBox.isEmpty()
      ? [0, 0, 0]
      : [+combinedBox.max.x.toFixed(4), +combinedBox.max.y.toFixed(4), +combinedBox.max.z.toFixed(4)],
  }
}

/**
 * Replaces ONLY the planter child on an existing rig, keeping PlantGroup intact and re-aligning
 * PlantMountGroup to the new planter's anchor node.
 */
export function replacePlanterOnRig(
  rig: ArrangementRig,
  newPlanterObject: Object3D,
  planterMeta: PlanterAsset,
  plantMeta: PlantAsset,
  pairOverrides: Record<string, Vec3Tuple> = PAIR_ALIGNMENT_OVERRIDES,
): CompositionReport {
  const currentPlant = rig.plantGroup.children[0]
  if (!currentPlant) {
    throw new Error('Cannot replace planter before a plant is attached to PlantGroup')
  }
  rig.plantGroup.remove(currentPlant)
  return applyComposition(rig, newPlanterObject, currentPlant, planterMeta, plantMeta, pairOverrides)
}

/**
 * Replaces ONLY the plant child on an existing rig, keeping PlanterGroup and parent transform untouched.
 */
export function replacePlantOnRig(
  rig: ArrangementRig,
  newPlantObject: Object3D,
  planterMeta: PlanterAsset,
  plantMeta: PlantAsset,
  pairOverrides: Record<string, Vec3Tuple> = PAIR_ALIGNMENT_OVERRIDES,
): CompositionReport {
  const currentPlanter = rig.planterGroup.children[0]
  if (!currentPlanter) {
    throw new Error('Cannot replace plant before a planter is attached to PlanterGroup')
  }
  rig.planterGroup.remove(currentPlanter)
  return applyComposition(rig, currentPlanter, newPlantObject, planterMeta, plantMeta, pairOverrides)
}

export function measureObjectMetrics(root: Object3D): ObjectSceneMetrics {
  let triangles = 0
  let meshes = 0
  const materials = new Set<unknown>()
  const textures = new Set<unknown>()

  root.traverse((obj) => {
    const mesh = obj as {
      isMesh?: boolean
      geometry?: { index?: { count: number } | null; attributes?: { position?: { count: number } } }
      material?: unknown
    }
    if (!mesh.isMesh) return
    meshes += 1
    if (mesh.geometry) {
      const count = mesh.geometry.index
        ? mesh.geometry.index.count / 3
        : (mesh.geometry.attributes?.position?.count ?? 0) / 3
      triangles += Math.round(count)
    }
    const matList = Array.isArray(mesh.material)
      ? mesh.material
      : mesh.material
        ? [mesh.material]
        : []
    for (const mat of matList) {
      if (!mat || typeof mat !== 'object') continue
      materials.add(mat)
      for (const value of Object.values(mat as Record<string, unknown>)) {
        if (value && typeof value === 'object' && 'isTexture' in value) {
          textures.add(value)
        }
      }
    }
  })

  return {
    triangles,
    meshes,
    drawCalls: meshes,
    materials: materials.size,
    textures: textures.size,
  }
}
