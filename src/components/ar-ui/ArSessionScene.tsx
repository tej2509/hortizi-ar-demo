import { useFrame, useThree } from '@react-three/fiber'
import { useXR, useXRHitTest, XRDomOverlay } from '@react-three/xr'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Euler, Matrix4, Vector3, type Group } from 'three'
import {
  DEFAULT_STALE_HIT_MS,
  evaluateHitTestPose,
  smoothReticlePose,
} from '../../ar/placement'
import { ArLighting, PlacementReticle } from '../../ar/rendering'
import {
  type ArSessionEvent,
  type ArSessionState,
  type XrSupportStatus,
} from '../../ar/session'
import {
  useArSceneStore,
  yawRadToDeg,
  type ArAnchorStatus,
} from '../../store/useArSceneStore'
import type { PreparedArrangement } from '../../store/usePreparedStore'
import type { AssetCatalog } from '../../types/catalog'
import { ArDiagnosticsPanel, type ArRuntimeDiagnostics } from './ArDiagnosticsPanel'
import { ArPlacedItem } from './ArPlacedItem'

interface ArSessionSceneProps {
  catalog: AssetCatalog
  preparedSnapshot: PreparedArrangement[]
  support: XrSupportStatus
  sessionState: ArSessionState
  debugEnabled: boolean
  sessionError: { title: string; message: string } | null
  dispatchState: (event: ArSessionEvent, hasPlacedObject: boolean) => void
  onExit: () => void
}

const hitMatrix = new Matrix4()
const viewerWorldPos = new Vector3()
const eulerHelper = new Euler()

