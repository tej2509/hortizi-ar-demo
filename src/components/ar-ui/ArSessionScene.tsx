import { useFrame, useThree } from '@react-three/fiber'
import { useXR, useXRHitTest, XRDomOverlay } from '@react-three/xr'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Matrix4, Quaternion, Vector3, type Group } from 'three'
import {
  DEFAULT_STALE_HIT_MS,
  evaluateHitTestPose,
  isHitPoseFresh,
  smoothReticlePose,
} from '../../ar/placement'
import { ArLighting, PlacementReticle } from '../../ar/rendering'
import {
  getArStatusLabel,
  type ArSessionEvent,
  type ArSessionState,
  type XrSupportStatus,
} from '../../ar/session'
import { checkCompatibility, getPlantersForPlant } from '../../assets/catalog'
import { useArSceneStore, type ArAnchorStatus } from '../../store/useArSceneStore'
import type { AssetCatalog } from '../../types/catalog'
import { ArDiagnosticsPanel, type ArRuntimeDiagnostics } from './ArDiagnosticsPanel'
import { ArPlacedItem } from './ArPlacedItem'

interface ArSessionSceneProps {
  catalog: AssetCatalog
  initialPlantId: string
  initialPlanterId: string
  support: XrSupportStatus
  sessionState: ArSessionState
  debugEnabled: boolean
  sessionError: { title: string; message: string } | null
  dispatchState: (event: ArSessionEvent, hasPlacedObject: boolean) => void
  onExit: () => void
}

const hitMatrix = new Matrix4()
const viewerWorldPos = new Vector3()

