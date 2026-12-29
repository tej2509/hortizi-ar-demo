import { useRequestXRAnchor, useXR, XRSpace } from '@react-three/xr'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Euler, Quaternion, Vector3 } from 'three'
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
  isRepositioning: boolean
  canSelect: boolean
  onSelect: (id: string) => void
  onAnchorStatus: (id: string, status: ArAnchorStatus) => void
  onMetrics: (id: string, triangles: number) => void
}

/**
 * Renders one independent placed plant+planter combination inside the active AR session.
 * - Fixed real-world metric scale (1:1).
 * - World-up Y rotation applied cleanly around the rig root (preserves plant_anchor alignment).
 * - Anchor refreshes cleanly whenever `item.poseVersion` changes (after confirmed reposition)
 *   with async generation guards so stale anchors are immediately deleted and never leak.
 */
export function ArPlacedItem({
  item,
  plant,
  planter,
  isSelected,
  isRepositioning,
  canSelect,
  onSelect,
  onAnchorStatus,
  onMetrics,
}: ArPlacedItemProps) {
  const session = useXR((s) => s.session)
  const requestAnchor = useRequestXRAnchor()
  const rig = useMemo(() => createArrangementRig(item.id), [item.id])

  const [isReady, setIsReady] = useState(false)
  const [anchor, setAnchor] = useState<XRAnchor | null>(null)
  const anchorRef = useRef<XRAnchor | null>(null)
  const anchorGenRef = useRef(0)

  const positionVec = useMemo(
    () => new Vector3(item.position[0], item.position[1], item.position[2]),
    [item.position],
  )
  const identityQuat = useMemo(() => new Quaternion(), [])
  const yawEuler = useMemo(() => new Euler(0, item.yawRad, 0), [item.yawRad])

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
        if (!cancelled) setIsReady(false)
      })

    return () => {
      cancelled = true
      plantHandle?.release()
      planterHandle?.release()
      onMetrics(item.id, 0)
      setIsReady(false)
    }
  }, [item.id, plant, planter, rig, onMetrics])

  // Create or replace the optional in-session XRAnchor whenever poseVersion changes
  useEffect(() => {
    if (!session) return
    const myGen = ++anchorGenRef.current
    let cancelled = false

    // Delete any obsolete anchor before creating a replacement
    const prevAnchor = anchorRef.current
    anchorRef.current = null
    if (prevAnchor) {
      try {
        prevAnchor.delete()
      } catch {
        // Already invalidated by session
      }
    }

    const enabledFeatures = session.enabledFeatures
    const supportsAnchors = enabledFeatures ? enabledFeatures.includes('anchors') : true
    if (!supportsAnchors) {
      queueMicrotask(() => {
        if (!cancelled && anchorGenRef.current === myGen) {
          setAnchor(null)
          onAnchorStatus(item.id, 'world_fallback')
        }
      })
      return () => {
        cancelled = true
      }
    }

    requestAnchor({
      relativeTo: 'world',
      worldPosition: positionVec.clone(),
      worldQuaternion: identityQuat.clone(),
    })
      .then((created) => {
        if (!created) {
          if (!cancelled && anchorGenRef.current === myGen) {
            setAnchor(null)
            onAnchorStatus(item.id, 'world_fallback')
          }
          return
        }
        // Discard stale anchor if item was repositioned or removed while awaiting
        if (cancelled || anchorGenRef.current !== myGen) {
          try {
            created.delete()
          } catch {
            // Session ended
          }
          return
        }
        anchorRef.current = created
        setAnchor(created)
        onAnchorStatus(item.id, 'anchored')
      })
      .catch(() => {
        if (!cancelled && anchorGenRef.current === myGen) {
          setAnchor(null)
          onAnchorStatus(item.id, 'world_fallback')
        }
      })

    return () => {
      cancelled = true
      anchorGenRef.current += 1
      const current = anchorRef.current
      anchorRef.current = null
      if (current) {
        try {
          current.delete()
        } catch {
          // Anchor may already be invalidated
        }
      }
    }
  }, [item.id, item.poseVersion, session, requestAnchor, positionVec, identityQuat, onAnchorStatus])

  if (!isReady) return null

  const shadowRadius = Math.max(planter.dimensionsM.width, planter.dimensionsM.depth) * 0.55
  const ringInner = Math.max(shadowRadius * 1.15, 0.18)
  const ringOuter = ringInner + 0.032

  const content = (
    <group
      rotation={yawEuler}
      onClick={(e) => {
        if (!canSelect) return
        e.stopPropagation()
        onSelect(item.id)
      }}
    >
      <primitive object={rig.arrangementGroup} />
      <ArContactShadowDisc radiusM={shadowRadius} />

      {/* Selection / reposition indicator ring beneath the object */}
      {isSelected && (
        <group name="SelectionHighlightRing">
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
            <ringGeometry args={[ringInner, ringOuter, 48]} />
            <meshBasicMaterial
              color={isRepositioning ? '#d98a1c' : item.locked ? '#a6967a' : '#3d6b35'}
              transparent
              opacity={0.95}
              depthWrite={false}
            />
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

  return <group position={positionVec}>{content}</group>
}
