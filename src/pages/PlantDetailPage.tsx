import { lazy, Suspense, useCallback, useState } from 'react'
import { formatMegabytes, getPlantersForPlant } from '../assets/catalog'
import { PlanterPicker } from '../components/catalogue/PlanterPicker'
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, ChevronDownIcon, PlusIcon } from '../components/ui/Icons'
import { QrHandoff } from '../components/ui/QrHandoff'
import type { CompositionReport } from '../scene/composition'
import { useAppStore } from '../store/useAppStore'
import { usePreparedStore } from '../store/usePreparedStore'
import type { AssetCatalog, PlantAsset } from '../types/catalog'
import { hasVerifiedScientificName } from '../utils/catalogueFilter'
import { buildShareUrl, type AppRoute } from '../utils/routing'
import { HERO_VIEW_TRANSITION_NAME } from '../utils/viewTransition'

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

  const verifiedTaxonomy = hasVerifiedScientificName(plant)
  const shareUrl = buildShareUrl(plant.id, selectedPlanter.id)
  const totalHeightM = lastReport?.totalHeightM ?? null

  const handleAddToArList = () => {
    const entry = addArrangement(catalog, plant.id, selectedPlanter.id, {
      allowResearchOverride: researchOverrideEnabled,
    })
    if (entry) {
      setAddedNotice(`${plant.name} + ${selectedPlanter.shortName}`)
    }
  }

  return (
    <main className="mt-5 pb-24 lg:mt-6 lg:pb-8">
      {/* Back to Catalogue navigation */}
      <button
        type="button"
        onClick={() => onNavigate({ view: 'catalogue' })}
        className="mb-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-2 text-[13px] font-semibold text-[var(--color-secondary)] transition-colors hover:text-[var(--color-primary)]"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        <span>Back to Catalogue</span>
      </button>

      {/* Responsive Split Layout: spacious 3D stage left, editorial details right */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_410px] lg:items-start lg:gap-10 xl:grid-cols-[minmax(0,1fr)_440px]">
        {/* Left: Interactive 3D Stage (sticky on desktop so camera stays visible while scrolling specs) */}
        <div className="min-w-0 lg:sticky lg:top-6">
          <Suspense
            fallback={
              <div
                className="kota-card relative flex h-[clamp(340px,54svh,580px)] w-full items-center justify-center overflow-hidden rounded-[var(--radius-lg)]"
                style={{ background: 'var(--color-plate-bg)' }}
              >
                <div
                  data-detail-hero="true"
                  style={{ viewTransitionName: HERO_VIEW_TRANSITION_NAME }}
                  className="h-full w-full"
                >
                  <img
                    src={plant.thumbnailUrl}
                    alt={plant.name}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div
                  role="status"
                  aria-live="polite"
                  className="pointer-events-none absolute bottom-3.5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/70 bg-[var(--color-surface)]/92 px-3.5 py-1.5 text-[12px] font-semibold text-[var(--color-text)] shadow-[var(--shadow-raised-sm)] whitespace-nowrap"
                >
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-primary)]" />
                  Initializing 3D viewer…
                </div>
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
              heroThumbnailUrl={plant.thumbnailUrl}
              heroThumbnailAlt={plant.name}
            />
          </Suspense>
        </div>

        {/* Right: Calm Botanical Editorial Details & Planter Carousel */}
        <aside className="min-w-0 space-y-6" aria-label={`Details for ${plant.name}`}>
          {/* Plant Identity */}
          <header className="space-y-2">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-[var(--color-secondary)] uppercase">
              {plant.environmentLabel} · {plant.category}
            </p>
            <h1 className="font-display text-[34px] leading-[1.06] font-medium tracking-[-0.025em] text-[var(--color-text)] sm:text-[40px]">
              {plant.name}
            </h1>
            {verifiedTaxonomy && (
              <p className="font-display text-[17px] italic text-[var(--color-text-muted)]">
                {plant.scientificName}
              </p>
            )}
            <p className="pt-1 text-[14.5px] leading-relaxed text-[var(--color-text-muted)]">
              {plant.description}
            </p>
          </header>

          {/* Verified Dimensions Hairline Strip (no heavy boxes) */}
          <dl className="grid grid-cols-3 gap-3 border-y border-[var(--color-border)] py-3.5">
            <div>
              <dt className="text-[11px] font-semibold tracking-[0.06em] text-[var(--color-secondary)] uppercase">
                Plant Height
              </dt>
              <dd className="mt-0.5 font-display text-[20px] font-medium text-[var(--color-text)] tabular-nums">
                {plant.dimensionsM.aboveSoilHeightM.toFixed(2)} m
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold tracking-[0.06em] text-[var(--color-secondary)] uppercase">
                Spread
              </dt>
              <dd className="mt-0.5 font-display text-[20px] font-medium text-[var(--color-text)] tabular-nums">
                {Math.max(plant.dimensionsM.width, plant.dimensionsM.depth).toFixed(2)} m
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold tracking-[0.06em] text-[var(--color-secondary)] uppercase">
                With Planter
              </dt>
              <dd className="mt-0.5 font-display text-[20px] font-medium text-[var(--color-text)] tabular-nums">
                {totalHeightM !== null ? `${totalHeightM.toFixed(2)} m` : '—'}
              </dd>
            </div>
          </dl>

          {/* Compatible Planter Carousel */}
          <PlanterPicker
            plant={plant}
            planters={visiblePlanters}
            selectedPlanterId={selectedPlanter.id}
            researchOverrideEnabled={researchOverrideEnabled}
            onSelect={(id) => {
              if (viewerMode === 'benchmark') setViewerMode('studio')
              onPlanterChange(id)
              setAddedNotice(null)
            }}
            onResetDefault={() => {
              onPlanterChange(plant.defaultPlanterId)
              setAddedNotice(null)
            }}
            onToggleResearchOverride={setResearchOverrideEnabled}
          />

          {/* Active Configuration Summary & Desktop Primary Action */}
          <div className="hidden space-y-3 border-t border-[var(--color-border)] pt-5 lg:block">
            <div className="flex items-center justify-between gap-3 text-[13px]">
              <span className="text-[var(--color-text-muted)]">Selected pairing</span>
              <span className="flex items-center gap-1.5 font-semibold text-[var(--color-text)]">
                <span
                  className="h-2.5 w-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: selectedPlanter.swatch }}
                  aria-hidden="true"
                />
                {plant.name} · {selectedPlanter.shortName}
              </span>
            </div>

            <button
              type="button"
              onClick={handleAddToArList}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[var(--color-primary)] px-6 text-[14.5px] font-semibold text-[#f8f7f3] shadow-[var(--shadow-raised-sm)] transition-colors hover:bg-[var(--color-primary-hover)] active:bg-[var(--color-primary-pressed)]"
            >
              <PlusIcon className="h-4 w-4" />
              <span>Add to AR List</span>
            </button>

            {addedNotice && (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-success-border)] bg-[var(--color-success-soft)] px-3.5 py-2.5 text-[12.5px] text-[var(--color-success)]"
              >
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckIcon className="h-3.5 w-3.5" />
                  Added {addedNotice}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'builder' })}
                  className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:no-underline"
                >
                  <span>My Arrangements ({preparedCount})</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Mobile inline confirmation notice (visible right above details if added) */}
          {addedNotice && (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-success-border)] bg-[var(--color-success-soft)] px-3.5 py-2.5 text-[12.5px] text-[var(--color-success)] lg:hidden"
            >
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CheckIcon className="h-3.5 w-3.5" />
                Added {addedNotice}
              </span>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'builder' })}
                className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
              >
                <span>Open ({preparedCount})</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Collapsible Verified Specifications & Device Link */}
          <details className="group border-t border-[var(--color-border)] pt-4">
            <summary className="flex min-h-[40px] cursor-pointer list-none items-center justify-between gap-2 text-[13px] font-semibold text-[var(--color-text)] marker:hidden">
              <span>Care &amp; 3D Specifications</span>
              <ChevronDownIcon className="details-chevron h-4 w-4 text-[var(--color-secondary)] transition-transform duration-200" />
            </summary>

            <div className="mt-3 space-y-4">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[12.5px]">
                <div>
                  <dt className="text-[var(--color-secondary)]">Light</dt>
                  <dd className="font-medium text-[var(--color-text)]">{plant.light}</dd>
                </div>
                <div>
                  <dt className="text-[var(--color-secondary)]">Size classes</dt>
                  <dd className="font-medium text-[var(--color-text)]">
                    {plant.compatibleSizeClasses.join(', ')}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[var(--color-secondary)]">Planter surface</dt>
                  <dd className="font-medium text-[var(--color-text)]">
                    {selectedPlanter.surfaceDressing}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-secondary)]">Plant anchor Y</dt>
                  <dd className="font-medium text-[var(--color-text)] tabular-nums">
                    {selectedPlanter.anchor.positionM[1].toFixed(3)} m
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-secondary)]">Root tuck depth</dt>
                  <dd className="font-medium text-[var(--color-text)] tabular-nums">
                    {plant.dimensionsM.rootTuckDepthM.toFixed(3)} m
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-secondary)]">Plant GLB</dt>
                  <dd className="font-medium text-[var(--color-text)] tabular-nums">
                    {formatMegabytes(plant.metrics.sizeBytes)} ·{' '}
                    {plant.metrics.renderedTris.toLocaleString()} tris
                    {plant.requiresDraco ? ' · Draco' : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-secondary)]">Planter GLB</dt>
                  <dd className="font-medium text-[var(--color-text)] tabular-nums">
                    {formatMegabytes(selectedPlanter.metrics.sizeBytes)} ·{' '}
                    {selectedPlanter.metrics.renderedTris.toLocaleString()} tris
                    {selectedPlanter.requiresDraco ? ' · Draco' : ''}
                  </dd>
                </div>
              </dl>

              <QrHandoff
                shareUrl={shareUrl}
                label={`${plant.name} in ${selectedPlanter.shortName}`}
              />
            </div>
          </details>
        </aside>
      </div>

      {/* Mobile Sticky Primary Action Bar */}
      <div
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-[var(--color-border)] bg-[var(--color-bg)]/94 px-4 pt-3 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-display text-[15px] font-medium text-[var(--color-text)]">
              {selectedPlanter.shortName}
            </p>
            <p className="text-[11.5px] font-medium text-[var(--color-secondary)] tabular-nums">
              {selectedPlanter.sizeLabel}
              {totalHeightM !== null ? ` · ${totalHeightM.toFixed(2)} m total` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddToArList}
            className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--color-primary)] px-5 text-[13.5px] font-semibold text-[#f8f7f3] shadow-[var(--shadow-raised-sm)] transition-colors hover:bg-[var(--color-primary-hover)] active:bg-[var(--color-primary-pressed)]"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Add to AR List</span>
          </button>
        </div>
      </div>
    </main>
  )
}
