import { Canvas } from '@react-three/fiber'
import { useCallback, useEffect, useState } from 'react'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import type { AssetCatalog, PlantAsset, PlanterAsset } from '../../types/catalog'
import { StatusBadge } from '../ui/StatusBadge'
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
}

export function StudioViewer({
  catalog,
  plant,
  planter,
  isBenchmark,
  onToggleBenchmark,
  onReportChange,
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
      className="flex flex-col gap-2.5"
      aria-label={`Interactive 3D viewer for ${plant.name} in ${planter.shortName}`}
    >
      {/* Viewer Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
            style={{ backgroundColor: planter.swatch }}
            aria-hidden="true"
          />
          <span className="truncate font-semibold text-[var(--text-strong)]">
            {isBenchmark ? 'Benchmark Mode (3 Instances)' : `${plant.name} · ${planter.shortName}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {isBenchmark && (
            <select
              aria-label="Benchmark preset"
              value={benchmarkPreset}
              onChange={(e) => setBenchmarkPreset(e.target.value as BenchmarkPreset)}
              className="rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-[11px] font-medium text-[var(--text-strong)]"
            >
              <option value="mixed_trio">Mixed Trio (CD + LS + AP)</option>
              <option value="china_doll_3x">3× China Doll (~1.18M tris)</option>
              <option value="lobby_shrub_3x">3× Lobby Shrub (~352k tris)</option>
            </select>
          )}
          <button
            type="button"
            onClick={() => {
              setShowStats((prev) => !prev)
            }}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
              showStats
                ? 'border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-white text-[var(--text-strong)] hover:border-[var(--border-strong)]'
            }`}
          >
            {showStats ? 'Hide Stats' : 'Stats'}
          </button>
          <button
            type="button"
            onClick={onToggleBenchmark}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
              isBenchmark
                ? 'border-[var(--border-strong)] bg-[var(--accent)] text-white'
                : 'border-[var(--border)] bg-white text-[var(--text-strong)] hover:border-[var(--border-strong)]'
            }`}
          >
            {isBenchmark ? 'Exit Benchmark' : 'Benchmark'}
          </button>
        </div>
      </div>

      {/* Interactive Stage */}
      <div
        className="relative h-[clamp(360px,56svh,600px)] w-full overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] shadow-[var(--shadow-sm)]"
        style={{ background: 'var(--surface-stage)' }}
      >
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
          className="absolute top-3 right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-white/90 text-[var(--text-strong)] shadow-[var(--shadow-sm)] backdrop-blur transition hover:border-[var(--border-strong)] hover:bg-white"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>

        {/* Initial Full Overlay Loader */}
        {!isBenchmark && loaderState.isInitialLoading && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[var(--bg)]/70 backdrop-blur-[2px]"
          >
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--accent)]" />
            <p className="text-xs font-semibold text-[var(--text-strong)]">
              Loading {plant.name} &amp; {planter.shortName}…
            </p>
          </div>
        )}

        {/* Non-blocking Replacement Pill */}
        {!isBenchmark && isReplacing && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--border)] bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-[var(--text-strong)] shadow-[var(--shadow-md)]"
          >
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--accent)]" />
            Updating {loaderState.isLoadingPlant ? 'plant' : 'planter'}…
          </div>
        )}

        {/* WebGL Context Lost Banner */}
        {contextLost && (
          <div
            role="alert"
            className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/90 p-4 text-center"
          >
            <p className="text-sm font-bold text-[var(--text-strong)]">WebGL context lost</p>
            <p className="mt-1 text-xs text-[var(--text)]">Waiting for GPU recovery…</p>
          </div>
        )}

        {/* Live Stats / Benchmark Readout */}
        {(showStats || isBenchmark) && perf && (
          <dl
            aria-label="Rendering and cache telemetry"
            className="pointer-events-none absolute top-3 left-3 z-10 grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl border border-[var(--border)] bg-white/92 px-3 py-2 font-mono text-[11px] text-[var(--text-strong)] shadow-[var(--shadow-sm)] backdrop-blur"
          >
            <div>
              <dt className="inline text-[var(--text)]">FPS: </dt>
              <dd className="inline font-bold">{perf.fps}</dd>
            </div>
            <div>
              <dt className="inline text-[var(--text)]">Calls: </dt>
              <dd className="inline font-bold">{perf.drawCalls}</dd>
            </div>
            <div>
              <dt className="inline text-[var(--text)]">Scene tris: </dt>
              <dd className="inline font-bold">{perf.sceneTriangles.toLocaleString()}</dd>
            </div>
            <div>
              <dt className="inline text-[var(--text)]">Meshes: </dt>
              <dd className="inline font-bold">{perf.sceneMeshes}</dd>
            </div>
            <div>
              <dt className="inline text-[var(--text)]">Pass tris: </dt>
              <dd className="inline font-bold">{perf.triangles.toLocaleString()}</dd>
            </div>
            <div>
              <dt className="inline text-[var(--text)]">Geo/Tex: </dt>
              <dd className="inline font-bold">
                {perf.geometries}/{perf.textures}
              </dd>
            </div>
            <div>
              <dt className="inline text-[var(--text)]">Cache: </dt>
              <dd className="inline font-bold">
                {perf.cachedEntries} ({perf.activeHandles} act)
              </dd>
            </div>
            <div>
              <dt className="inline text-[var(--text)]">Hits/Load: </dt>
              <dd className="inline font-bold">
                {perf.cacheHits}/{perf.totalLoads}
              </dd>
            </div>
          </dl>
        )}

        {/* Composition / Phase Status Pill */}
        {!isBenchmark && loaderState.report && !isReplacing && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex flex-wrap gap-1.5">
            <StatusBadge tone="accent">
              Anchor: {loaderState.report.anchorSource === 'node' ? 'plant_anchor' : 'fallback'} (y=
              {loaderState.report.anchorLocalPosition[1].toFixed(3)} m)
            </StatusBadge>
            <StatusBadge>Total H: {loaderState.report.totalHeightM.toFixed(2)} m</StatusBadge>
          </div>
        )}
      </div>

      {/* Replacement Error Recovery Bar */}
      {loaderState.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--warning-border)] bg-[var(--warning-bg)] px-3.5 py-2 text-xs text-[var(--warning-text)]"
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

      <p className="px-0.5 text-[11px] text-[var(--earth)]">
        Drag to orbit · Scroll/pinch to zoom · Live parent/child composition (
        <code>ArrangementGroup → PlanterGroup + PlantMountGroup → PlantGroup</code>). Custom WebXR
        AR begins in Phase 3.
      </p>
    </section>
  )
}
