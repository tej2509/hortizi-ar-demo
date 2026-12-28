import { useThree } from '@react-three/fiber'
import {
  useRequestXRAnchor,
  useXR,
  useXRHitTest,
  XRDomOverlay,
  XRSpace,
} from '@react-three/xr'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Matrix4, Quaternion, Vector3, type Group } from 'three'
import { evaluateHitTestPose, smoothReticlePose } from '../../ar/placement'
import { ArContactShadowDisc, ArLighting, PlacementReticle } from '../../ar/rendering'
import { getArStatusLabel, type ArSessionEvent, type ArSessionState } from '../../ar/session'
import { sharedAssetManager, type AssetHandle } from '../../assets/assetManager'
import { applyComposition, createArrangementRig } from '../../scene/composition'
import type { PlantAsset, PlanterAsset } from '../../types/catalog'

interface ArSessionSceneProps {
  plant: PlantAsset
  planter: PlanterAsset
  sessionState: ArSessionState
  dispatchState: (event: ArSessionEvent, hasPlacedObject: boolean) => void
  onExit: () => void
}

const hitMatrix = new Matrix4()
const viewerWorldPos = new Vector3()

export function ArSessionScene({
  plant,
  planter,
  sessionState,
  dispatchState,
  onExit,
}: ArSessionSceneProps) {
  const { camera } = useThree()
  const session = useXR((s) => s.session)
  const visibilityState = useXR((s) => s.visibilityState)
  const requestAnchor = useRequestXRAnchor()

  const reticleRef = useRef<Group>(null)
  const latestValidPosRef = useRef<Vector3 | null>(null)
  const latestValidQuatRef = useRef<Quaternion | null>(null)
  const smoothedPosRef = useRef<Vector3>(new Vector3())
  const hasValidHitRef = useRef(false)

  const [placedPose, setPlacedPose] = useState<{
    position: Vector3
    quaternion: Quaternion
  } | null>(null)
  const [anchor, setAnchor] = useState<XRAnchor | null>(null)
  const [anchorStatus, setAnchorStatus] = useState<'none' | 'anchored' | 'world_fallback'>('none')
  const [isLoadingAsset, setIsLoadingAsset] = useState(true)
  const [assetError, setAssetError] = useState<string | null>(null)
  const [compositionReady, setCompositionReady] = useState(false)

  const hasPlaced = placedPose !== null
  const rig = useMemo(() => createArrangementRig('ar_single'), [])

  // Preload & compose selected plant + planter using Phase 2 AssetManager & composition engine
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
        setCompositionReady(true)
        setAssetError(null)
        setIsLoadingAsset(false)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setAssetError(err instanceof Error ? err.message : 'Unable to load 3D model for AR.')
        setIsLoadingAsset(false)
      })

    return () => {
      cancelled = true
      plantHandle?.release()
      planterHandle?.release()
      setCompositionReady(false)
    }
  }, [plant, planter, rig])

  // Report real WebXR visibility pauses honestly (e.g. OS overlay / tracking interruption)
  useEffect(() => {
    if (!session) return
    if (visibilityState === 'visible-blurred' || visibilityState === 'hidden') {
      dispatchState({ type: 'TRACKING_PAUSED' }, hasPlaced)
    } else if (visibilityState === 'visible') {
      dispatchState({ type: 'TRACKING_RESUMED', hasValidHit: hasValidHitRef.current }, hasPlaced)
    }
  }, [session, visibilityState, hasPlaced, dispatchState])

  // Release any active anchor when clearing or unmounting
  const clearAnchor = useCallback(() => {
    setAnchor((prev) => {
      try {
        prev?.delete()
      } catch {
        // Anchor may already be invalidated by session end
      }
      return null
    })
    setAnchorStatus('none')
  }, [])

  useEffect(() => {
    return () => {
      clearAnchor()
    }
  }, [clearAnchor])

  // Continuous WebXR viewer hit-test (never fabricates valid floor poses)
  useXRHitTest((results, getWorldMatrix) => {
    const reticle = reticleRef.current
    // Hide reticle once an arrangement is placed (user can tap Reposition to scan again)
    if (hasPlaced) {
      if (reticle) reticle.visible = false
      return
    }

    if (results.length === 0) {
      if (reticle) reticle.visible = false
      latestValidPosRef.current = null
      latestValidQuatRef.current = null
      if (hasValidHitRef.current) {
        hasValidHitRef.current = false
        dispatchState({ type: 'HIT_TEST_LOST' }, false)
      }
      return
    }

    const ok = getWorldMatrix(hitMatrix, results[0])
    if (!ok) {
      if (reticle) reticle.visible = false
      return
    }

    camera.getWorldPosition(viewerWorldPos)
    const pose = evaluateHitTestPose(hitMatrix, viewerWorldPos)
    if (!pose || !pose.isHorizontal) {
      if (reticle) reticle.visible = false
      latestValidPosRef.current = null
      latestValidQuatRef.current = null
      if (hasValidHitRef.current) {
        hasValidHitRef.current = false
        dispatchState({ type: 'HIT_TEST_LOST' }, false)
      }
      return
    }

    if (!hasValidHitRef.current) {
      smoothedPosRef.current.copy(pose.position)
      hasValidHitRef.current = true
      dispatchState({ type: 'HIT_TEST_VALID' }, false)
    } else {
      smoothReticlePose(smoothedPosRef.current, pose.position, 0.35)
    }

    latestValidPosRef.current = smoothedPosRef.current.clone()
    latestValidQuatRef.current = pose.quaternion.clone()

    if (reticle) {
      reticle.visible = true
      reticle.position.copy(smoothedPosRef.current)
      reticle.quaternion.copy(pose.quaternion)
    }
  }, 'viewer')

  const handlePlace = useCallback(async () => {
    if (!compositionReady) return
    const pos = latestValidPosRef.current
    const quat = latestValidQuatRef.current
    if (!pos || !quat) return

    clearAnchor()
    setPlacedPose({ position: pos.clone(), quaternion: quat.clone() })
    dispatchState({ type: 'OBJECT_PLACED' }, true)

    // Optional in-session spatial anchor (never blocks placement if unsupported)
    try {
      const enabledFeatures = session?.enabledFeatures
      const supportsAnchors = enabledFeatures
        ? enabledFeatures.includes('anchors')
        : true
      if (supportsAnchors) {
        const created = await requestAnchor({
          relativeTo: 'world',
          worldPosition: pos.clone(),
          worldQuaternion: quat.clone(),
        })
        if (created) {
          setAnchor(created)
          setAnchorStatus('anchored')
          return
        }
      }
    } catch {
      // Fall back cleanly to world pose
    }
    setAnchorStatus('world_fallback')
  }, [compositionReady, clearAnchor, dispatchState, session, requestAnchor])

  const handleReposition = useCallback(() => {
    clearAnchor()
    setPlacedPose(null)
    dispatchState({ type: 'OBJECT_REPOSITION' }, false)
  }, [clearAnchor, dispatchState])

  const handleReset = useCallback(() => {
    clearAnchor()
    setPlacedPose(null)
    dispatchState({
      type: 'OBJECT_REMOVED',
      hasValidHit: hasValidHitRef.current,
    }, false)
  }, [clearAnchor, dispatchState])

  // Prevent taps on DOM overlay controls from firing WebXR select
  const stopXrSelect = (event: Event) => {
    event.stopPropagation()
  }
  const overlayRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = overlayRef.current
    if (!el) return
    el.addEventListener('beforexrselect', stopXrSelect)
    return () => {
      el.removeEventListener('beforexrselect', stopXrSelect)
    }
  }, [])

  // Support tapping open camera space to place when valid hit exists
  useEffect(() => {
    if (!session) return
    const onSelect = () => {
      if (!hasPlaced && latestValidPosRef.current && compositionReady) {
        void handlePlace()
      }
    }
    session.addEventListener('select', onSelect)
    return () => {
      session.removeEventListener('select', onSelect)
    }
  }, [session, hasPlaced, compositionReady, handlePlace])

  const shadowRadius = Math.max(planter.dimensionsM.width, planter.dimensionsM.depth) * 0.55
  const canPlace = !hasPlaced && sessionState === 'placement_available' && compositionReady

  return (
    <>
      <ArLighting />

      <PlacementReticle ref={reticleRef} />

      {placedPose && compositionReady && (
        anchor ? (
          <XRSpace space={anchor.anchorSpace}>
            <primitive object={rig.arrangementGroup} />
            <ArContactShadowDisc radiusM={shadowRadius} />
          </XRSpace>
        ) : (
          <group position={placedPose.position} quaternion={placedPose.quaternion}>
            <primitive object={rig.arrangementGroup} />
            <ArContactShadowDisc radiusM={shadowRadius} />
          </group>
        )
      )}

      <XRDomOverlay className="pointer-events-none fixed inset-0 z-50 flex flex-col justify-between p-4">
        {/* Top bar */}
        <div
          ref={overlayRef}
          className="pointer-events-auto flex items-start justify-between gap-2"
        >
          <div className="max-w-[75%] rounded-2xl border border-white/25 bg-[#17241c]/80 px-3.5 py-2 text-white shadow-lg backdrop-blur-md">
            <p className="text-xs font-bold leading-snug">
              {plant.name} · {planter.shortName}
            </p>
            <p className="mt-0.5 text-[11px] text-white/85">
              {isLoadingAsset
                ? 'Loading 3D model…'
                : assetError
                  ? `Model error: ${assetError}`
                  : getArStatusLabel(sessionState)}
            </p>
            {hasPlaced && anchorStatus !== 'none' && (
              <p className="mt-0.5 text-[10px] text-[#9de0bd]">
                {anchorStatus === 'anchored'
                  ? 'Spatial anchor active (in-session)'
                  : 'World-space pose (anchor unavailable)'}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onExit}
            className="min-h-[44px] rounded-full border border-white/30 bg-[#17241c]/85 px-4 text-xs font-bold text-white shadow-lg backdrop-blur-md active:scale-95"
          >
            Exit AR
          </button>
        </div>

        {/* Bottom controls */}
        <div className="pointer-events-auto mx-auto flex w-full max-w-md flex-wrap items-center justify-center gap-2 pb-[env(safe-area-inset-bottom,0px)]">
          {!hasPlaced ? (
            <button
              type="button"
              disabled={!canPlace}
              onClick={() => void handlePlace()}
              className="min-h-[48px] flex-1 rounded-full bg-[#1f4b38] px-6 text-sm font-bold text-white shadow-lg transition disabled:bg-[#17241c]/55 disabled:text-white/60"
            >
              {isLoadingAsset
                ? 'Preparing model…'
                : canPlace
                  ? 'Place here'
                  : 'Scan floor to place'}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleReposition}
                className="min-h-[46px] flex-1 rounded-full bg-[#1f4b38] px-4 text-xs font-bold text-white shadow-lg"
              >
                Reposition
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[46px] rounded-full border border-white/35 bg-[#17241c]/85 px-4 text-xs font-bold text-white shadow-lg backdrop-blur-md"
              >
                Remove
              </button>
            </>
          )}
        </div>
      </XRDomOverlay>
    </>
  )
}
