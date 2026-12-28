import { lazy, Suspense, useCallback, useState } from 'react'
import { checkCompatibility, getPlantersForPlant } from '../assets/catalog'
import { PlanterCard } from '../components/catalogue/PlanterCard'
import { QrHandoff } from '../components/ui/QrHandoff'
import { StatusBadge } from '../components/ui/StatusBadge'
import type { CompositionReport } from '../scene/composition'
import { useAppStore } from '../store/useAppStore'
import { usePreparedStore } from '../store/usePreparedStore'
import type { AssetCatalog, PlantAsset } from '../types/catalog'
import { buildShareUrl, type AppRoute } from '../utils/routing'

const LazyStudioViewer = lazy(() =>
  import('../components/viewer/StudioViewer').then((m) => ({ default: m.StudioViewer })),
)

interface PlantDetailPageProps {
  catalog: AssetCatalog
  plant: PlantAsset
  selectedPlanterId: string
  onPlanterChange: (planterId: string) => void
  onNavigate: (route: AppRoute) => void
}

export function PlantDetailPage({
  catalog,
  plant,
  selectedPlanterId,
  onPlanterChange,
  onNavigate,
}: PlantDetailPageProps) {
  const researchOverrideEnabled = useAppStore((s) => s.researchOverrideEnabled)
  const setResearchOverrideEnabled = useAppStore((s) => s.setResearchOverrideEnabled)
  const viewerMode = useAppStore((s) => s.viewerMode)
  const setViewerMode = useAppStore((s) => s.setViewerMode)

  const addArrangement = usePreparedStore((s) => s.addArrangement)
  const preparedCount = usePreparedStore((s) => s.arrangements.length)

  const [lastReport, setLastReport] = useState<CompositionReport | null>(null)
  const [addedNotice, setAddedNotice] = useState<string | null>(null)

  const handleReportChange = useCallback((report: CompositionReport | null) => {
    setLastReport(report)
  }, [])

  const visiblePlanters = getPlantersForPlant(catalog, plant, {
    allowResearchOverride: researchOverrideEnabled,
  })
  const selectedPlanter =
    catalog.planters.find((pl) => pl.id === selectedPlanterId) ??
    catalog.planters.find((pl) => pl.id === plant.defaultPlanterId) ??
    catalog.planters[0]

  const isDefaultPlanter = selectedPlanter.id === plant.defaultPlanterId
  const shareUrl = buildShareUrl(plant.id, selectedPlanter.id)

  const handleAddToArList = () => {
    const entry = addArrangement(catalog, plant.id, selectedPlanter.id, {
      allowResearchOverride: researchOverrideEnabled,
    })
    if (entry) {
      setAddedNotice(`Added ${plant.name} + ${selectedPlanter.shortName} to your AR list.`)
    }
  }

  return (
    <main className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_390px]">
      {/* Left: Interactive 3D Preview (reuses Phase 2 R3F StudioViewer) */}
      <div className="min-w-0">
        <Suspense
          fallback={
            <div className="flex h-[clamp(360px,56svh,600px)] items-center justify-center rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)]">
              Loading 3D studio preview…
            </div>
          }
        >
          <LazyStudioViewer
            catalog={catalog}
            plant={plant}
            planter={selectedPlanter}
            isBenchmark={viewerMode === 'benchmark'}
            onToggleBenchmark={() =>
              setViewerMode(viewerMode === 'benchmark' ? 'studio' : 'benchmark')
            }
            onReportChange={handleReportChange}
          />
        </Suspense>
      </div>

      {/* Right: Details, Compatible Planter Picker, Add to AR List & QR */}
      <aside className="space-y-4">
        <section
          className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-sm)]"
          aria-label={`Details for ${plant.name}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[var(--text-strong)]">
                {plant.name}
              </h1>
              <p className="text-xs text-[var(--earth)]">{plant.scientificName}</p>
            </div>
            <StatusBadge>{plant.environmentLabel}</StatusBadge>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-[var(--text)]">{plant.description}</p>

          <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-[var(--surface-muted)] p-2">
              <dt className="text-[var(--text)]">Plant height</dt>
              <dd className="font-semibold text-[var(--text-strong)]">
                {plant.dimensionsM.aboveSoilHeightM.toFixed(2)} m
              </dd>
            </div>
            <div className="rounded-lg bg-[var(--surface-muted)] p-2">
              <dt className="text-[var(--text)]">Total with planter</dt>
              <dd className="font-semibold text-[var(--text-strong)]">
                {lastReport ? `${lastReport.totalHeightM.toFixed(2)} m` : '—'}
              </dd>
            </div>
          </dl>

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleAddToArList}
              className="min-h-[46px] w-full rounded-xl bg-[var(--accent)] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--accent-hover)]"
            >
              Add to AR List
            </button>

            {addedNotice && (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ready-border)] bg-[var(--ready-bg)] px-3 py-2 text-xs text-[var(--ready-text)]"
              >
                <span>{addedNotice}</span>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'builder' })}
                  className="font-bold underline hover:no-underline"
                >
                  Open AR List ({preparedCount})
                </button>
              </div>
            )}
          </div>
        </section>

        <section
          className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-sm)]"
          aria-labelledby="planter-picker-heading"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="planter-picker-heading" className="text-base font-bold text-[var(--text-strong)]">
              Compatible Planters
            </h2>
            <div className="flex items-center gap-2">
              {!isDefaultPlanter && (
                <button
                  type="button"
                  onClick={() => onPlanterChange(plant.defaultPlanterId)}
                  className="text-[11px] font-semibold text-[var(--accent)] underline hover:no-underline"
                >
                  Reset
                </button>
              )}
              <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[var(--text)]">
                <input
                  type="checkbox"
                  checked={researchOverrideEnabled}
                  onChange={(e) => setResearchOverrideEnabled(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--accent)]"
                />
                Override
              </label>
            </div>
          </div>

          <div className="mt-3 space-y-2">
            {visiblePlanters.map((planter) => (
              <PlanterCard
                key={planter.id}
                planter={planter}
                compatibility={checkCompatibility(plant, planter, {
                  allowResearchOverride: researchOverrideEnabled,
                })}
                isDefault={planter.id === plant.defaultPlanterId}
                isSelected={planter.id === selectedPlanter.id}
                onSelect={(id) => {
                  if (viewerMode === 'benchmark') setViewerMode('studio')
                  onPlanterChange(id)
                  setAddedNotice(null)
                }}
              />
            ))}
          </div>
        </section>

        <QrHandoff shareUrl={shareUrl} label={`${plant.name} in ${selectedPlanter.shortName}`} />
      </aside>
    </main>
  )
}
