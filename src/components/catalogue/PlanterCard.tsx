import { formatMegabytes } from '../../assets/catalog'
import type { CompatibilityResult, PlanterAsset } from '../../types/catalog'
import { StatusBadge } from '../ui/StatusBadge'

interface PlanterCardProps {
  planter: PlanterAsset
  compatibility: CompatibilityResult
  isDefault: boolean
  isSelected: boolean
  onSelect: (planterId: string) => void
}

export function PlanterCard({
  planter,
  compatibility,
  isDefault,
  isSelected,
  onSelect,
}: PlanterCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(planter.id)}
      aria-pressed={isSelected}
      className={`flex w-full items-center gap-3 rounded-[var(--radius-md)] border p-2.5 text-left transition ${
        isSelected
          ? 'border-[var(--border-strong)] bg-white ring-2 ring-[var(--accent)]/15 shadow-[var(--shadow-md)]'
          : compatibility.overridden
            ? 'border-[var(--warning-border)] bg-[var(--warning-bg)]/50 hover:border-[var(--border-strong)]'
            : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
      }`}
    >
      <img
        src={planter.thumbnailUrl}
        alt={planter.shortName}
        width={56}
        height={56}
        loading="lazy"
        decoding="async"
        className="h-14 w-14 shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface-thumb)] object-cover"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
            style={{ backgroundColor: planter.swatch }}
            aria-hidden="true"
          />
          <h3 className="truncate text-sm font-bold text-[var(--text-strong)]">
            {planter.shortName}
          </h3>
        </div>
        <p className="mt-0.5 text-xs text-[var(--text)]">
          {planter.sizeLabel} · anchor Y = <code>{planter.anchor.positionM[1].toFixed(3)} m</code>
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1">
          <StatusBadge>{planter.sizeClass}</StatusBadge>
          <StatusBadge>{formatMegabytes(planter.metrics.sizeBytes)}</StatusBadge>
          {isDefault && <StatusBadge tone="accent">Default</StatusBadge>}
          {planter.requiresDraco && <StatusBadge tone="accent">Draco</StatusBadge>}
          {compatibility.overridden && <StatusBadge tone="warning">Override</StatusBadge>}
        </div>
      </div>
    </button>
  )
}
