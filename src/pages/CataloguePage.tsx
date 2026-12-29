import { useMemo, useState } from 'react'
import { CatalogueFilterBar } from '../components/catalogue/CatalogueFilterBar'
import { PlantTile } from '../components/catalogue/PlantTile'
import { SearchField } from '../components/catalogue/SearchField'
import { ArrowRightIcon } from '../components/ui/Icons'
import type { AssetCatalog } from '../types/catalog'
import {
  filterPlants,
  getEnvironmentFilterOptions,
  type CatalogueEnvironmentFilter,
} from '../utils/catalogueFilter'
import type { AppRoute } from '../utils/routing'

interface CataloguePageProps {
  catalog: AssetCatalog
  preparedCount: number
  heroPlantId?: string | null
  onNavigate: (route: AppRoute) => void
}

export function CataloguePage({
  catalog,
  preparedCount,
  heroPlantId,
  onNavigate,
}: CataloguePageProps) {
  const [environmentFilter, setEnvironmentFilter] = useState<CatalogueEnvironmentFilter>('all')
  const [query, setQuery] = useState('')

  const filterOptions = useMemo(
    () => getEnvironmentFilterOptions(catalog.plants),
    [catalog.plants],
  )

  const filteredPlants = useMemo(
    () => filterPlants(catalog.plants, { environment: environmentFilter, query }),
    [catalog.plants, environmentFilter, query],
  )

  const hasActiveFilters = environmentFilter !== 'all' || query.trim().length > 0

  return (
    <main className="mt-6 space-y-6 sm:mt-8 sm:space-y-8">
      {/* Editorial Intro */}
      <section
        className="flex flex-wrap items-end justify-between gap-4"
        aria-labelledby="catalog-heading"
      >
        <div className="max-w-xl">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-[var(--color-secondary)] uppercase">
            Specimen Index · {catalog.plants.length} Plants
          </p>
          <h1
            id="catalog-heading"
            className="font-display mt-1.5 text-[32px] leading-[1.08] font-medium tracking-[-0.025em] text-[var(--color-text)] sm:text-[42px]"
          >
            Preview plants in your space
          </h1>
          <p className="mt-2.5 max-w-[52ch] text-[14.5px] leading-relaxed text-[var(--color-text-muted)]">
            Inspect botanical specimens in 3D, pair a compatible planter, and prepare your
            arrangements before stepping into AR.
          </p>
        </div>

        {preparedCount > 0 && (
          <button
            type="button"
            onClick={() => onNavigate({ view: 'builder' })}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--color-primary)] px-5 text-[13px] font-semibold text-[#f8f7f3] shadow-[var(--shadow-raised-sm)] transition-colors hover:bg-[var(--color-primary-hover)] active:bg-[var(--color-primary-pressed)]"
          >
            <span>
              Review {preparedCount} arrangement{preparedCount === 1 ? '' : 's'}
            </span>
            <ArrowRightIcon className="h-4 w-4" />
          </button>
        )}
      </section>

      {/* Filter & Search Bar */}
      <section
        aria-label="Filter and search plants"
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <CatalogueFilterBar
          options={filterOptions}
          value={environmentFilter}
          onChange={setEnvironmentFilter}
        />
        <SearchField
          value={query}
          onChange={setQuery}
          totalCount={catalog.plants.length}
          visibleCount={filteredPlants.length}
        />
      </section>

      {/* Botanical Collection Grid */}
      {filteredPlants.length === 0 ? (
        <section
          role="status"
          aria-live="polite"
          className="kota-card rounded-[var(--radius-lg)] px-6 py-12 text-center"
        >
          <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
            No matching specimens
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-[13.5px] text-[var(--color-text-muted)]">
            Try clearing your search or switching the environment filter to browse all{' '}
            {catalog.plants.length} plants.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setEnvironmentFilter('all')
                setQuery('')
              }}
              className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-[var(--color-primary)] px-5 text-[13px] font-semibold text-[#f8f7f3] shadow-[var(--shadow-raised-sm)] transition-colors hover:bg-[var(--color-primary-hover)]"
            >
              Reset filters
            </button>
          )}
        </section>
      ) : (
        <section
          aria-label="Available plants"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5 xl:gap-5"
        >
          {filteredPlants.map((plant, idx) => (
            <PlantTile
              key={plant.id}
              plant={plant}
              priority={idx < 5}
              isHeroTarget={heroPlantId === plant.id}
              onOpen={(plantId) =>
                onNavigate({ view: 'detail', plantId, planterId: plant.defaultPlanterId })
              }
            />
          ))}
        </section>
      )}
    </main>
  )
}
