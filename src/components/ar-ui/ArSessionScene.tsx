import { useFrame, useThree } from '@react-three/fiber'
import { useXR, useXRHitTest, XRDomOverlay } from '@react-three/xr'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
import { ArArrangementSheet } from './ArArrangementSheet'
import { ArContextToolbar } from './ArContextToolbar'
import { ArDiagnosticsPanel, type ArRuntimeDiagnostics } from './ArDiagnosticsPanel'
import { ArExitDialog } from './ArExitDialog'
import { ArFloatingHeader, type ArHeaderTone } from './ArFloatingHeader'
import { ArPlacedItem } from './ArPlacedItem'
import { ArRotationPanel } from './ArRotationPanel'
import { LiquidGlassSurface } from './LiquidGlassSurface'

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

  // Selector-based Zustand subscriptions to prevent unnecessary scene re-renders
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
  const toggleObjectLock = useArSceneStore((s) => s.toggleObjectLock)
  const setAnchorStatus = useArSceneStore((s) => s.setAnchorStatus)
  const removeArrangement = useArSceneStore((s) => s.removeArrangement)
  const clearUnlocked = useArSceneStore((s) => s.clearUnlocked)
  const clearSession = useArSceneStore((s) => s.clearSession)

  // Presentation-only UI state — cleanly decoupled from 3D items, GLBs, and anchors
  const [showDiag, setShowDiag] = useState(debugEnabled)
  const [overflowOpen, setOverflowOpen] = useState(false)
  const [sheetExpanded, setSheetExpanded] = useState(false)
  const [rotationOpen, setRotationOpen] = useState(false)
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

  // Preserve Phase 5 gesture-isolation safeguard on ALL DOM overlay controls (capture phase!)
  // Global `session.addEventListener('select')` placement remains permanently removed.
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

  const handleSelectPlaced = useCallback(
    (id: string) => {
      setRotationOpen(false)
      setSheetExpanded(false)
      setOverflowOpen(false)
      selectPlaced(id)
    },
    [selectPlaced],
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
      setSheetExpanded(false)
      setRotationOpen(false)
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
    setOverflowOpen(false)
    if (items.length > 0 && !confirmExit) {
      setConfirmExit(true)
      return
    }
    onExit()
  }

  // Sample runtime diagnostics at ~2 Hz ONLY while diagnostics panel is visible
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
    const domOverlayState = (
      session as (XRSession & { domOverlayState?: { type?: string } }) | undefined
    )?.domOverlayState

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

  const placedByPreparedId = useMemo(
    () => new Map(items.map((item) => [item.preparedId, item])),
    [items],
  )
  const lockedCount = useMemo(() => items.filter((i) => i.locked).length, [items])
  const unlockedCount = items.length - lockedCount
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

  const isRotationPanelVisible =
    interactionMode === 'SELECTED' && selectedItem !== null && !selectedItem.locked && rotationOpen

  const canPlaceNow =
    !activePreparedAlreadyPlaced &&
    Boolean(activePrepared) &&
    hasValidHit &&
    (interactionMode === 'SCANNING' || interactionMode === 'PLACE_READY')

  let statusLabel = 'Scanning floor'
  let headerTone: ArHeaderTone = 'neutral'
  if (interactionMode === 'REPOSITIONING') {
    statusLabel = hasValidHit ? 'Position ready' : 'Scan new spot'
    headerTone = 'reposition'
  } else if (isRotationPanelVisible && selectedPlantMeta) {
    statusLabel = `Rotating · ${selectedDeg > 0 ? `+${selectedDeg}` : selectedDeg}°`
    headerTone = 'active'
  } else if (interactionMode === 'SELECTED' && selectedItem) {
    statusLabel = selectedItem.locked ? `${selectedItem.label} Locked` : `${selectedItem.label} Selected`
    headerTone = selectedItem.locked ? 'locked' : 'active'
  } else if (remainingCount === 0 && snapshot.length > 0) {
    statusLabel = 'All placed'
    headerTone = 'active'
  } else if (hasValidHit) {
    statusLabel = 'Ready to place'
    headerTone = 'ready'
  }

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
            onSelect={handleSelectPlaced}
            onAnchorStatus={handleAnchorStatus}
            onMetrics={handleMetrics}
          />
        )
      })}

      <XRDomOverlay className="pointer-events-none fixed inset-0 z-50 flex flex-col justify-between p-3">
        <div ref={overlayRootRef} className="flex h-full flex-col justify-between gap-2">
          {/* Top Floating Glass Toolbar + optional Diagnostics Drawer */}
          <div className="space-y-2">
            <ArFloatingHeader
              statusLabel={statusLabel}
              placedLabel={`${items.length}/${snapshot.length} placed · 1:1`}
              tone={headerTone}
              overflowOpen={overflowOpen}
              showDiag={showDiag}
              unlockedCount={unlockedCount}
              lockedCount={lockedCount}
              onExit={handleExitAttempt}
              onToggleOverflow={() => setOverflowOpen((v) => !v)}
              onToggleDiag={() => setShowDiag((v) => !v)}
              onClearUnlocked={() => {
                setRotationOpen(false)
                clearUnlocked()
              }}
              onCloseOverflow={() => setOverflowOpen(false)}
            />

            {showDiag && (
              <div className="pointer-events-auto flex justify-end">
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

          {/* Temporary arrangement exit confirmation */}
          {confirmExit && (
            <ArExitDialog
              placedCount={items.length}
              onKeepViewing={() => setConfirmExit(false)}
              onConfirmExit={onExit}
            />
          )}

          {/* Contextual Bottom UI — ONLY active mode controls rendered */}
          <div className="mx-auto flex w-full max-w-md flex-col gap-2 pb-[env(safe-area-inset-bottom,0px)]">
            {interactionMode === 'REPOSITIONING' && selectedItem ? (
              <div className="space-y-2">
                <div className="flex justify-center">
                  <LiquidGlassSurface className="ar-sheet-enter rounded-full px-3.5 py-1.5 text-[11.5px] font-medium text-white/90">
                    {hasValidHit
                      ? `Tap Confirm Position to move ${selectedPlantMeta?.name ?? 'object'}`
                      : 'Aim slowly at a clear floor surface'}
                  </LiquidGlassSurface>
                </div>

                <div data-ar-ui="true" className="pointer-events-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={cancelReposition}
                    className="liquid-glass min-h-[48px] rounded-full px-5 text-[13px] font-semibold active:scale-95"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!hasValidHit}
                    onClick={handleConfirmReposition}
                    className="liquid-pill-cta liquid-pill-amber min-h-[48px] flex-1 rounded-full px-5 text-[13.5px] font-semibold disabled:opacity-60"
                  >
                    {hasValidHit ? 'Confirm Position' : 'Scan floor…'}
                  </button>
                </div>
              </div>
            ) : isRotationPanelVisible && selectedItem ? (
              <ArRotationPanel
                plantName={selectedPlantMeta?.name ?? 'arrangement'}
                angleDeg={selectedDeg}
                onStep={(delta) => rotateObjectByDeg(selectedItem.id, delta)}
                onChange={(deg) => setObjectRotationDeg(selectedItem.id, deg)}
                onReset={() => resetObjectRotation(selectedItem.id)}
                onDone={() => setRotationOpen(false)}
              />
            ) : interactionMode === 'SELECTED' && selectedItem ? (
              <ArContextToolbar
                item={selectedItem}
                plantName={selectedPlantMeta?.name ?? selectedItem.plantId}
                planterName={selectedPlanterMeta?.shortName ?? selectedItem.planterId}
                rotationDeg={selectedDeg}
                onMove={() => {
                  setRotationOpen(false)
                  startReposition(selectedItem.id)
                }}
                onOpenRotate={() => setRotationOpen(true)}
                onToggleLock={() => {
                  setRotationOpen(false)
                  toggleObjectLock(selectedItem.id)
                }}
                onRemove={() => {
                  setRotationOpen(false)
                  removeArrangement(selectedItem.id)
                }}
                onDeselect={() => {
                  setRotationOpen(false)
                  selectPlaced(null)
                }}
              />
            ) : (
              /* Scanning / Placement Ready — calm camera-first interface */
              <div className="space-y-2">
                {!sheetExpanded && !hasValidHit && remainingCount > 0 && (
                  <div className="flex justify-center">
                    <LiquidGlassSurface className="rounded-full px-3.5 py-1.5 text-[11.5px] font-medium text-white/90">
                      Move phone slowly over the floor
                    </LiquidGlassSurface>
                  </div>
                )}

                <ArArrangementSheet
                  catalog={catalog}
                  snapshot={snapshot}
                  placedByPreparedId={placedByPreparedId}
                  activePreparedId={activePreparedId}
                  expanded={sheetExpanded}
                  remainingCount={remainingCount}
                  onToggleExpanded={() => {
                    setOverflowOpen(false)
                    setSheetExpanded((v) => !v)
                  }}
                  onSelectPrepared={(prepId) => {
                    setRotationOpen(false)
                    selectPrepared(prepId)
                  }}
                />

                <div data-ar-ui="true" className="pointer-events-auto flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!canPlaceNow}
                    onClick={handleExplicitPlace}
                    className="liquid-pill-cta min-h-[50px] flex-1 rounded-full px-6 text-[14px] font-semibold"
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
              </div>
            )}
          </div>
        </div>
      </XRDomOverlay>
    </>
  )
}
