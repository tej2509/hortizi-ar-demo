import { Canvas } from '@react-three/fiber'
import { XR } from '@react-three/xr'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  canRequestArSession,
  classifySessionError,
  createHortiziXrStore,
  getArStatusLabel,
  transitionArState,
  type ArSessionEvent,
  type ArSessionState,
  type XrSupportStatus,
} from '../../ar/session'
import type { PreparedArrangement } from '../../store/usePreparedStore'
import type { AssetCatalog } from '../../types/catalog'
import { ArrowLeftIcon, CameraArIcon } from '../ui/Icons'
import { StatusBadge } from '../ui/StatusBadge'
import { ArDiagnosticsPanel } from './ArDiagnosticsPanel'
import { ArSessionScene } from './ArSessionScene'

function XrReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady()
  }, [onReady])
  return null
}

interface ArExperienceProps {
  catalog: AssetCatalog
  preparedSnapshot: PreparedArrangement[]
  support: XrSupportStatus
  onClose: () => void
}

function shouldEnableDevEmulator(): boolean {
  if (typeof window === 'undefined') return false
  return new URLSearchParams(window.location.search).get('xr-emulate') === '1'
}

function shouldEnableDebugPanel(): boolean {
  if (typeof window === 'undefined') return false
  return new URLSearchParams(window.location.search).get('ar-debug') === '1'
}

