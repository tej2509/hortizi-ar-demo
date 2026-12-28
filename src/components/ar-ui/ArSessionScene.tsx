import { useFrame, useThree } from '@react-three/fiber'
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
import {
  getArStatusLabel,
  type ArSessionEvent,
  type ArSessionState,
  type XrSupportStatus,
} from '../../ar/session'
import { sharedAssetManager, type AssetHandle } from '../../assets/assetManager'
import {
  applyComposition,
  createArrangementRig,
  measureObjectMetrics,
} from '../../scene/composition'
import type { PlantAsset, PlanterAsset } from '../../types/catalog'
import { ArDiagnosticsPanel, type ArRuntimeDiagnostics } from './ArDiagnosticsPanel'

interface ArSessionSceneProps {
  plant: PlantAsset
  planter: PlanterAsset
  support: XrSupportStatus
  sessionState: ArSessionState
  debugEnabled: boolean
  sessionError: { title: string; message: string } | null
  dispatchState: (event: ArSessionEvent, hasPlacedObject: boolean) => void
  onExit: () => void
}

const hitMatrix = new Matrix4()
const viewerWorldPos = new Vector3()
const STALE_HIT_MS = 750

export function ArSessionScene({
  plant,
  planter,
  support,
  sessionState,
  debugEnabled,
  sessionError,
  dispatchState,
  onExit,
}: ArSessionSceneProps) {
  const { camera, gl } = useThree()
  const session = useXR((s) => s.session)
  const visibilityState = useXR((s) => s.visibilityState)
  const requestAnchor = useRequestXRAnchor()

  const reticleRef = useRef<Group>(null)
  const overlayRootRef = useRef<HTMLDivElement>(null)
  const latestValidPosRef = useRef<Vector3 | null>(null)
  const latestValidQuatRef = useRef<Quaternion | null>(null)
  const lastHitTimestampRef = useRef<number | null>(null)
  const smoothedPosRef = useRef<Vector3>(new Vector3())
  const hasValidHitRef = useRef(false)
  const placementGenRef = useRef(0)

  const frameCountRef = useRef(0)
  const lastPerfSampleRef = useRef<number | null>(null)

  const [placedPose, setPlacedPose] = useState<{
    position: Vector3
    quaternion: Quaternion
  } | null>(null)
  const [anchor, setAnchor] = useState<XRAnchor | null>(null)
  const [anchorStatus, setAnchorStatus] = useState<'none' | 'anchored' | 'world_fallback'>('none')
  const [isLoadingAsset, setIsLoadingAsset] = useState(true)
  const [assetError, setAssetError] = useState<string | null>(null)
  const [compositionReady, setCompositionReady] = useState(false)
  const [showDiag, setShowDiag] = useState(debugEnabled)
  const [runtimeDiag, setRuntimeDiag] = useState<ArRuntimeDiagnostics | null>(null)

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

  // Invalidate any pending anchor request and delete existing anchor cleanly
  const clearAnchor = useCallback(() => {
    placementGenRef.current += 1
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

  const clearHitPose = useCallback(() => {
    if (reticleRef.current) reticleRef.current.visible = false
    latestValidPosRef.current = null
    latestValidQuatRef.current = null
    lastHitTimestampRef.current = null
    if (hasValidHitRef.current) {
      hasValidHitRef.current = false
      dispatchState({ type: 'HIT_TEST_LOST' }, false)
    }
  }, [dispatchState])

  // Continuous WebXR viewer hit-test (never fabricates valid floor poses)
  useXRHitTest((results, getWorldMatrix) => {
    const reticle = reticleRef.current
    if (hasPlaced) {
      if (reticle) reticle.visible = false
      return
    }

    if (results.length === 0) {
      clearHitPose()
      return
    }

    const ok = getWorldMatrix(hitMatrix, results[0])
    if (!ok) {
      // Clear stale pose immediately when matrix resolution fails
      clearHitPose()
      return
    }

    camera.getWorldPosition(viewerWorldPos)
    const pose = evaluateHitTestPose(hitMatrix, viewerWorldPos)
    if (!pose || !pose.isHorizontal) {
      clearHitPose()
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
    lastHitTimestampRef.current = performance.now()

    if (reticle) {
      reticle.visible = true
      reticle.position.copy(smoothedPosRef.current)
      reticle.quaternion.copy(pose.quaternion)
    }
  }, 'viewer')

  // Sample runtime diagnostics at ~2 Hz only when the panel is open
  useFrame(() => {
    if (!showDiag) return
    frameCountRef.current += 1
    const now = performance.now()
    if (lastPerfSampleRef.current === null) {
      lastPerfSampleRef.current = now
      return
    }
    const elapsed = now - lastPerfSampleRef.current
    if (elapsed < 500) return

    const fps = Math.round((frameCountRef.current * 1000) / elapsed)
    frameCountRef.current = 0
    lastPerfSampleRef.current = now

    const enabledFeatures = session?.enabledFeatures
    const hitAge =
      lastHitTimestampRef.current === null ? null : Math.round(now - lastHitTimestampRef.current)
    const placementStatus: ArRuntimeDiagnostics['placementStatus'] =
      hitAge === null ? 'none' : hitAge > STALE_HIT_MS ? 'stale' : 'valid'
    const metrics = compositionReady
      ? measureObjectMetrics(rig.arrangementGroup)
      : { triangles: 0, meshes: 0, drawCalls: 0, materials: 0, textures: 0 }

    const domOverlayState = (session as (XRSession & { domOverlayState?: { type?: string } }) | undefined)
      ?.domOverlayState

    setRuntimeDiag({
      hitTestEnabled: enabledFeatures ? enabledFeatures.includes('hit-test') : null,
      domOverlayType: domOverlayState?.type ?? null,
      anchorsEnabled: enabledFeatures ? enabledFeatures.includes('anchors') : null,
      anchorStatus,
      placementStatus,
      lastHitAgeMs: hitAge,
      fps,
      sceneTriangles: metrics.triangles,
      passTriangles: gl.info.render.triangles,
      drawCalls: gl.info.render.calls,
      referenceSurfaceNote: 'Horizontal plane',
    })
  })

  const handlePlace = useCallback(async () => {
    if (!compositionReady) return
    const pos = latestValidPosRef.current
    const quat = latestValidQuatRef.current
    const ts = lastHitTimestampRef.current
    if (!pos || !quat || ts === null) return
    // Guard against placing using a stale hit-test result
    if (performance.now() - ts > STALE_HIT_MS) {
      clearHitPose()
      return
    }

    clearAnchor()
    const myGen = placementGenRef.current
    setPlacedPose({ position: pos.clone(), quaternion: quat.clone() })
    dispatchState({ type: 'OBJECT_PLACED' }, true)

    // Optional in-session spatial anchor (never blocks placement if unsupported)
    try {
      const enabledFeatures = session?.enabledFeatures
      const supportsAnchors = enabledFeatures ? enabledFeatures.includes('anchors') : true
      if (supportsAnchors) {
        const created = await requestAnchor({
          relativeTo: 'world',
          worldPosition: pos.clone(),
          worldQuaternion: quat.clone(),
        })
        if (created) {
          // Avoid leaking anchor if user removed/repositioned/exited while awaiting
          if (placementGenRef.current !== myGen) {
            try {
              created.delete()
            } catch {
              // Ignore if session already closed
            }
            return
          }
          setAnchor(created)
          setAnchorStatus('anchored')
          return
        }
      }
    } catch {
      // Fall back cleanly to world pose
    }
    if (placementGenRef.current === myGen) {
      setAnchorStatus('world_fallback')
    }
  }, [compositionReady, clearAnchor, clearHitPose, dispatchState, session, requestAnchor])

  const handleReposition = useCallback(() => {
    clearAnchor()
    setPlacedPose(null)
    dispatchState({ type: 'OBJECT_REPOSITION' }, false)
  }, [clearAnchor, dispatchState])

  const handleReset = useCallback(() => {
    clearAnchor()
    setPlacedPose(null)
    dispatchState({ type: 'OBJECT_REMOVED', hasValidHit: hasValidHitRef.current }, false)
  }, [clearAnchor, dispatchState])

  // Prevent taps on ANY interactive DOM overlay control (top OR bottom bar) from firing WebXR select
  useEffect(() => {
    const root = overlayRootRef.current
    if (!root) return
    const handleBeforeSelect = (event: Event) => {
      const target = event.target as HTMLElement | null
      if (target?.closest('[data-ar-ui]')) {
        event.stopPropagation()
      }
    }
    root.addEventListener('beforexrselect', handleBeforeSelect)
    return () => {
      root.removeEventListener('beforexrselect', handleBeforeSelect)
    }
  }, [])

  // Support tapping open camera space to place when valid non-stale hit exists
  // (also serves as fallback placement path when DOM overlay is unavailable)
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

      {placedPose && compositionReady &&
        (anchor ? (
          <XRSpace space={anchor.anchorSpace}>
            <primitive object={rig.arrangementGroup} />
            <ArContactShadowDisc radiusM={shadowRadius} />
          </XRSpace>
        ) : (
          <group position={placedPose.position} quaternion={placedPose.quaternion}>
            <primitive object={rig.arrangementGroup} />
            <ArContactShadowDisc radiusM={shadowRadius} />
          </group>
        ))}

      <XRDomOverlay className="pointer-events-none fixed inset-0 z-50 flex flex-col justify-between p-4">
        <div ref={overlayRootRef} className="flex h-full flex-col justify-between">
          {/* Top bar */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-2">
              <div
                data-ar-ui="true"
                className="pointer-events-auto max-w-[78vw] rounded-2xl border border-white/25 bg-[#17241c]/82 px-3.5 py-2 text-white shadow-lg backdrop-blur-md"
              >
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

              {showDiag && (
                <div className="pointer-events-auto">
                  <ArDiagnosticsPanel
                    support={support}
                    sessionState={sessionState}
                    runtime={runtimeDiag}
                    sessionError={sessionError}
                    compact
                  />
                </div>
              )}
            </div>

            <div data-ar-ui="true" className="pointer-events-auto flex flex-col items-end gap-1.5">
              <button
                type="button"
                onClick={onExit}
                className="min-h-[44px] rounded-full border border-white/30 bg-[#17241c]/85 px-4 text-xs font-bold text-white shadow-lg backdrop-blur-md active:scale-95"
              >
                Exit AR
              </button>
              <button
                type="button"
                onClick={() => setShowDiag((v) => !v)}
                className="min-h-[32px] rounded-full border border-white/25 bg-[#17241c]/75 px-3 text-[10px] font-semibold text-white/90 backdrop-blur-md"
              >
                {showDiag ? 'Hide Diag' : 'Diag'}
              </button>
            </div>
          </div>

          {/* Bottom controls */}
          <div
            data-ar-ui="true"
            className="pointer-events-auto mx-auto flex w-full max-w-md flex-wrap items-center justify-center gap-2 pb-[env(safe-area-inset-bottom,0px)]"
          >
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
        </div>
      </XRDomOverlay>
    </>
  )
}