export function ArSessionScene({
  catalog,
  preparedSnapshot,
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

  const snapshot = useArSceneStore((s) => s.preparedSnapshot)
  const activePreparedId = useArSceneStore((s) => s.activePreparedId)
  const items = useArSceneStore((s) => s.items)
  const selectedId = useArSceneStore((s) => s.selectedId)
  const interactionMode = useArSceneStore((s) => s.interactionMode)

  const initSession = useArSceneStore((s) => s.initSession)
  const selectPrepared = useArSceneStore((s) => s.selectPrepared)
  const setHitAvailability = useArSceneStore((s) => s.setHitAvailability)
  const authorizeAndPlace = useArSceneStore((s) => s.authorizeAndPlace)
  const selectPlaced = useArSceneStore((s) => s.selectPlaced)
  const startReposition = useArSceneStore((s) => s.startReposition)
  const confirmReposition = useArSceneStore((s) => s.confirmReposition)
  const cancelReposition = useArSceneStore((s) => s.cancelReposition)
  const rotateObjectByDeg = useArSceneStore((s) => s.rotateObjectByDeg)
  const setObjectRotationDeg = useArSceneStore((s) => s.setObjectRotationDeg)
  const resetObjectRotation = useArSceneStore((s) => s.resetObjectRotation)
  const setAnchorStatus = useArSceneStore((s) => s.setAnchorStatus)
  const removeArrangement = useArSceneStore((s) => s.removeArrangement)
  const clearSession = useArSceneStore((s) => s.clearSession)

  const [showDiag, setShowDiag] = useState(debugEnabled)
  const [confirmExit, setConfirmExit] = useState(false)
  const [hasValidHit, setHasValidHit] = useState(false)
  const [runtimeDiag, setRuntimeDiag] = useState<ArRuntimeDiagnostics | null>(null)

  const reticleRef = useRef<Group>(null)
  const overlayRootRef = useRef<HTMLDivElement>(null)
  const latestValidPosRef = useRef<Vector3 | null>(null)
  const latestValidYawRef = useRef<number>(0)
  const lastHitTimestampRef = useRef<number | null>(null)
  const smoothedPosRef = useRef<Vector3>(new Vector3())
  const hasValidHitRef = useRef(false)
  const metricsByIdRef = useRef<Map<string, number>>(new Map())

  const frameCountRef = useRef(0)
  const lastPerfSampleRef = useRef<number | null>(null)

  // Initialize transient AR session store from the immutable pre-AR snapshot
  useEffect(() => {
    const metricsMap = metricsByIdRef.current
    initSession(preparedSnapshot)
    return () => {
      metricsMap.clear()
      clearSession()
    }
  }, [preparedSnapshot, initSession, clearSession])

  // Report real WebXR visibility pauses honestly
  useEffect(() => {
    if (!session) return
    if (visibilityState === 'visible-blurred' || visibilityState === 'hidden') {
      dispatchState({ type: 'TRACKING_PAUSED' }, items.length > 0)
    } else if (visibilityState === 'visible') {
      dispatchState({ type: 'TRACKING_RESUMED', hasValidHit: hasValidHitRef.current }, items.length > 0)
    }
  }, [session, visibilityState, items.length, dispatchState])

  // Suppress WebXR `select` events on ALL DOM overlay controls (capture phase + preventDefault per spec!)
  // NOTE: Global `session.addEventListener('select', ...)` placement has been intentionally REMOVED.
  // Placement and repositioning ONLY happen via explicit dedicated confirmation buttons.
  useEffect(() => {
    const root = overlayRootRef.current
    if (!root) return
    const handleBeforeSelect = (event: Event) => {
      const target = event.target as HTMLElement | null
      if (target?.closest('[data-ar-ui]')) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    root.addEventListener('beforexrselect', handleBeforeSelect, { capture: true })
    return () => {
      root.removeEventListener('beforexrselect', handleBeforeSelect, { capture: true })
    }
  }, [])

  const clearHitPose = useCallback(() => {
    if (reticleRef.current) reticleRef.current.visible = false
    latestValidPosRef.current = null
    lastHitTimestampRef.current = null
    if (hasValidHitRef.current) {
      hasValidHitRef.current = false
      setHasValidHit(false)
      setHitAvailability(false)
      dispatchState({ type: 'HIT_TEST_LOST' }, items.length > 0)
    }
  }, [setHitAvailability, dispatchState, items.length])

  const shouldShowReticle =
    interactionMode === 'SCANNING' ||
    interactionMode === 'PLACE_READY' ||
    interactionMode === 'REPOSITIONING'

  // Continuous WebXR viewer hit-test with range & horizontal filtering (never fabricates hits)
  useXRHitTest((results, getWorldMatrix) => {
    const reticle = reticleRef.current
    if (!shouldShowReticle) {
      if (reticle) reticle.visible = false
      return
    }

    if (results.length === 0) {
      clearHitPose()
      return
    }

    const ok = getWorldMatrix(hitMatrix, results[0])
    if (!ok) {
      clearHitPose()
      return
    }

    camera.getWorldPosition(viewerWorldPos)
    const pose = evaluateHitTestPose(hitMatrix, viewerWorldPos)
    if (!pose || !pose.isHorizontal) {
      clearHitPose()
      return
    }

    eulerHelper.setFromQuaternion(pose.quaternion, 'YXZ')
    latestValidYawRef.current = eulerHelper.y

    if (!hasValidHitRef.current) {
      smoothedPosRef.current.copy(pose.position)
      hasValidHitRef.current = true
      setHasValidHit(true)
      setHitAvailability(true)
      dispatchState({ type: 'HIT_TEST_VALID' }, items.length > 0)
    } else {
      smoothReticlePose(smoothedPosRef.current, pose.position, 0.3)
    }

    latestValidPosRef.current = smoothedPosRef.current.clone()
    lastHitTimestampRef.current = performance.now()

    if (reticle) {
      reticle.visible = true
      reticle.position.copy(smoothedPosRef.current)
      reticle.quaternion.copy(pose.quaternion)
    }
  }, 'viewer')

  const handleMetrics = useCallback((id: string, triangles: number) => {
    if (triangles === 0) metricsByIdRef.current.delete(id)
    else metricsByIdRef.current.set(id, triangles)
  }, [])

  const handleAnchorStatus = useCallback(
    (id: string, status: ArAnchorStatus) => {
      setAnchorStatus(id, status)
    },
    [setAnchorStatus],
  )

  // ONLY explicit Place button invokes placement authorization
  const handleExplicitPlace = () => {
    const pos = latestValidPosRef.current
    if (!pos) return
    const placed = authorizeAndPlace({
      position: [pos.x, pos.y, pos.z],
      yawRad: latestValidYawRef.current,
      hitTimestampMs: lastHitTimestampRef.current,
      nowMs: performance.now(),
      maxAgeMs: DEFAULT_STALE_HIT_MS,
    })
    if (placed) {
      dispatchState({ type: 'OBJECT_PLACED' }, true)
    }
  }

  // ONLY explicit Confirm Position button commits relocation
  const handleConfirmReposition = () => {
    if (!selectedId) return
    const pos = latestValidPosRef.current
    if (!pos) return
    confirmReposition({
      id: selectedId,
      position: [pos.x, pos.y, pos.z],
      hitTimestampMs: lastHitTimestampRef.current,
      nowMs: performance.now(),
      maxAgeMs: DEFAULT_STALE_HIT_MS,
    })
  }

  const handleExitAttempt = () => {
    if (items.length > 0 && !confirmExit) {
      setConfirmExit(true)
      return
    }
    onExit()
  }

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

    let totalTris = 0
    for (const tris of metricsByIdRef.current.values()) totalTris += tris

    const enabledFeatures = session?.enabledFeatures
    const hitAge =
      lastHitTimestampRef.current === null ? null : Math.round(now - lastHitTimestampRef.current)
    const placementStatus: ArRuntimeDiagnostics['placementStatus'] =
      hitAge === null ? 'none' : hitAge > DEFAULT_STALE_HIT_MS ? 'stale' : 'valid'

    const anchoredCount = items.filter((i) => i.anchorStatus === 'anchored').length
    const domOverlayState = (session as (XRSession & { domOverlayState?: { type?: string } }) | undefined)
      ?.domOverlayState

    setRuntimeDiag({
      hitTestEnabled: enabledFeatures ? enabledFeatures.includes('hit-test') : null,
      domOverlayType: domOverlayState?.type ?? null,
      anchorsEnabled: enabledFeatures ? enabledFeatures.includes('anchors') : null,
      anchorStatus:
        items.length === 0 ? 'none' : anchoredCount > 0 ? 'anchored' : 'world_fallback',
      placementStatus,
      lastHitAgeMs: hitAge,
      placedCount: items.length,
      fps,
      sceneTriangles: totalTris,
      passTriangles: gl.info.render.triangles,
      drawCalls: gl.info.render.calls,
      referenceSurfaceNote: 'Horizontal plane',
    })
  })

  const placedByPreparedId = new Map(items.map((item) => [item.preparedId, item]))
  const remainingCount = Math.max(0, snapshot.length - items.length)
  const activePrepared = snapshot.find((p) => p.id === activePreparedId) ?? null
  const activePreparedPlant = activePrepared
    ? catalog.plants.find((p) => p.id === activePrepared.plantId)
    : null
  const activePreparedAlreadyPlaced = activePrepared
    ? placedByPreparedId.has(activePrepared.id)
    : false
  const selectedItem = items.find((i) => i.id === selectedId) ?? null
  const selectedPlantMeta = selectedItem
    ? catalog.plants.find((p) => p.id === selectedItem.plantId)
    : null
  const selectedPlanterMeta = selectedItem
    ? catalog.planters.find((pl) => pl.id === selectedItem.planterId)
    : null
  const selectedDeg = selectedItem ? yawRadToDeg(selectedItem.yawRad) : 0

  const canPlaceNow =
    !activePreparedAlreadyPlaced &&
    Boolean(activePrepared) &&
    hasValidHit &&
    (interactionMode === 'SCANNING' || interactionMode === 'PLACE_READY')

  const statusText =
    interactionMode === 'REPOSITIONING'
      ? hasValidHit
        ? 'Aim at new floor spot and tap Confirm Position'
        : 'Scan a flat floor surface for the new position'
      : interactionMode === 'SELECTED' && selectedPlantMeta
        ? `Selected ${selectedItem?.label ?? ''} ${selectedPlantMeta.name} · ${selectedDeg}°`
        : remainingCount === 0 && snapshot.length > 0
          ? 'All prepared arrangements placed — tap any plant to adjust'
          : hasValidHit
            ? 'Floor ready — tap Place to confirm'
            : 'Move slowly to scan a flat floor surface'

  return (
    <>
      <ArLighting />

      <PlacementReticle ref={reticleRef} />

      {items.map((item) => {
        const plantMeta = catalog.plants.find((p) => p.id === item.plantId)
        const planterMeta = catalog.planters.find((pl) => pl.id === item.planterId)
        if (!plantMeta || !planterMeta) return null
        return (
          <ArPlacedItem
            key={item.id}
            item={item}
            plant={plantMeta}
            planter={planterMeta}
            isSelected={item.id === selectedId}
            isRepositioning={item.id === selectedId && interactionMode === 'REPOSITIONING'}
            canSelect={interactionMode !== 'REPOSITIONING'}
            onSelect={selectPlaced}
            onAnchorStatus={handleAnchorStatus}
            onMetrics={handleMetrics}
          />
        )
      })}

      <XRDomOverlay className="pointer-events-none fixed inset-0 z-50 flex flex-col justify-between p-3.5">
        <div ref={overlayRootRef} className="flex h-full flex-col justify-between gap-2">
          {/* Top Controls */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-2">
              <div
                data-ar-ui="true"
                className="pointer-events-auto max-w-[74vw] rounded-2xl border border-white/25 bg-[#17241c]/84 px-3.5 py-2 text-white shadow-lg backdrop-blur-md"
              >
                <p className="text-xs font-bold leading-snug">
                  {items.length}/{snapshot.length} placed · 1:1 metric scale
                </p>
                <p className="mt-0.5 text-[11px] text-white/85">{statusText}</p>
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
                onClick={handleExitAttempt}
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

          {/* Temporary arrangement exit confirmation */}
          {confirmExit && (
            <div
              data-ar-ui="true"
              role="alertdialog"
              aria-label="Confirm exiting AR session"
              className="pointer-events-auto mx-auto w-full max-w-sm rounded-2xl border border-amber-300/60 bg-[#17241c]/95 p-4 text-white shadow-2xl backdrop-blur-md"
            >
              <p className="text-xs font-bold">Exit AR session?</p>
              <p className="mt-1 text-[11px] leading-relaxed text-white/80">
                Your current floor placement is temporary and will clear when you exit. Your
                prepared arrangement list stays saved so you can restart anytime.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmExit(false)}
                  className="min-h-[40px] flex-1 rounded-xl border border-white/25 bg-white/10 text-xs font-semibold text-white"
                >
                  Keep Viewing
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="min-h-[40px] flex-1 rounded-xl bg-[#9c3232] text-xs font-bold text-white"
                >
                  Exit AR
                </button>
              </div>
            </div>
          )}

          {/* Bottom Controls — strictly separated by interaction mode */}
          <div className="mx-auto flex w-full max-w-md flex-col gap-2 pb-[env(safe-area-inset-bottom,0px)]">
            {/* Compact Prepared-Arrangement Selector (NO full catalogue in AR!) */}
            {interactionMode !== 'REPOSITIONING' && (
              <div
                data-ar-ui="true"
                className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto pb-0.5"
                aria-label="Prepared arrangements"
              >
                {snapshot.map((prep, idx) => {
                  const pMeta = catalog.plants.find((p) => p.id === prep.plantId)
                  const plMeta = catalog.planters.find((pl) => pl.id === prep.planterId)
                  const isPlaced = placedByPreparedId.has(prep.id)
                  const isActive = prep.id === activePreparedId
                  return (
                    <button
                      key={prep.id}
                      type="button"
                      onClick={() => selectPrepared(prep.id)}
                      className={`flex shrink-0 items-center gap-2 rounded-2xl border px-2.5 py-1.5 text-left shadow backdrop-blur-md transition ${
                        isActive
                          ? 'border-[#9de0bd] bg-[#1f4b38]/95 text-white'
                          : isPlaced
                            ? 'border-white/30 bg-[#17241c]/82 text-white/90'
                            : 'border-white/20 bg-[#17241c]/75 text-white/80'
                      }`}
                    >
                      {pMeta && (
                        <img
                          src={pMeta.thumbnailUrl}
                          alt=""
                          className="h-8 w-8 rounded-lg object-cover"
                        />
                      )}
                      <div className="leading-tight">
                        <p className="text-[11px] font-bold whitespace-nowrap">
                          #{idx + 1} {pMeta?.name.split(' ')[0] ?? prep.plantId}
                        </p>
                        <p className="text-[9px] text-white/75 whitespace-nowrap">
                          {isPlaced ? 'Placed ✓' : (plMeta?.shortName.split(' ')[0] ?? 'Ready')}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {/* Mode-specific explicit action panel */}
            {interactionMode === 'REPOSITIONING' && selectedItem ? (
              <div
                data-ar-ui="true"
                className="pointer-events-auto flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={cancelReposition}
                  className="min-h-[48px] rounded-full border border-white/30 bg-[#17241c]/88 px-5 text-xs font-bold text-white shadow-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!hasValidHit}
                  onClick={handleConfirmReposition}
                  className="min-h-[48px] flex-1 rounded-full bg-[#d98a1c] px-5 text-sm font-bold text-white shadow-lg transition disabled:bg-[#17241c]/55 disabled:text-white/60"
                >
                  {hasValidHit ? 'Confirm Position' : 'Scan floor…'}
                </button>
              </div>
            ) : interactionMode === 'SELECTED' && selectedItem ? (
              <div
                data-ar-ui="true"
                className="pointer-events-auto rounded-2xl border border-white/25 bg-[#17241c]/90 p-3 text-white shadow-xl backdrop-blur-md"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold">
                      {selectedItem.label} {selectedPlantMeta?.name}
                    </p>
                    <p className="truncate text-[10px] text-white/75">
                      {selectedPlanterMeta?.shortName} · Rotation {selectedDeg}°
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectPlaced(null)}
                    className="rounded-full border border-white/25 px-2.5 py-1 text-[10px] font-semibold text-white/90"
                  >
                    Deselect
                  </button>
                </div>

                {/* Explicit Y-axis rotation controls */}
                <div className="mb-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => rotateObjectByDeg(selectedItem.id, -15)}
                    className="min-h-[38px] rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-bold"
                  >
                    −15°
                  </button>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={5}
                    value={selectedDeg}
                    aria-label="Rotate arrangement around vertical axis"
                    onChange={(e) => setObjectRotationDeg(selectedItem.id, Number(e.target.value))}
                    className="h-2 flex-1 accent-[#5bc493]"
                  />
                  <button
                    type="button"
                    onClick={() => rotateObjectByDeg(selectedItem.id, 15)}
                    className="min-h-[38px] rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-bold"
                  >
                    +15°
                  </button>
                  <button
                    type="button"
                    onClick={() => resetObjectRotation(selectedItem.id)}
                    className="min-h-[38px] rounded-xl border border-white/20 bg-white/5 px-2.5 text-[10px] font-semibold text-white/85"
                  >
                    0°
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => startReposition(selectedItem.id)}
                    className="min-h-[42px] flex-1 rounded-xl bg-[#1f4b38] text-xs font-bold text-white"
                  >
                    Reposition
                  </button>
                  <button
                    type="button"
                    onClick={() => removeArrangement(selectedItem.id)}
                    className="min-h-[42px] rounded-xl border border-white/25 bg-[#7a2323]/90 px-4 text-xs font-bold text-white"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div data-ar-ui="true" className="pointer-events-auto flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canPlaceNow}
                  onClick={handleExplicitPlace}
                  className="min-h-[48px] flex-1 rounded-full bg-[#1f4b38] px-5 text-sm font-bold text-white shadow-lg transition disabled:bg-[#17241c]/55 disabled:text-white/60"
                >
                  {activePreparedAlreadyPlaced
                    ? 'Already placed — pick another'
                    : canPlaceNow && activePreparedPlant
                      ? `Place ${activePreparedPlant.name.split(' ')[0]}`
                      : remainingCount === 0
                        ? 'All prepared items placed'
                        : 'Scan floor to place…'}
                </button>
              </div>
            )}
          </div>
        </div>
      </XRDomOverlay>
    </>
  )
}
