import { useEffect, useMemo, useState } from 'react'
import type { XrSupportStatus } from '../../ar/session/xrSupport'
import { useArSceneStore, yawRadToDeg } from '../../store/useArSceneStore'
import type { AssetCatalog } from '../../types/catalog'
import { ArArrangementSheet } from './ArArrangementSheet'
import { ArContextToolbar } from './ArContextToolbar'
import { ArDiagnosticsPanel } from './ArDiagnosticsPanel'
import { ArExitDialog } from './ArExitDialog'
import { ArFloatingHeader, type ArHeaderTone } from './ArFloatingHeader'
import { ArRotationPanel } from './ArRotationPanel'
import { LiquidGlassSurface } from './LiquidGlassSurface'

type PreviewState =
  | 'scanning'
  | 'place_ready'
  | 'sheet_expanded'
  | 'overflow'
  | 'selected'
  | 'locked'
  | 'rotating'
  | 'repositioning'
  | 'diagnostics'
  | 'exit_dialog'

interface ArUiPreviewProps {
  catalog: AssetCatalog
  support: XrSupportStatus
  onClose: () => void
}

const PREVIEW_PREPARED = [
  { id: 'prev_1', plantId: 'areca_palm', planterId: 'dark_ribbed_ceramic_21' },
  { id: 'prev_2', plantId: 'monstera_deliciosa', planterId: 'terrazzo_egg_45' },
  { id: 'prev_3', plantId: 'lucky_bamboo', planterId: 'footed_ceramic_tripod_26' },
]

/**
 * DEV-ONLY visual preview of Phase 6E Liquid Glass AR UI states (0 B in production build).
 * NOT a real WebXR camera feed or spatial tracking test — strictly for UI state inspection.
 */
