import { useMemo, useState } from 'react'
import { checkCompatibility, formatMegabytes, getPlantersForPlant } from '../assets'
import { PlantCard } from '../components/catalogue/PlantCard'
import { PlanterCard } from '../components/catalogue/PlanterCard'
import { QrHandoff } from '../components/ui/QrHandoff'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useAppStore } from '../store/useAppStore'

export function HomePage() {
  const catalog = useAppStore((s) => s.catalog)
  const researchOverrideEnabled = useAppStore((s) => s.researchOverrideEnabled)
  const setResearchOverrideEnabled = useAppStore((s) => s.setResearchOverrideEnabled)
  const [selectedPlantId, setSelectedPlantId] = useState<string>('areca_palm')

  const totals = useMemo(() => {
    if (!catalog) return null
    const plantBytes = catalog.plants.reduce((sum, p) => sum + p.metrics.sizeBytes, 0)
    const planterBytes = catalog.planters.reduce((sum, p) => sum + p.metrics.sizeBytes, 0)
    const dracoCount =
      catalog.plants.filter((p) => p.requiresDraco).length +
      catalog.planters.filter((p) => p.requiresDraco).length
    return { plantBytes, planterBytes, dracoCount }
  }, [catalog])

  if (!catalog || !totals) return null

  const selectedPlant =
    catalog.plants.find((p) => p.id === selectedPlantId) ?? catalog.plants[0]
  const visiblePlanters = getPlantersForPlant(catalog, selectedPlant, {
    allowResearchOverride: researchOverrideEnabled,
  })
  const shareUrl = typeof window !== 'undefined' ? window.location.href : ''

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-5 pb-12 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="h-3 w-3 rounded-full bg-[var(--accent)]" aria-hidden="true" />
          <span className="text-lg font-bold tracking-tight text-[var(--text-strong)]">Hortizi</span>
          <span className="text-sm text-[var(--earth)]">AR Customization</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone="accent">Phase 1 Foundation</StatusBadge>
          <StatusBadge>Catalog v{catalog.schemaVersion}</StatusBadge>
        </div>
      </header>

      <main className="mt-6 space-y-6">
        <section className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)]">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-strong)] sm:text-3xl">
            Modular Asset &amp; Architecture Foundation
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--text)]">
            Independent TypeScript, React Three Fiber, and WebXR-ready workspace initialized with
            self-hosted Draco decoders and the normalized single-source-of-truth catalogue.
            Interactive 3D rendering begins in Phase 2; WebXR AR placement, multi-object editing,
            and IndexedDB layout persistence follow in Phases 3–7.
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-[var(--radius-sm)] bg-[var(--surface-muted)] p-3">
              <dt className="text-xs font-medium text-[var(--text)]">Plants</dt>
              <dd className="mt-0.5 text-lg font-bold text-[var(--text-strong)]">
                {catalog.plants.length}{' '}
                <span className="text-xs font-normal text-[var(--text)]">
                  ({formatMegabytes(totals.plantBytes)})
                </span>
              </dd>
            </div>
            <div className="rounded-[var(--radius-sm)] bg-[var(--surface-muted)] p-3">
              <dt className="text-xs font-medium text-[var(--text)]">Planters</dt>
              <dd className="mt-0.5 text-lg font-bold text-[var(--text-strong)]">
                {catalog.planters.length}{' '}
                <span className="text-xs font-normal text-[var(--text)]">
                  ({formatMegabytes(totals.planterBytes)})
                </span>
              </dd>
            </div>
            <div className="rounded-[var(--radius-sm)] bg-[var(--surface-muted)] p-3">
              <dt className="text-xs font-medium text-[var(--text)]">Draco Assets</dt>
              <dd className="mt-0.5 text-lg font-bold text-[var(--text-strong)]">
                {totals.dracoCount}{' '}
                <span className="text-xs font-normal text-[var(--text)]">self-hosted</span>
              </dd>
            </div>
            <div className="rounded-[var(--radius-sm)] bg-[var(--surface-muted)] p-3">
              <dt className="text-xs font-medium text-[var(--text)]">Units &amp; IDs</dt>
              <dd className="mt-0.5 text-sm font-bold text-[var(--text-strong)]">
                Meters · <code>snake_case</code>
              </dd>
            </div>
          </dl>
        </section>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section aria-labelledby="plants-heading">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2 id="plants-heading" className="text-lg font-bold text-[var(--text-strong)]">
                Plant Catalogue
              </h2>
              <span className="text-xs text-[var(--text)]">
                Select a plant to inspect compatible planters &amp; metadata
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
              {catalog.plants.map((plant) => (
                <PlantCard
                  key={plant.id}
                  plant={plant}
                  selected={plant.id === selectedPlant.id}
                  onSelect={setSelectedPlantId}
                />
              ))}
            </div>
          </section>

          <aside className="space-y-4">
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
                  <dt className="text-[var(--text)]">ID</dt>
                  <dd className="font-mono font-semibold text-[var(--text-strong)]">
                    {selectedPlant.id}
                  </dd>
                </div>
                <div className="rounded-lg bg-[var(--surface-muted)] p-2">
                  <dt className="text-[var(--text)]">Above-soil height</dt>
                  <dd className="font-semibold text-[var(--text-strong)]">
                    {selectedPlant.dimensionsM.aboveSoilHeightM.toFixed(3)} m
                  </dd>
                </div>
                <div className="rounded-lg bg-[var(--surface-muted)] p-2">
                  <dt className="text-[var(--text)]">Root tuck depth</dt>
                  <dd className="font-semibold text-[var(--text-strong)]">
                    {(selectedPlant.dimensionsM.rootTuckDepthM * 100).toFixed(1)} cm
                  </dd>
                </div>
                <div className="rounded-lg bg-[var(--surface-muted)] p-2">
                  <dt className="text-[var(--text)]">Total mesh height</dt>
                  <dd className="font-semibold text-[var(--text-strong)]">
                    {selectedPlant.dimensionsM.totalMeshHeightM.toFixed(3)} m
                  </dd>
                </div>
              </dl>

              {selectedPlant.metrics.renderedTris > 100000 && (
                <p className="mt-3 rounded-lg border border-[var(--warning-border)] bg-[var(--warning-bg)] p-2.5 text-xs text-[var(--warning-text)]">
                  High-complexity benchmark asset ({selectedPlant.metrics.renderedTris.toLocaleString()}{' '}
                  tris). Tracked for optimization in Phase 8 without altering the source GLB.
                </p>
              )}
            </section>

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
              <div className="mt-3 space-y-2.5">
                {visiblePlanters.map((planter) => (
                  <PlanterCard
                    key={planter.id}
                    planter={planter}
                    compatibility={checkCompatibility(selectedPlant, planter, {
                      allowResearchOverride: researchOverrideEnabled,
                    })}
                    isDefault={planter.id === selectedPlant.defaultPlanterId}
                  />
                ))}
              </div>
            </section>

            <QrHandoff shareUrl={shareUrl} label="Hortizi AR Customization" />
          </aside>
        </div>
      </main>
    </div>
  )
}
