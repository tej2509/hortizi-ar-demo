import type { PlantAsset } from '../../types/catalog'
import { buildRouteHref } from '../../utils/routing'

interface PlantCardProps {
  plant: PlantAsset
  onOpen: (plantId: string) => void
}

/**
 * Restored Hortizi catalogue card matching the baseline AR demo design language.
 * Navigates to the dedicated /plants/:plantId details page.
 */
export function PlantCard({ plant, onOpen }: PlantCardProps) {
  const href = buildRouteHref(
    { view: 'detail', plantId: plant.id, planterId: plant.defaultPlanterId },
    typeof window !== 'undefined' ? window.location.search : '',
  )

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    event.preventDefault()
    onOpen(plant.id)
  }

  return (
    <a
      href={href}
      onClick={handleClick}
      aria-label={`${plant.name}, ${plant.dimensionsM.aboveSoilHeightM.toFixed(2)} meters tall. View 3D model and compatible planters.`}
      className="group flex flex-col overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] text-left no-underline shadow-[var(--shadow-sm)] transition hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)]"
    >
      <div className="aspect-square w-full overflow-hidden bg-[var(--surface-thumb)]">
        <img
          src={plant.thumbnailUrl}
          alt={plant.name}
          width={256}
          height={256}
          loading="eager"
          decoding="async"
          className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.02]"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="truncate text-sm font-bold tracking-tight text-[var(--text-strong)]">
            {plant.name}
          </h2>
          <span className="shrink-0 text-xs font-semibold text-[var(--earth)] whitespace-nowrap">
            {plant.dimensionsM.aboveSoilHeightM.toFixed(2)} m
          </span>
        </div>
        <p className="line-clamp-3 text-xs leading-relaxed text-[var(--text)]">
          {plant.description}
        </p>
      </div>
    </a>
  )
}
