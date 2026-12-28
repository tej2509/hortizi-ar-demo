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
import type { AssetCatalog, PlantAsset, PlanterAsset } from '../../types/catalog'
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
  plant: PlantAsset
  planter: PlanterAsset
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

export function ArExperience({ catalog, plant, planter, support, onClose }: ArExperienceProps) {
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

  // Subscribe to session lifecycle & OS/browser-initiated exit.
  // Note: avoid calling store.destroy() in effect cleanup so React 19 StrictMode
  // dev remounts do not permanently break the memoized XRStore.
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
    if (!canRequestArSession(sessionState) || !isXrReady) return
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
    <div className="fixed inset-0 z-40 flex flex-col bg-[var(--bg)]">
      {/* Pre-session / fallback launcher header */}
      {!isActiveSession && (
        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                <span className="text-base font-bold text-[var(--text-strong)]">Hortizi WebXR AR</span>
                {emulate && <StatusBadge tone="warning">Emulator Mode</StatusBadge>}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] rounded-full border border-[var(--border)] bg-white px-4 text-xs font-semibold text-[var(--text-strong)] hover:border-[var(--border-strong)]"
              >
                Back to 3D Studio
              </button>
            </div>

            <div className="mt-6 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)]">
              <div className="flex items-center gap-3">
                <img
                  src={plant.thumbnailUrl}
                  alt={plant.name}
                  className="h-16 w-16 rounded-xl border border-[var(--border)] object-cover"
                />
                <div className="min-w-0">
                  <h1 className="text-lg font-bold text-[var(--text-strong)]">{plant.name}</h1>
                  <p className="text-xs text-[var(--earth)]">
                    Paired with {planter.shortName} ({planter.sizeLabel})
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <StatusBadge tone="accent">Multi-Object AR</StatusBadge>
                    <StatusBadge>Real-World 1:1 Scale</StatusBadge>
                    <StatusBadge>{getArStatusLabel(sessionState)}</StatusBadge>
                  </div>
                </div>
              </div>

              <ul className="mt-5 space-y-1.5 text-xs leading-relaxed text-[var(--text)]">
                <li>1. Tap <strong>Start AR Session</strong> and allow camera permission.</li>
                <li>2. Move your phone slowly toward a well-lit <strong>floor</strong> surface (avoid tables/counters).</li>
                <li>3. When the pulsing reticle appears, tap <strong>Place</strong> to add your first plant.</li>
                <li>4. Tap <strong>Pick Plant</strong> to add more combinations, or tap any plant/chip to select or remove it. Real-world metric scale is locked (no arbitrary pinch-to-resize).</li>
              </ul>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setShowLauncherDiag((v) => !v)}
                  className="text-[11px] font-semibold text-[var(--accent)] underline hover:no-underline"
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
                  className="mt-4 rounded-xl border border-[var(--warning-border)] bg-[var(--warning-bg)] p-3.5 text-xs text-[var(--warning-text)]"
                >
                  <p className="font-bold">{errorDetail.title}</p>
                  <p className="mt-1">{errorDetail.message}</p>
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={!canRequestArSession(sessionState) || !isXrReady}
                  onClick={() => void handleEnterAr()}
                  className="min-h-[48px] flex-1 rounded-xl bg-[var(--accent)] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {!isXrReady
                    ? 'Preparing WebXR…'
                    : sessionState === 'requesting'
                      ? 'Starting AR Session…'
                      : sessionState === 'error'
                        ? 'Retry AR Session'
                        : 'Start AR Session'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[48px] rounded-xl border border-[var(--border)] bg-white px-4 text-sm font-semibold text-[var(--text-strong)] hover:border-[var(--border-strong)]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>

          <p className="text-center text-[11px] text-[var(--earth)]">
            Uses WebXR Device API directly (no Google Scene Viewer / Model Viewer). Requires Chrome
            on an ARCore-compatible Android device over HTTPS.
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
                initialPlantId={plant.id}
                initialPlanterId={planter.id}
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
