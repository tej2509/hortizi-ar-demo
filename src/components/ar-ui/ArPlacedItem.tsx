import { useRequestXRAnchor, useXR, XRSpace } from '@react-three/xr'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Quaternion, Vector3 } from 'three'
import { ArContactShadowDisc } from '../../ar/rendering'
import { sharedAssetManager, type AssetHandle } from '../../assets/assetManager'
import {
  applyComposition,
  createArrangementRig,
  measureObjectMetrics,
} from '../../scene/composition'
import type { ArAnchorStatus, PlacedArrangement } from '../../store/useArSceneStore'
import type { PlantAsset, PlanterAsset } from '../../types/catalog'

interface ArPlacedItemProps {
  item: PlacedArrangement
  plant: PlantAsset
  planter: PlanterAsset
  isSelected: boolean
  onSelect: (id: string) => void
  onAnchorStatus: (id: string, status: ArAnchorStatus) => void
  onMetrics: (id: string, triangles: number) => void
}

/**
 * Renders one independent placed plant+planter combination inside the active AR session.
 * - Acquires & releases its own AssetHandle pair (geometries/textures stay shared via AssetManager).
 * - Preserves exact metric 1:1 scale (no arbitrary pinch-to-resize in standard AR mode).
 * - Attaches an optional in-session XRAnchor with safe cleanup & async race protection.
 */
export function ArPlacedItem({
  item,
  plant,
  planter,
  isSelected,
  onSelect,
  onAnchorStatus,
  onMetrics,
}: ArPlacedItemProps) {
  const session = useXR((s) => s.session)
  const requestAnchor = useRequestXRAnchor()
  const rig = useMemo(() => createArrangementRig(item.id), [item.id])

  const [isReady, setIsReady] = useState(false)
  const [anchor, setAnchor] = useState<XRAnchor | null>(null)
  const anchorAttemptedRef = useRef(false)
  const anchorRef = useRef<XRAnchor | null>(null)

  const positionVec = useMemo(
    () => new Vector3(item.position[0], item.position[1], item.position[2]),
    [item.position],
  )
  const quaternionObj = useMemo(
    () =>
      new Quaternion(
        item.quaternion[0],
        item.quaternion[1],
        item.quaternion[2],
        item.quaternion[3],
      ),
    [item.quaternion],
  )

  // Load and compose plant + planter into this item's independent ArrangementRig
  useEffect(() => {
    let cancelled = false
    let plantHandle: AssetHandle | null = null
    let planterHandle: AssetHandle | null = null

    Promise.all([
      sharedAssetManager.acquire(plant.modelUrl),
      sharedAssetManager.acquire(planter.modelUrl),
    ])
      .then(([pH, plH]) => {
        if (cancelled) {
          pH.release()
          plH.release()
          return
        }
        plantHandle = pH
        planterHandle = plH
        applyComposition(rig, plH.scene, pH.scene, planter, plant)
        const metrics = measureObjectMetrics(rig.arrangementGroup)
        onMetrics(item.id, metrics.triangles)
        setIsReady(true)
      })
      .catch(() => {
        if (!cancelled) {
          setIsReady(false)
        }
      })

    return () => {
      cancelled = true
      plantHandle?.release()
      planterHandle?.release()
      onMetrics(item.id, 0)
      setIsReady(false)
    }
  }, [item.id, plant, planter, rig, onMetrics])

  // Request one optional in-session XRAnchor per placed arrangement (non-blocking)
  useEffect(() => {
    if (anchorAttemptedRef.current || !session) return
    anchorAttemptedRef.current = true
    let cancelled = false

    const enabledFeatures = session.enabledFeatures
    const supportsAnchors = enabledFeatures ? enabledFeatures.includes('anchors') : true
    if (!supportsAnchors) {
      onAnchorStatus(item.id, 'world_fallback')
      return
    }

    requestAnchor({
      relativeTo: 'world',
      worldPosition: positionVec.clone(),
      worldQuaternion: quaternionObj.clone(),
    })
      .then((created) => {
        if (!created) {
          if (!cancelled) onAnchorStatus(item.id, 'world_fallback')
          return
        }
        if (cancelled) {
          try {
            created.delete()
          } catch {
            // Session already ended
          }
          return
        }
        anchorRef.current = created
        setAnchor(created)
        onAnchorStatus(item.id, 'anchored')
      })
      .catch(() => {
        if (!cancelled) onAnchorStatus(item.id, 'world_fallback')
      })

    return () => {
      cancelled = true
      try {
        anchorRef.current?.delete()
      } catch {
        // Anchor may already be invalidated
      }
      anchorRef.current = null
    }
  }, [item.id, session, requestAnchor, positionVec, quaternionObj, onAnchorStatus])

  if (!isReady) return null

  const shadowRadius = Math.max(planter.dimensionsM.width, planter.dimensionsM.depth) * 0.55
  const ringInner = Math.max(shadowRadius * 1.15, 0.18)
  const ringOuter = ringInner + 0.032

  const content = (
    <group
      onClick={(e) => {
        e.stopPropagation()
        onSelect(item.id)
      }}
    >
      <primitive object={rig.arrangementGroup} />
      <ArContactShadowDisc radiusM={shadowRadius} />

      {/* Clear selection highlight ring beneath selected arrangement */}
      {isSelected && (
        <group name="SelectionHighlightRing">
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
            <ringGeometry args={[ringInner, ringOuter, 48]} />
            <meshBasicMaterial color="#2f7d57" transparent opacity={0.95} depthWrite={false} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.007, 0]}>
            <ringGeometry args={[ringOuter, ringOuter + 0.012, 48]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.92} depthWrite={false} />
          </mesh>
        </group>
      )}
    </group>
  )

  if (anchor) {
    return <XRSpace space={anchor.anchorSpace}>{content}</XRSpace>
  }

  return (
    <group position={positionVec} quaternion={quaternionObj}>
      {content}
    </group>
  )
}
