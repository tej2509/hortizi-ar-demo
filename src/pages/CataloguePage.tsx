import { PlantCard } from '../components/catalogue/PlantCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import type { AssetCatalog } from '../types/catalog'
import type { AppRoute } from '../utils/routing'

interface CataloguePageProps {
  catalog: AssetCatalog
  preparedCount: number
  onNavigate: (route: AppRoute) => void
}

export function CataloguePage({ catalog, preparedCount, onNavigate }: CataloguePageProps) {
  return (
    <main className="mt-5 space-y-5">
      <section className="flex flex-wrap items-end justify-between gap-3" aria-labelledby="catalog-heading">
        <div className="max-w-xl">
          <h1
            id="catalog-heading"
            className="text-2xl font-bold tracking-tight text-[var(--text-strong)] sm:text-3xl"
          >
            Preview plants in your space
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--text)]">
            Select a plant to inspect it in 3D, pair a compatible planter, and add it to your AR
            arrangement list before launching WebXR AR.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone="accent">Phase 5 · Pre-AR Builder</StatusBadge>
          {preparedCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate({ view: 'builder' })}
              className="min-h-[38px] rounded-full bg-[var(--accent)] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--accent-hover)]"
            >
              Review AR List ({preparedCount}) →
            </button>
          )}
        </div>
      </section>

      <section
        aria-label="Available plants"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
      >
        {catalog.plants.map((plant) => (
          <PlantCard
            key={plant.id}
            plant={plant}
            onOpen={(plantId) =>
              onNavigate({ view: 'detail', plantId, planterId: plant.defaultPlanterId })
            }
          />
        ))}
      </section>
    </main>
  )
}
