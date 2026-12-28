import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { detectImmersiveArSupport, type XrSupportStatus } from '../ar/session/xrSupport'
import { checkCompatibility, formatMegabytes, getPlantersForPlant } from '../assets/catalog'
import { PlantCard } from '../components/catalogue/PlantCard'
import { PlanterCard } from '../components/catalogue/PlanterCard'
import { QrHandoff } from '../components/ui/QrHandoff'
import { StatusBadge } from '../components/ui/StatusBadge'
import type { CompositionReport } from '../scene/composition'
import { useAppStore } from '../store/useAppStore'

const LazyStudioViewer = lazy(() =>
  import('../components/viewer/StudioViewer').then((m) => ({ default: m.StudioViewer })),
)
const LazyArExperience = lazy(() =>
  import('../components/ar-ui/ArExperience').then((m) => ({ default: m.ArExperience })),
)

export function HomePage() {
  const catalog = useAppStore((s) => s.catalog)
  const selectedPlantId = useAppStore((s) => s.selectedPlantId)
  const selectedPlanterId = useAppStore((s) => s.selectedPlanterId)
  const researchOverrideEnabled = useAppStore((s) => s.researchOverrideEnabled)
  const viewerMode = useAppStore((s) => s.viewerMode)

  const setSelectedPlantId = useAppStore((s) => s.setSelectedPlantId)
  const setSelectedPlanterId = useAppStore((s) => s.setSelectedPlanterId)
  const setResearchOverrideEnabled = useAppStore((s) => s.setResearchOverrideEnabled)
  const setViewerMode = useAppStore((s) => s.setViewerMode)

  const [lastReport, setLastReport] = useState<CompositionReport | null>(null)
  const [arOpen, setArOpen] = useState(false)
  const [arSupport, setArSupport] = useState<XrSupportStatus>({
    supported: false,
    code: 'checking',
    isSecureContext: typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false,
    hasWebXr: typeof navigator !== 'undefined' && Boolean(navigator.xr),
    message: 'Checking WebXR AR support…',
  })

  const emulateParam =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('xr-emulate') === '1'

  useEffect(() => {
    let active = true
    detectImmersiveArSupport().then((status) => {
      if (active) setArSupport(status)
    })
    return () => {
      active = false
    }
  }, [])

  const handleReportChange = useCallback((report: CompositionReport | null) => {
    setLastReport(report)
  }, [])

  if (!catalog) return null

  const selectedPlant =
    catalog.plants.find((p) => p.id === selectedPlantId) ?? catalog.plants[0]
  const selectedPlanter =
    catalog.planters.find((pl) => pl.id === selectedPlanterId) ??
    catalog.planters.find((pl) => pl.id === selectedPlant.defaultPlanterId) ??
    catalog.planters[0]

  const visiblePlanters = getPlantersForPlant(catalog, selectedPlant, {
    allowResearchOverride: researchOverrideEnabled,
  })
  const shareUrl = typeof window !== 'undefined' ? window.location.href : ''

  return (
    <div className="mx-auto w-full max-w-[1380px] px-4 py-4 pb-12 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="h-3 w-3 rounded-full bg-[var(--accent)]" aria-hidden="true" />
          <span className="text-lg font-bold tracking-tight text-[var(--text-strong)]">Hortizi</span>
          <span className="text-sm text-[var(--earth)]">AR Customization</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone="accent">Phase 4 · Multi-Object AR</StatusBadge>
          <StatusBadge>Catalog v{catalog.schemaVersion}</StatusBadge>
        </div>
      </header>

      <main className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_390px]">
        {/* Primary Interactive 3D Studio */}
        <div className="space-y-5 min-w-0">
          <Suspense
            fallback={
              <div className="flex h-[clamp(360px,56svh,600px)] items-center justify-center rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)]">
                Loading 3D studio viewer…
              </div>
            }
          >
            <LazyStudioViewer
              catalog={catalog}
              plant={selectedPlant}
              planter={selectedPlanter}
              isBenchmark={viewerMode === 'benchmark'}
              onToggleBenchmark={() =>
                setViewerMode(viewerMode === 'benchmark' ? 'studio' : 'benchmark')
              }
              onReportChange={handleReportChange}
            />
          </Suspense>

          {/* WebXR AR Entry Card */}
          <section
            aria-label="Immersive WebXR AR launch"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-sm)]"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-[var(--text-strong)]">
                  View in Your Space (Custom WebXR AR)
                </h2>
                {arSupport.supported || emulateParam ? (
                  <StatusBadge tone="accent">
                    {emulateParam && !arSupport.supported ? 'Emulator Ready' : 'AR Ready'}
                  </StatusBadge>
                ) : (
                  <StatusBadge tone="warning">
                    {arSupport.code === 'checking' ? 'Checking…' : '3D Preview Fallback'}
                  </StatusBadge>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text)]">
                {emulateParam && !arSupport.supported
                  ? 'Dev WebXR emulator flag (?xr-emulate=1) is enabled. Physical Android ARCore validation remains required.'
                  : arSupport.message}
              </p>
            </div>
            <button
              type="button"
              disabled={!arSupport.supported && !emulateParam}
              onClick={() => setArOpen(true)}
              className="min-h-[44px] shrink-0 rounded-xl bg-[var(--accent)] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {arSupport.supported || emulateParam ? 'Open AR View' : 'AR Unavailable'}
            </button>
          </section>

          {/* Plant Catalogue Grid */}
          <section aria-labelledby="plants-heading">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="plants-heading" className="text-base font-bold text-[var(--text-strong)]">
                Plants ({catalog.plants.length})
              </h2>
              <span className="text-xs text-[var(--text)]">
                Swap plants independently without resetting camera
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {catalog.plants.map((plant) => (
                <PlantCard
                  key={plant.id}
                  plant={plant}
                  selected={plant.id === selectedPlant.id}
                  onSelect={(id) => {
                    if (viewerMode === 'benchmark') setViewerMode('studio')
                    setSelectedPlantId(id)
                  }}
                />
              ))}
            </div>
          </section>
        </div>

        {/* Controls & Inspector Sidebar */}
        <aside className="space-y-4">
          <section
            className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-sm)]"
            aria-labelledby="planters-heading"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="planters-heading" className="text-base font-bold text-[var(--text-strong)]">
                Planters ({visiblePlanters.length})
              </h2>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--text)]">
                <input
                  type="checkbox"
                  checked={researchOverrideEnabled}
                  onChange={(e) => setResearchOverrideEnabled(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--accent)]"
                />
                Research override
              </label>
            </div>
            <div className="mt-3 space-y-2">
              {visiblePlanters.map((planter) => (
                <PlanterCard
                  key={planter.id}
                  planter={planter}
                  compatibility={checkCompatibility(selectedPlant, planter, {
                    allowResearchOverride: researchOverrideEnabled,
                  })}
                  isDefault={planter.id === selectedPlant.defaultPlanterId}
                  isSelected={planter.id === selectedPlanter.id}
                  onSelect={(id) => {
                    if (viewerMode === 'benchmark') setViewerMode('studio')
                    setSelectedPlanterId(id)
                  }}
                />
              ))}
            </div>
          </section>

          <section
            className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-sm)]"
            aria-labelledby="selected-plant-heading"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2
                  id="selected-plant-heading"
                  className="text-base font-bold text-[var(--text-strong)]"
                >
                  {selectedPlant.name}
                </h2>
                <p className="text-xs text-[var(--earth)]">{selectedPlant.scientificName}</p>
              </div>
              <StatusBadge>{selectedPlant.environmentLabel}</StatusBadge>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text)]">
              {selectedPlant.description}
            </p>

            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-[var(--surface-muted)] p-2">
                <dt className="text-[var(--text)]">Plant file / tris</dt>
                <dd className="font-semibold text-[var(--text-strong)]">
                  {formatMegabytes(selectedPlant.metrics.sizeBytes)} ·{' '}
                  {(selectedPlant.metrics.renderedTris / 1000).toFixed(1)}k
                </dd>
              </div>
              <div className="rounded-lg bg-[var(--surface-muted)] p-2">
                <dt className="text-[var(--text)]">Above-soil H</dt>
                <dd className="font-semibold text-[var(--text-strong)]">
                  {selectedPlant.dimensionsM.aboveSoilHeightM.toFixed(3)} m
                </dd>
              </div>
              <div className="rounded-lg bg-[var(--surface-muted)] p-2">
                <dt className="text-[var(--text)]">Root tuck</dt>
                <dd className="font-semibold text-[var(--text-strong)]">
                  {(selectedPlant.dimensionsM.rootTuckDepthM * 100).toFixed(1)} cm
                </dd>
              </div>
              <div className="rounded-lg bg-[var(--surface-muted)] p-2">
                <dt className="text-[var(--text)]">Total composed H</dt>
                <dd className="font-semibold text-[var(--text-strong)]">
                  {lastReport ? `${lastReport.totalHeightM.toFixed(3)} m` : '—'}
                </dd>
              </div>
            </dl>

            {lastReport && (
              <p className="mt-2.5 text-[11px] text-[var(--earth)]">
                Anchor source: <code>{lastReport.anchorSource}</code> · Floor offset Y:{' '}
                <code>{lastReport.planterFloorOffsetY.toFixed(4)} m</code>
              </p>
            )}

            {selectedPlant.metrics.renderedTris > 100000 && (
              <p className="mt-3 rounded-lg border border-[var(--warning-border)] bg-[var(--warning-bg)] p-2.5 text-xs text-[var(--warning-text)]">
                High-complexity benchmark asset ({selectedPlant.metrics.renderedTris.toLocaleString()}{' '}
                tris). Use <strong>Benchmark</strong> above to measure 3-instance FPS.
              </p>
            )}
          </section>

          <QrHandoff shareUrl={shareUrl} label="Hortizi AR Customization" />
        </aside>
      </main>

      {arOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg)] text-sm font-medium text-[var(--text-strong)]">
              Loading WebXR AR module…
            </div>
          }
        >
          <LazyArExperience
            catalog={catalog}
            plant={selectedPlant}
            planter={selectedPlanter}
            support={arSupport}
            onClose={() => setArOpen(false)}
          />
        </Suspense>
      )}
    </div>
  )
}