export function ArExperience({ catalog, preparedSnapshot, support, onClose }: ArExperienceProps) {
  const supported = support.supported
  const emulate = useMemo(() => shouldEnableDevEmulator(), [])
  const debugEnabled = useMemo(() => shouldEnableDebugPanel(), [])
  const store = useMemo(() => createHortiziXrStore({ emulate }), [emulate])
  const [sessionState, setSessionState] = useState<ArSessionState>(
    supported || emulate ? 'ready' : 'unsupported',
  )
  const [errorDetail, setErrorDetail] = useState<{ title: string; message: string } | null>(null)
  const [isActiveSession, setIsActiveSession] = useState(false)
  const [isXrReady, setIsXrReady] = useState(false)
  const [showLauncherDiag, setShowLauncherDiag] = useState(debugEnabled)
  const endingRef = useRef(false)
  const handleXrReady = useCallback(() => setIsXrReady(true), [])

  const dispatchState = useCallback((event: ArSessionEvent, hasPlacedObject: boolean) => {
    setSessionState((prev) => transitionArState(prev, event, { hasPlacedObject }))
  }, [])

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [])

  // Avoid calling store.destroy() in cleanup so React 19 StrictMode remounts do not break XRStore.
  useEffect(() => {
    const unsubscribeEnd = store.onSessionEnd(() => {
      endingRef.current = false
      setIsActiveSession(false)
      setSessionState((prev) =>
        transitionArState(prev, { type: 'SESSION_ENDED', supported: supported || emulate }),
      )
    })

    return () => {
      unsubscribeEnd()
      const active = store.getState().session
      if (active) {
        active.end().catch(() => undefined)
      }
    }
  }, [store, supported, emulate])

  const handleEnterAr = async () => {
    if (!canRequestArSession(sessionState) || !isXrReady || preparedSnapshot.length === 0) return
    setErrorDetail(null)
    dispatchState({ type: 'REQUEST_START' }, false)

    try {
      const session = await store.enterAR()
      if (!session) {
        const info = classifySessionError(new Error('WebXR did not return an active session.'))
        setErrorDetail({ title: info.title, message: info.message })
        dispatchState({ type: 'SESSION_ERROR' }, false)
        return
      }
      setIsActiveSession(true)
      dispatchState({ type: 'SESSION_STARTED' }, false)
    } catch (err) {
      const info = classifySessionError(err)
      setErrorDetail({ title: info.title, message: info.message })
      dispatchState({ type: 'SESSION_ERROR' }, false)
    }
  }

  const handleExitAr = useCallback(() => {
    if (endingRef.current) return
    const active = store.getState().session
    if (!active) {
      onClose()
      return
    }
    endingRef.current = true
    dispatchState({ type: 'SESSION_ENDING' }, false)
    active.end().catch(() => {
      endingRef.current = false
      setIsActiveSession(false)
      setSessionState(supported || emulate ? 'ready' : 'unsupported')
    })
  }, [store, onClose, dispatchState, supported, emulate])

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[var(--color-bg)]">
      {!isActiveSession && (
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-between overflow-y-auto px-4 py-5 sm:px-6">
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] pb-4">
              <div className="flex items-center gap-2">
                <span className="font-display text-[22px] font-medium text-[var(--color-text)]">
                  Hortizi AR
                </span>
                {emulate && <StatusBadge tone="warning">Emulator</StatusBadge>}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-[12.5px] font-semibold text-[var(--color-text)] shadow-[var(--shadow-raised-sm)] hover:border-[var(--color-primary-border)]"
              >
                <ArrowLeftIcon className="h-3.5 w-3.5" />
                <span>AR List</span>
              </button>
            </div>

            <div className="kota-card mt-5 rounded-[var(--radius-lg)] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="font-display text-[26px] leading-tight font-medium text-[var(--color-text)]">
                  Ready for {preparedSnapshot.length} arrangement
                  {preparedSnapshot.length === 1 ? '' : 's'}
                </h1>
                <StatusBadge tone="accent">1:1 Metric</StatusBadge>
              </div>
              <p className="mt-1.5 text-[13px] text-[var(--color-text-muted)]">
                {getArStatusLabel(sessionState)} · Placement happens only when you tap{' '}
                <strong className="font-semibold text-[var(--color-text)]">Place</strong>.
              </p>

              <ul className="mt-4 space-y-2">
                {preparedSnapshot.map((prep, idx) => {
                  const pMeta = catalog.plants.find((p) => p.id === prep.plantId)
                  const plMeta = catalog.planters.find((pl) => pl.id === prep.planterId)
                  return (
                    <li
                      key={prep.id}
                      className="flex items-center gap-3 rounded-2xl bg-[var(--color-bg-subtle)] p-2.5"
                    >
                      {pMeta && (
                        <img
                          src={pMeta.thumbnailUrl}
                          alt={pMeta.name}
                          className="h-11 w-11 rounded-xl bg-[#c9cacb] object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-display text-[16px] font-medium text-[var(--color-text)]">
                          #{idx + 1} {pMeta?.name ?? prep.plantId}
                        </p>
                        <p className="truncate text-[12px] text-[var(--color-secondary)]">
                          {plMeta?.shortName ?? prep.planterId}
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ul>

              <ol className="mt-4 space-y-1 text-[12.5px] leading-relaxed text-[var(--color-text-muted)]">
                <li>1. Tap Start AR Session and allow camera access.</li>
                <li>2. Scan a well-lit floor until the reticle appears, then tap Place.</li>
                <li>3. Tap any placed plant to Move, Rotate, Lock, or Remove it.</li>
              </ol>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setShowLauncherDiag((v) => !v)}
                  className="text-[11.5px] font-semibold text-[var(--color-primary)] underline decoration-[var(--color-primary-border)] underline-offset-2 hover:decoration-[var(--color-primary)]"
                >
                  {showLauncherDiag ? 'Hide technical diagnostics' : 'Show technical diagnostics'}
                </button>
                {showLauncherDiag && (
                  <div className="mt-2">
                    <ArDiagnosticsPanel
                      support={support}
                      sessionState={sessionState}
                      sessionError={errorDetail}
                    />
                  </div>
                )}
              </div>

              {errorDetail && (
                <div
                  role="alert"
                  className="mt-4 rounded-2xl border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-3.5 text-[12.5px] text-[var(--color-warning-text)]"
                >
                  <p className="font-semibold">{errorDetail.title}</p>
                  <p className="mt-1">{errorDetail.message}</p>
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={!canRequestArSession(sessionState) || !isXrReady || preparedSnapshot.length === 0}
                  onClick={() => void handleEnterAr()}
                  className="specular-btn inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-full px-6 text-[14px] font-semibold text-[#f8f7f3]"
                >
                  <CameraArIcon className="h-[18px] w-[18px]" />
                  <span>
                    {!isXrReady
                      ? 'Preparing WebXR…'
                      : sessionState === 'requesting'
                        ? 'Starting AR…'
                        : sessionState === 'error'
                          ? 'Retry AR Session'
                          : 'Start AR Session'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[50px] rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-5 text-[13.5px] font-semibold text-[var(--color-text)] hover:border-[var(--color-primary-border)]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>

          <p className="mt-4 text-center text-[11px] text-[var(--color-secondary)]">
            Uses WebXR Device API directly (no Scene Viewer / Model Viewer). Requires HTTPS on an
            ARCore-compatible Android Chrome device.
          </p>
        </div>
      )}

      {/* Persistent Canvas with real non-zero viewport dimensions so WebXRManager attaches reliably */}
      <div
        className={
          isActiveSession
            ? 'fixed inset-0 z-50'
            : 'pointer-events-none fixed inset-0 -z-10 opacity-0'
        }
      >
        <Canvas
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          dpr={[1, 1.5]}
          camera={{ fov: 60, near: 0.05, far: 40 }}
        >
          <XR store={store}>
            <XrReadySignal onReady={handleXrReady} />
            {isActiveSession && (
              <ArSessionScene
                catalog={catalog}
                preparedSnapshot={preparedSnapshot}
                support={support}
                sessionState={sessionState}
                debugEnabled={debugEnabled || showLauncherDiag}
                sessionError={errorDetail}
                dispatchState={dispatchState}
                onExit={handleExitAr}
              />
            )}
          </XR>
        </Canvas>
      </div>
    </div>
  )
}

export default ArExperience