export function ArSessionScene({
  catalog,
  initialPlantId,
  initialPlanterId,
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

  const items = useArSceneStore((s) => s.items)
  const selectedId = useArSceneStore((s) => s.selectedId)
  const interactionMode = useArSceneStore((s) => s.interactionMode)
  const addArrangement = useArSceneStore((s) => s.addArrangement)
  const selectArrangement = useArSceneStore((s) => s.selectArrangement)
  const setAnchorStatus = useArSceneStore((s) => s.setAnchorStatus)
  const removeArrangement = useArSceneStore((s) => s.removeArrangement)
  const clearAll = useArSceneStore((s) => s.clearAll)
  const setInteractionMode = useArSceneStore((s) => s.setInteractionMode)

  // Active plant + planter queued for the NEXT placement
  const [nextPlantId, setNextPlantId] = useState(initialPlantId)
  const [nextPlanterId, setNextPlanterId] = useState(initialPlanterId)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [showDiag, setShowDiag] = useState(debugEnabled)
  const [runtimeDiag, setRuntimeDiag] = useState<ArRuntimeDiagnostics | null>(null)
  const [hasValidHit, setHasValidHit] = useState(false)

  const reticleRef = useRef<Group>(null)
  const overlayRootRef = useRef<HTMLDivElement>(null)
  const latestValidPosRef = useRef<Vector3 | null>(null)
  const latestValidQuatRef = useRef<Quaternion | null>(null)
  const lastHitTimestampRef = useRef<number | null>(null)
  const smoothedPosRef = useRef<Vector3>(new Vector3())
  const hasValidHitRef = useRef(false)
  const metricsByIdRef = useRef<Map<string, number>>(new Map())

  const frameCountRef = useRef(0)
  const lastPerfSampleRef = useRef<number | null>(null)

  const activePlant = useMemo(
    () => catalog.plants.find((p) => p.id === nextPlantId) ?? catalog.plants[0],
    [catalog, nextPlantId],
  )
  const compatiblePlanters = useMemo(
    () => getPlantersForPlant(catalog, activePlant),
    [catalog, activePlant],
  )
  const activePlanter = useMemo(
    () =>
      compatiblePlanters.find((pl) => pl.id === nextPlanterId) ??
      catalog.planters.find((pl) => pl.id === activePlant.defaultPlanterId) ??
      catalog.planters[0],
    [catalog, compatiblePlanters, nextPlanterId, activePlant],
  )

  const hasPlaced = items.length > 0
  const selectedItem = items.find((i) => i.id === selectedId) ?? null
  const selectedPlantName = selectedItem
    ? (catalog.plants.find((p) => p.id === selectedItem.plantId)?.name ?? selectedItem.plantId)
    : null

  // Reset transient placement list cleanly when this AR session scene unmounts
  useEffect(() => {
    const metricsMap = metricsByIdRef.current
    return () => {
      metricsMap.clear()
      useArSceneStore.getState().clearAll()
    }
  }, [])

  // Report real WebXR visibility pauses honestly
  useEffect(() => {
    if (!session) return
    if (visibilityState === 'visible-blurred' || visibilityState === 'hidden') {
      dispatchState({ type: 'TRACKING_PAUSED' }, hasPlaced)
    } else if (visibilityState === 'visible') {
      dispatchState({ type: 'TRACKING_RESUMED', hasValidHit: hasValidHitRef.current }, hasPlaced)
    }
  }, [session, visibilityState, hasPlaced, dispatchState])

  const clearHitPose = useCallback(() => {
    if (reticleRef.current) reticleRef.current.visible = false
    latestValidPosRef.current = null
    latestValidQuatRef.current = null
    lastHitTimestampRef.current = null
    if (hasValidHitRef.current) {
      hasValidHitRef.current = false
      setHasValidHit(false)
      dispatchState({ type: 'HIT_TEST_LOST' }, hasPlaced)
    }
  }, [dispatchState, hasPlaced])

  // Continuous WebXR viewer hit-test with range & horizontal filtering (never fabricates hits)
  useXRHitTest((results, getWorldMatrix) => {
    const reticle = reticleRef.current
    // Hide reticle when user is in Select mode so placement doesn't visually compete
    if (interactionMode !== 'scan_place') {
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

    if (!hasValidHitRef.current) {
      smoothedPosRef.current.copy(pose.position)
      hasValidHitRef.current = true
      setHasValidHit(true)
      dispatchState({ type: 'HIT_TEST_VALID' }, hasPlaced)
    } else {
      smoothReticlePose(smoothedPosRef.current, pose.position, 0.3)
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

  const handlePlaceNew = useCallback(() => {
    if (interactionMode !== 'scan_place') return
    const pos = latestValidPosRef.current
    const quat = latestValidQuatRef.current
    if (!pos || !quat) return
    if (!isHitPoseFresh(lastHitTimestampRef.current, performance.now(), DEFAULT_STALE_HIT_MS)) {
      clearHitPose()
      return
    }

    addArrangement({
      plantId: activePlant.id,
      planterId: activePlanter.id,
      position: [pos.x, pos.y, pos.z],
      quaternion: [quat.x, quat.y, quat.z, quat.w],
    })
    setConfirmClear(false)
    dispatchState({ type: 'OBJECT_PLACED' }, true)
  }, [interactionMode, clearHitPose, addArrangement, activePlant.id, activePlanter.id, dispatchState])

  const handleSelectItem = useCallback(
    (id: string) => {
      selectArrangement(id)
      setInteractionMode('select')
      setPickerOpen(false)
    },
    [selectArrangement, setInteractionMode],
  )

  const handleRemoveSelected = useCallback(() => {
    if (!selectedId) return
    const remaining = items.length - 1
    removeArrangement(selectedId)
    if (remaining <= 0) {
      setInteractionMode('scan_place')
      dispatchState({ type: 'OBJECT_REMOVED', hasValidHit: hasValidHitRef.current }, false)
    }
  }, [selectedId, items.length, removeArrangement, setInteractionMode, dispatchState])

  const handleClearAll = useCallback(() => {
    if (!confirmClear) {
      setConfirmClear(true)
      return
    }
    clearAll()
    setConfirmClear(false)
    dispatchState({ type: 'OBJECT_REMOVED', hasValidHit: hasValidHitRef.current }, false)
  }, [confirmClear, clearAll, dispatchState])

  // Prevent taps on ANY interactive DOM overlay control from firing WebXR select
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

  // Tapping open camera space: place in scan_place mode, deselect in select mode
  useEffect(() => {
    if (!session) return
    const onSelect = () => {
      if (interactionMode === 'scan_place') {
        handlePlaceNew()
      } else {
        selectArrangement(null)
      }
    }
    session.addEventListener('select', onSelect)
    return () => {
      session.removeEventListener('select', onSelect)
    }
  }, [session, interactionMode, handlePlaceNew, selectArrangement])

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

  const canPlaceNow = interactionMode === 'scan_place' && hasValidHit
  const highPolyCount = items.filter((i) => {
    const p = catalog.plants.find((pl) => pl.id === i.plantId)
    return p && p.metrics.renderedTris > 100000
  }).length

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
            onSelect={handleSelectItem}
            onAnchorStatus={handleAnchorStatus}
            onMetrics={handleMetrics}
          />
        )
      })}

      <XRDomOverlay className="pointer-events-none fixed inset-0 z-50 flex flex-col justify-between p-3.5">
        <div ref={overlayRootRef} className="flex h-full flex-col justify-between gap-2">
          {/* Top HUD */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-2">
              <div
                data-ar-ui="true"
                className="pointer-events-auto max-w-[76vw] rounded-2xl border border-white/25 bg-[#17241c]/82 px-3.5 py-2 text-white shadow-lg backdrop-blur-md"
              >
                <p className="text-xs font-bold leading-snug">
                  {items.length} placed
                  {selectedItem && selectedPlantName
                    ? ` · Selected ${selectedItem.label} ${selectedPlantName}`
                    : ` · Next: ${activePlant.name}`}
                </p>
                <p className="mt-0.5 text-[11px] text-white/85">
                  {interactionMode === 'select'
                    ? 'Tap a plant or chip below to select. Tap open space to deselect.'
                    : getArStatusLabel(sessionState)}
                </p>
                {highPolyCount >= 2 && (
                  <p className="mt-0.5 text-[10px] text-amber-200">
                    High-detail foliage active ({highPolyCount} heavy plants) — FPS may drop.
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

          {/* Bottom Controls */}
          <div className="mx-auto flex w-full max-w-md flex-col gap-2 pb-[env(safe-area-inset-bottom,0px)]">
            {/* Compact quick-pick drawer for choosing next plant & compatible planter */}
            {pickerOpen && (
              <div
                data-ar-ui="true"
                className="pointer-events-auto rounded-2xl border border-white/25 bg-[#17241c]/92 p-3 text-white shadow-xl backdrop-blur-md"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[#9de0bd]">
                    Next Arrangement
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(false)}
                    className="text-[11px] font-semibold text-white/80"
                  >
                    Done
                  </button>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1.5">
                  {catalog.plants.map((p) => {
                    const selected = p.id === activePlant.id
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setNextPlantId(p.id)
                          if (!checkCompatibility(p, activePlanter).compatible) {
                            setNextPlanterId(p.defaultPlanterId)
                          }
                        }}
                        className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap ${
                          selected
                            ? 'border-[#9de0bd] bg-[#1f4b38] text-white'
                            : 'border-white/20 bg-white/10 text-white/85'
                        }`}
                      >
                        {p.name}
                      </button>
                    )
                  })}
                </div>
                <div className="mt-1.5 flex gap-1.5 overflow-x-auto">
                  {compatiblePlanters.map((pl) => {
                    const selected = pl.id === activePlanter.id
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => setNextPlanterId(pl.id)}
                        className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap ${
                          selected
                            ? 'border-[#9de0bd] bg-white/20 text-white'
                            : 'border-white/15 bg-white/5 text-white/75'
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full border border-white/40"
                          style={{ backgroundColor: pl.swatch }}
                        />
                        {pl.shortName}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Placed object chips (for reliable selection in bright/crowded scenes) */}
            {items.length > 0 && (
              <div
                data-ar-ui="true"
                className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto"
              >
                {items.map((item) => {
                  const pMeta = catalog.plants.find((p) => p.id === item.plantId)
                  const isSel = item.id === selectedId
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectItem(item.id)}
                      className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold whitespace-nowrap shadow backdrop-blur-md ${
                        isSel
                          ? 'border-[#9de0bd] bg-[#1f4b38] text-white'
                          : 'border-white/25 bg-[#17241c]/80 text-white/85'
                      }`}
                    >
                      {item.label} {pMeta?.name.split(' ')[0] ?? item.plantId}
                    </button>
                  )
                })}
                <button
                  type="button"
                  onClick={handleClearAll}
                  className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold whitespace-nowrap shadow backdrop-blur-md ${
                    confirmClear
                      ? 'border-amber-300 bg-amber-600/90 text-white'
                      : 'border-white/20 bg-[#17241c]/75 text-white/75'
                  }`}
                >
                  {confirmClear ? 'Tap to clear all' : 'Clear all'}
                </button>
              </div>
            )}

            {/* Primary action bar */}
            <div data-ar-ui="true" className="pointer-events-auto flex items-center gap-2">
              {interactionMode === 'select' && selectedItem ? (
                <>
                  <button
                    type="button"
                    onClick={handleRemoveSelected}
                    className="min-h-[46px] flex-1 rounded-full border border-white/30 bg-[#7a2323]/90 px-4 text-xs font-bold text-white shadow-lg"
                  >
                    Remove {selectedItem.label}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      selectArrangement(null)
                      setInteractionMode('scan_place')
                    }}
                    className="min-h-[46px] flex-1 rounded-full bg-[#1f4b38] px-4 text-xs font-bold text-white shadow-lg"
                  >
                    + Place Another
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setPickerOpen((o) => !o)}
                    className="min-h-[48px] rounded-full border border-white/30 bg-[#17241c]/85 px-4 text-xs font-bold text-white shadow-lg backdrop-blur-md"
                  >
                    Pick Plant
                  </button>
                  <button
                    type="button"
                    disabled={!canPlaceNow}
                    onClick={handlePlaceNew}
                    className="min-h-[48px] flex-1 rounded-full bg-[#1f4b38] px-5 text-sm font-bold text-white shadow-lg transition disabled:bg-[#17241c]/55 disabled:text-white/60"
                  >
                    {canPlaceNow ? `Place ${activePlant.name.split(' ')[0]}` : 'Scan floor…'}
                  </button>
                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setInteractionMode('select')}
                      className="min-h-[48px] rounded-full border border-white/30 bg-[#17241c]/85 px-3.5 text-xs font-bold text-white shadow-lg backdrop-blur-md"
                    >
                      Select
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </XRDomOverlay>
    </>
  )
}
