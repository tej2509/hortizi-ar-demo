import { Canvas } from '@react-three/fiber'
import { useCallback, useEffect, useState } from 'react'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import type { AssetCatalog, PlantAsset, PlanterAsset } from '../../types/catalog'
import { HERO_VIEW_TRANSITION_NAME } from '../../utils/viewTransition'
import { StudioScene, type BenchmarkPreset, type PerfSnapshot } from './StudioScene'
import { useArrangementLoader } from './useArrangementLoader'
import { ViewerErrorBoundary } from './ViewerErrorBoundary'

interface StudioViewerProps {
  catalog: AssetCatalog
  plant: PlantAsset
  planter: PlanterAsset
  isBenchmark: boolean
  onToggleBenchmark: () => void
  onReportChange?: (report: ReturnType<typeof useArrangementLoader>['report']) => void
  /** Renders the plant thumbnail instantly under the WebGL stage for non-blocking View Transitions. */
  heroThumbnailUrl?: string
  heroThumbnailAlt?: string
}

export function StudioViewer({
  catalog,
  plant,
  planter,
  isBenchmark,
  onToggleBenchmark,
  onReportChange,
  heroThumbnailUrl,
  heroThumbnailAlt,
}: StudioViewerProps) {
  const [resetToken, setResetToken] = useState(0)
  const [showStats, setShowStats] = useState(false)
  const [benchmarkPreset, setBenchmarkPreset] = useState<BenchmarkPreset>('mixed_trio')
  const [perf, setPerf] = useState<PerfSnapshot | null>(null)
  const [contextLost, setContextLost] = useState(false)

  const loaderState = useArrangementLoader(plant, planter)

  useEffect(() => {
    if (onReportChange && loaderState.report) {
      onReportChange(loaderState.report)
    }
  }, [onReportChange, loaderState.report])

  const handlePerfUpdate = useCallback((snapshot: PerfSnapshot) => {
    setPerf(snapshot)
  }, [])

  const isReplacing =
    !loaderState.isInitialLoading && (loaderState.isLoadingPlant || loaderState.isLoadingPlanter)

  return (
    <section
      className="flex flex-col gap-3"
      aria-label={`Interactive 3D viewer for ${plant.name} in ${planter.shortName}`}
    >
      {/* Interactive Stage — keeps WebGL canvas free of filters during transitions */}
      <div
        className="kota-card relative h-[clamp(340px,54svh,580px)] w-full overflow-hidden rounded-[var(--radius-lg)]"
        style={{ background: 'var(--surface-stage)' }}
      >
        {/* Instant hero thumbnail plate (fades out cleanly once GLB renders; removes background bars) */}
        {heroThumbnailUrl && (
          <div
            data-detail-hero="true"
            style={{ viewTransitionName: HERO_VIEW_TRANSITION_NAME }}
            aria-hidden={!loaderState.isInitialLoading}
            className={`pointer-events-none absolute inset-0 z-[5] flex items-center justify-center bg-[#c9cacb] transition-opacity duration-150 ${
              !isBenchmark && loaderState.isInitialLoading ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <img
              src={heroThumbnailUrl}
              alt={heroThumbnailAlt ?? plant.name}
              className="h-full w-full object-contain"
            />
          </div>
        )}

        <ViewerErrorBoundary>
          <Canvas
            shadows="percentage"
            dpr={[1, 2]}
            camera={{ fov: 40, position: [1.5, 1.35, 2.3], near: 0.05, far: 50 }}
            gl={{
              antialias: true,
              toneMapping: ACESFilmicToneMapping,
              toneMappingExposure: 1.0,
              outputColorSpace: SRGBColorSpace,
              powerPreference: 'high-performance',
            }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault()
                setContextLost(true)
              })
              gl.domElement.addEventListener('webglcontextrestored', () => {
                setContextLost(false)
              })
            }}
          >
            <StudioScene
              rig={loaderState.rig.arrangementGroup}
              revision={loaderState.revision}
              resetToken={resetToken}
              isBenchmark={isBenchmark}
              benchmarkPreset={benchmarkPreset}
              catalog={catalog}
              onPerfUpdate={showStats || isBenchmark ? handlePerfUpdate : undefined}
            />
          </Canvas>
        </ViewerErrorBoundary>

        {/* Camera Reset Button */}
        <button
          type="button"
          onClick={() => setResetToken((n) => n + 1)}
          aria-label="Reset 3D camera view"
          title="Reset camera view"
          className="absolute top-3.5 right-3.5 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/70 bg-[var(--color-surface)]/88 text-[var(--color-text)] shadow-[var(--shadow-raised-sm)] transition-colors hover:bg-[var(--color-surface)]"
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>

        {/* Subtle Non-blocking Initial Loader Chip (keeps hero specimen clearly visible) */}
        {!isBenchmark && loaderState.isInitialLoading && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute bottom-3.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/70 bg-[var(--color-surface)]/92 px-3.5 py-1.5 text-[12px] font-semibold text-[var(--color-text)] shadow-[var(--shadow-raised-sm)] whitespace-nowrap"
          >
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-primary)]" />
            Loading 3D specimen…
          </div>
        )}

        {/* Non-blocking Planter/Plant Replacement Pill */}
        {!isBenchmark && isReplacing && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute bottom-3.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/70 bg-[var(--color-surface)]/94 px-3.5 py-1.5 text-[12px] font-semibold text-[var(--color-text)] shadow-[var(--shadow-raised)] whitespace-nowrap"
          >
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-primary)]" />
            Updating {loaderState.isLoadingPlant ? 'plant' : 'planter'}…
          </div>
        )}

        {/* WebGL Context Lost Banner */}
        {contextLost && (
          <div
            role="alert"
            className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[var(--color-surface)]/92 p-4 text-center"
          >
            <p className="font-display text-lg font-medium text-[var(--color-text)]">
              WebGL context lost
            </p>
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
              Waiting for GPU recovery…
            </p>
          </div>
        )}

        {/* Live Stats / Benchmark Readout */}
        {(showStats || isBenchmark) && perf && (
          <dl
            aria-label="Rendering and cache telemetry"
            className="pointer-events-none absolute top-3.5 left-3.5 z-10 grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl border border-white/70 bg-[var(--color-surface)]/92 px-3 py-2 font-mono text-[11px] text-[var(--color-text)] shadow-[var(--shadow-raised-sm)]"
          >
            <div>
              <dt className="inline text-[var(--color-text-muted)]">FPS: </dt>
              <dd className="inline font-bold">{perf.fps}</dd>
            </div>
            <div>
              <dt className="inline text-[var(--color-text-muted)]">Calls: </dt>
              <dd className="inline font-bold">{perf.drawCalls}</dd>
            </div>
            <div>
              <dt className="inline text-[var(--color-text-muted)]">Scene tris: </dt>
              <dd className="inline font-bold">{perf.sceneTriangles.toLocaleString()}</dd>
            </div>
            <div>
              <dt className="inline text-[var(--color-text-muted)]">Meshes: </dt>
              <dd className="inline font-bold">{perf.sceneMeshes}</dd>
            </div>
            <div>
              <dt className="inline text-[var(--color-text-muted)]">Pass tris: </dt>
              <dd className="inline font-bold">{perf.triangles.toLocaleString()}</dd>
            </div>
            <div>
              <dt className="inline text-[var(--color-text-muted)]">Geo/Tex: </dt>
              <dd className="inline font-bold">
                {perf.geometries}/{perf.textures}
              </dd>
            </div>
            <div>
              <dt className="inline text-[var(--color-text-muted)]">Cache: </dt>
              <dd className="inline font-bold">
                {perf.cachedEntries} ({perf.activeHandles} act)
              </dd>
            </div>
            <div>
              <dt className="inline text-[var(--color-text-muted)]">Hits/Load: </dt>
              <dd className="inline font-bold">
                {perf.cacheHits}/{perf.totalLoads}
              </dd>
            </div>
          </dl>
        )}
      </div>

      {/* Subtle Viewer Footer Toolbar (stays compact on mobile) */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <p className="truncate text-[11.5px] text-[var(--color-text-muted)] sm:text-[12px]">
          <span className="hidden sm:inline">Drag to orbit · Scroll or pinch to zoom</span>
          <span className="sm:hidden">Drag to orbit · Pinch to zoom</span>
        </p>

        <div className="flex shrink-0 items-center gap-1.5">
          {isBenchmark && (
            <select
              aria-label="Benchmark preset"
              value={benchmarkPreset}
              onChange={(e) => setBenchmarkPreset(e.target.value as BenchmarkPreset)}
              className="kota-inset-track min-h-[32px] rounded-full px-2.5 text-[11px] font-semibold text-[var(--color-text)] sm:min-h-[34px] sm:px-3 sm:text-[11.5px]"
            >
              <option value="mixed_trio">Mixed Trio (CD + LS + AP)</option>
              <option value="china_doll_3x">3× China Doll (~1.18M tris)</option>
              <option value="lobby_shrub_3x">3× Lobby Shrub (~352k tris)</option>
            </select>
          )}
          <button
            type="button"
            onClick={() => setShowStats((prev) => !prev)}
            className={`min-h-[32px] rounded-full border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors sm:min-h-[34px] sm:px-3 sm:text-[11.5px] ${
              showStats
                ? 'border-[var(--color-primary-border)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-[var(--color-primary-border)] hover:text-[var(--color-text)]'
            }`}
          >
            {showStats ? 'Hide' : 'Stats'}
          </button>
          <button
            type="button"
            onClick={onToggleBenchmark}
            className={`min-h-[32px] rounded-full border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors sm:min-h-[34px] sm:px-3 sm:text-[11.5px] ${
              isBenchmark
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[#f8f7f3]'
                : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-[var(--color-primary-border)] hover:text-[var(--color-text)]'
            }`}
          >
            {isBenchmark ? 'Exit' : 'Benchmark'}
          </button>
        </div>
      </div>

      {/* Replacement Error Recovery Bar */}
      {loaderState.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] px-3.5 py-2 text-xs text-[var(--color-warning-text)]"
        >
          <span>{loaderState.error}</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={loaderState.retry}
              className="font-semibold underline hover:no-underline"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={loaderState.clearError}
              className="font-semibold underline hover:no-underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
