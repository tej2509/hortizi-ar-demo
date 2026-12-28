import { formatMegabytes } from '../../assets/catalog'
import type { PlantAsset } from '../../types/catalog'
import { StatusBadge } from '../ui/StatusBadge'

interface PlantCardProps {
  plant: PlantAsset
  selected: boolean
  onSelect: (plantId: string) => void
}

export function PlantCard({ plant, selected, onSelect }: PlantCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(plant.id)}
      aria-pressed={selected}
      className={`group flex flex-col overflow-hidden rounded-[var(--radius-md)] border text-left transition ${
        selected
          ? 'border-[var(--border-strong)] bg-white ring-2 ring-[var(--accent)]/15 shadow-[var(--shadow-md)]'
          : 'border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-sm)] hover:border-[var(--border-strong)]'
      }`}
    >
      <div className="aspect-square w-full overflow-hidden bg-[var(--surface-thumb)]">
        <img
          src={plant.thumbnailUrl}
          alt={plant.name}
          width={256}
          height={256}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.02]"
        />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-[var(--text-strong)]">{plant.name}</h3>
            <p className="truncate text-[11px] text-[var(--earth)]">{plant.scientificName}</p>
          </div>
          <span className="shrink-0 text-xs font-semibold text-[var(--text-strong)]">
            {plant.dimensionsM.aboveSoilHeightM.toFixed(2)} m
          </span>
        </div>

        <div className="mt-auto flex flex-wrap gap-1.5">
          <StatusBadge>{formatMegabytes(plant.metrics.sizeBytes)}</StatusBadge>
          <StatusBadge tone={plant.metrics.renderedTris > 100000 ? 'warning' : 'neutral'}>
            {(plant.metrics.renderedTris / 1000).toFixed(1)}k tris
          </StatusBadge>
          {plant.requiresDraco && <StatusBadge tone="accent">Draco</StatusBadge>}
        </div>
      </div>
    </button>
  )
}