export function ArUiPreview({ catalog, support, onClose }: ArUiPreviewProps) {
  const initialMode = useMemo<PreviewState>(() => {
    if (typeof window === 'undefined') return 'scanning'
    const raw = new URLSearchParams(window.location.search).get('state') as PreviewState | null
    return raw ?? 'scanning'
  }, [])

  const snapshot = useArSceneStore((s) => s.preparedSnapshot)
  const activePreparedId = useArSceneStore((s) => s.activePreparedId)
  const items = useArSceneStore((s) => s.items)
  const selectedId = useArSceneStore((s) => s.selectedId)
  const interactionMode = useArSceneStore((s) => s.interactionMode)
  const initSession = useArSceneStore((s) => s.initSession)
  const selectPrepared = useArSceneStore((s) => s.selectPrepared)
  const setHitAvailability = useArSceneStore((s) => s.setHitAvailability)
  const authorizeAndPlace = useArSceneStore((s) => s.authorizeAndPlace)
  const startReposition = useArSceneStore((s) => s.startReposition)
  const confirmReposition = useArSceneStore((s) => s.confirmReposition)
  const cancelReposition = useArSceneStore((s) => s.cancelReposition)
  const rotateObjectByDeg = useArSceneStore((s) => s.rotateObjectByDeg)
  const setObjectRotationDeg = useArSceneStore((s) => s.setObjectRotationDeg)
  const resetObjectRotation = useArSceneStore((s) => s.resetObjectRotation)
  const toggleObjectLock = useArSceneStore((s) => s.toggleObjectLock)
  const setObjectLocked = useArSceneStore((s) => s.setObjectLocked)
  const removeArrangement = useArSceneStore((s) => s.removeArrangement)
  const selectPlaced = useArSceneStore((s) => s.selectPlaced)
  const clearUnlocked = useArSceneStore((s) => s.clearUnlocked)
  const clearSession = useArSceneStore((s) => s.clearSession)

  const [sheetExpanded, setSheetExpanded] = useState(initialMode === 'sheet_expanded')
  const [overflowOpen, setOverflowOpen] = useState(initialMode === 'overflow')
  const [showDiag, setShowDiag] = useState(initialMode === 'diagnostics')
  const [rotationOpen, setRotationOpen] = useState(initialMode === 'rotating')
  const [confirmExit, setConfirmExit] = useState(initialMode === 'exit_dialog')

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [])

  useEffect(() => {
    initSession(PREVIEW_PREPARED)
    const now = Date.now()
    if (
      initialMode === 'place_ready' ||
      initialMode === 'sheet_expanded' ||
      initialMode === 'overflow' ||
      initialMode === 'diagnostics'
    ) {
      setHitAvailability(true)
    }
    if (
      initialMode === 'selected' ||
      initialMode === 'locked' ||
      initialMode === 'rotating' ||
      initialMode === 'repositioning' ||
      initialMode === 'exit_dialog'
    ) {
      setHitAvailability(true)
      const placed = authorizeAndPlace({
        position: [0, 0, -1.2],
        yawRad: 0.26,
        hitTimestampMs: now,
        nowMs: now,
      })
      if (placed && initialMode === 'locked') {
        setObjectLocked(placed.id, true)
      }
      if (placed && initialMode === 'repositioning') {
        startReposition(placed.id)
      }
    }
    return () => clearSession()
  }, [
    initialMode,
    initSession,
    setHitAvailability,
    authorizeAndPlace,
    setObjectLocked,
    startReposition,
    clearSession,
  ])

  const placedByPreparedId = new Map(items.map((item) => [item.preparedId, item]))
  const lockedCount = items.filter((i) => i.locked).length
  const unlockedCount = items.length - lockedCount
  const remainingCount = Math.max(0, snapshot.length - items.length)
  const selectedItem = items.find((i) => i.id === selectedId) ?? null
  const selectedPlant = selectedItem
    ? catalog.plants.find((p) => p.id === selectedItem.plantId)
    : null
  const selectedPlanter = selectedItem
    ? catalog.planters.find((pl) => pl.id === selectedItem.planterId)
    : null
  const selectedDeg = selectedItem ? yawRadToDeg(selectedItem.yawRad) : 0
  const hasValidHit = initialMode !== 'scanning'

  const isRotationVisible =
    interactionMode === 'SELECTED' && selectedItem !== null && !selectedItem.locked && rotationOpen

  let statusLabel = 'Scanning floor'
  let headerTone: ArHeaderTone = 'neutral'
  if (interactionMode === 'REPOSITIONING') {
    statusLabel = 'Position ready'
    headerTone = 'reposition'
  } else if (isRotationVisible) {
    statusLabel = `Rotating · ${selectedDeg > 0 ? `+${selectedDeg}` : selectedDeg}°`
    headerTone = 'active'
  } else if (interactionMode === 'SELECTED' && selectedItem) {
    statusLabel = selectedItem.locked ? `${selectedItem.label} Locked` : `${selectedItem.label} Selected`
    headerTone = selectedItem.locked ? 'locked' : 'active'
  } else if (hasValidHit) {
    statusLabel = 'Ready to place'
    headerTone = 'ready'
  }

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between p-3"
      style={{
        background:
          'radial-gradient(ellipse 90% 60% at 50% 25%, #dfd8cc 0%, #bfb7a8 52%, #8e877a 100%)',
      }}
    >
      {/* Subtle architectural floor-plane backdrop cue for visual contrast testing */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-[48%]"
        style={{
          background:
            'linear-gradient(180deg, rgba(117,101,80,0.08) 0%, rgba(72,66,57,0.42) 100%)',
        }}
      />

      {/* Simulated subtle reticle cue (strictly static dev preview visual) */}
      {(interactionMode === 'PLACE_READY' || interactionMode === 'REPOSITIONING') && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-[58%] left-1/2 h-16 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/85 shadow-[0_0_20px_rgba(255,255,255,0.4)]"
        />
      )}

      {/* DEV Watermark */}
      <span className="pointer-events-none fixed top-[62px] left-1/2 z-10 -translate-x-1/2 rounded-full bg-black/30 px-2.5 py-0.5 text-[9.5px] font-semibold tracking-wider text-white/80 uppercase whitespace-nowrap">
        Dev UI Preview (Not Live WebXR)
      </span>

      <div className="relative z-20 space-y-2">
        <ArFloatingHeader
          statusLabel={statusLabel}
          placedLabel={`${items.length}/${snapshot.length} placed · 1:1`}
          tone={headerTone}
          overflowOpen={overflowOpen}
          showDiag={showDiag}
          unlockedCount={unlockedCount}
          lockedCount={lockedCount}
          onExit={() => (items.length > 0 ? setConfirmExit(true) : onClose())}
          onToggleOverflow={() => setOverflowOpen((v) => !v)}
          onToggleDiag={() => setShowDiag((v) => !v)}
          onClearUnlocked={clearUnlocked}
          onCloseOverflow={() => setOverflowOpen(false)}
        />

        {showDiag && (
          <div className="flex justify-end">
            <ArDiagnosticsPanel
              support={{ ...support, supported: true, code: 'supported' }}
              sessionState="placement_available"
              runtime={{
                hitTestEnabled: true,
                domOverlayType: 'screen',
                anchorsEnabled: true,
                anchorStatus: items.length > 0 ? 'anchored' : 'none',
                placementStatus: hasValidHit ? 'valid' : 'none',
                lastHitAgeMs: hasValidHit ? 18 : null,
                placedCount: items.length,
                fps: 60,
                sceneTriangles: 13146,
                passTriangles: 13146,
                drawCalls: 4,
                referenceSurfaceNote: 'Dev preview',
              }}
              compact
            />
          </div>
        )}
      </div>

      {confirmExit && (
        <ArExitDialog
          placedCount={items.length}
          onKeepViewing={() => setConfirmExit(false)}
          onConfirmExit={onClose}
        />
      )}

      <div className="relative z-20 mx-auto flex w-full max-w-md flex-col gap-2 pb-[env(safe-area-inset-bottom,0px)]">
        {interactionMode === 'REPOSITIONING' && selectedItem ? (
          <div className="space-y-2">
            <div className="flex justify-center">
              <LiquidGlassSurface className="ar-sheet-enter rounded-full px-3.5 py-1.5 text-[11.5px] font-medium text-white/90">
                Tap Confirm Position to move {selectedPlant?.name}
              </LiquidGlassSurface>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cancelReposition}
                className="liquid-glass min-h-[48px] rounded-full px-5 text-[13px] font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  confirmReposition({
                    id: selectedItem.id,
                    position: [0.2, 0, -1.3],
                    hitTimestampMs: Date.now(),
                    nowMs: Date.now(),
                  })
                }
                className="liquid-pill-cta liquid-pill-amber min-h-[48px] flex-1 rounded-full px-5 text-[13.5px] font-semibold"
              >
                Confirm Position
              </button>
            </div>
          </div>
        ) : isRotationVisible && selectedItem ? (
          <ArRotationPanel
            plantName={selectedPlant?.name ?? 'arrangement'}
            angleDeg={selectedDeg}
            onStep={(delta) => rotateObjectByDeg(selectedItem.id, delta)}
            onChange={(deg) => setObjectRotationDeg(selectedItem.id, deg)}
            onReset={() => resetObjectRotation(selectedItem.id)}
            onDone={() => setRotationOpen(false)}
          />
        ) : interactionMode === 'SELECTED' && selectedItem ? (
          <ArContextToolbar
            item={selectedItem}
            plantName={selectedPlant?.name ?? selectedItem.plantId}
            planterName={selectedPlanter?.shortName ?? selectedItem.planterId}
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
          <div className="space-y-2">
            {!sheetExpanded && !hasValidHit && (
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
              onToggleExpanded={() => setSheetExpanded((v) => !v)}
              onSelectPrepared={selectPrepared}
            />

            <button
              type="button"
              disabled={!hasValidHit}
              onClick={() =>
                authorizeAndPlace({
                  position: [0, 0, -1.2],
                  yawRad: 0,
                  hitTimestampMs: Date.now(),
                  nowMs: Date.now(),
                })
              }
              className="liquid-pill-cta min-h-[50px] w-full rounded-full px-6 text-[14px] font-semibold"
            >
              {hasValidHit ? 'Place Areca' : 'Scan floor to place…'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
