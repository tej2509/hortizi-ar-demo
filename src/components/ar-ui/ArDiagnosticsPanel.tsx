import type { ArSessionState, XrSupportStatus } from '../../ar/session'

export interface ArRuntimeDiagnostics {
  hitTestEnabled: boolean | null
  domOverlayType: string | null
  anchorsEnabled: boolean | null
  anchorStatus: 'none' | 'anchored' | 'world_fallback'
  placementStatus: 'none' | 'valid' | 'stale'
  lastHitAgeMs: number | null
  placedCount: number
  fps: number
  sceneTriangles: number
  passTriangles: number
  drawCalls: number
  referenceSurfaceNote: string
}

interface ArDiagnosticsPanelProps {
  support: XrSupportStatus
  sessionState: ArSessionState
  runtime?: ArRuntimeDiagnostics | null
  sessionError?: { title: string; message: string } | null
  compact?: boolean
}

/**
 * Optional development-only technical diagnostics panel for physical Android testing.
 * Collects zero personal information.
 */
export function ArDiagnosticsPanel({
  support,
  sessionState,
  runtime,
  sessionError,
  compact = false,
}: ArDiagnosticsPanelProps) {
  return (
    <aside
      data-ar-ui="true"
      aria-label="AR technical diagnostics"
      className={`rounded-xl border font-mono text-[10px] leading-snug shadow-lg backdrop-blur-md ${
        compact
          ? 'max-w-[260px] border-white/25 bg-[#0f1712]/88 p-2.5 text-white'
          : 'border-[var(--border)] bg-[var(--surface-muted)] p-3 text-[var(--text-strong)]'
      }`}
    >
      <p className={`mb-1.5 font-sans text-[10px] font-bold uppercase tracking-wider ${compact ? 'text-[#9de0bd]' : 'text-[var(--accent)]'}`}>
        AR Diagnostics (Dev)
      </p>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-0.5">
        <dt className={compact ? 'text-white/65' : 'text-[var(--text)]'}>HTTPS/Secure:</dt>
        <dd>{support.isSecureContext ? 'yes' : 'NO'}</dd>

        <dt className={compact ? 'text-white/65' : 'text-[var(--text)]'}>navigator.xr:</dt>
        <dd>{support.hasWebXr ? 'present' : 'missing'}</dd>

        <dt className={compact ? 'text-white/65' : 'text-[var(--text)]'}>immersive-ar:</dt>
        <dd>{support.supported ? 'supported' : support.code}</dd>

        <dt className={compact ? 'text-white/65' : 'text-[var(--text)]'}>Session state:</dt>
        <dd>{sessionState}</dd>

        {runtime && (
          <>
            <dt className={compact ? 'text-white/65' : 'text-[var(--text)]'}>hit-test:</dt>
            <dd>{runtime.hitTestEnabled === null ? 'n/a' : runtime.hitTestEnabled ? 'enabled' : 'NO'}</dd>

            <dt className={compact ? 'text-white/65' : 'text-[var(--text)]'}>dom-overlay:</dt>
            <dd>{runtime.domOverlayType ?? 'none'}</dd>

            <dt className={compact ? 'text-white/65' : 'text-[var(--text)]'}>Placement:</dt>
            <dd>
              {runtime.placementStatus}
              {runtime.lastHitAgeMs !== null ? ` (${runtime.lastHitAgeMs}ms)` : ''}
            </dd>

            <dt className={compact ? 'text-white/65' : 'text-[var(--text)]'}>Anchors:</dt>
            <dd>
              {runtime.anchorsEnabled === null ? 'n/a' : runtime.anchorsEnabled ? 'yes' : 'no'} /{' '}
              {runtime.anchorStatus}
            </dd>

            <dt className={compact ? 'text-white/65' : 'text-[var(--text)]'}>Placed:</dt>
            <dd>{runtime.placedCount} (scale 1:1 metric)</dd>

            <dt className={compact ? 'text-white/65' : 'text-[var(--text)]'}>FPS:</dt>
            <dd>{runtime.fps}</dd>

            <dt className={compact ? 'text-white/65' : 'text-[var(--text)]'}>Scene tris:</dt>
            <dd>{runtime.sceneTriangles.toLocaleString()}</dd>

            <dt className={compact ? 'text-white/65' : 'text-[var(--text)]'}>Pass tris/calls:</dt>
            <dd>
              {runtime.passTriangles.toLocaleString()} / {runtime.drawCalls}
            </dd>
          </>
        )}

        {sessionError && (
          <>
            <dt className={compact ? 'text-amber-300' : 'text-[var(--warning-text)]'}>Error:</dt>
            <dd className={compact ? 'text-amber-200 break-words' : 'text-[var(--warning-text)] break-words'}>
              {sessionError.title}
            </dd>
          </>
        )}
      </dl>
      <p className={`mt-1.5 font-sans text-[9px] leading-tight ${compact ? 'text-white/65' : 'text-[var(--earth)]'}`}>
        Note: horizontal plane detection also matches tables/counters — confirm placement is on the floor.
      </p>
    </aside>
  )
}
