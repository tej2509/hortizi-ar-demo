import { formatMegabytes } from '../../assets'
import type { CompatibilityResult, PlanterAsset } from '../../types/catalog'
import { StatusBadge } from '../ui/StatusBadge'

interface PlanterCardProps {
  planter: PlanterAsset
  compatibility: CompatibilityResult
  isDefault: boolean
}

export function PlanterCard({ planter, compatibility, isDefault }: PlanterCardProps) {
  return (
    <article
      className={`flex items-center gap-3 rounded-[var(--radius-md)] border p-3 ${
        compatibility.overridden
          ? 'border-[var(--warning-border)] bg-[var(--warning-bg)]/50'
          : 'border-[var(--border)] bg-[var(--surface)]'
      }`}
    >
      <img
        src={planter.thumbnailUrl}
        alt={planter.shortName}
        width={64}
        height={64}
        loading="lazy"
        decoding="async"
        className="h-16 w-16 shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface-thumb)] object-cover"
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
        <div className="mt-2 flex flex-wrap gap-1.5">
          <StatusBadge>{planter.sizeClass}</StatusBadge>
          <StatusBadge>{formatMegabytes(planter.metrics.sizeBytes)}</StatusBadge>
          {isDefault && <StatusBadge tone="accent">Default</StatusBadge>}
          {planter.requiresDraco && <StatusBadge tone="accent">Draco</StatusBadge>}
          {compatibility.overridden && <StatusBadge tone="warning">Override</StatusBadge>}
        </div>
      </div>
    </article>
  )
}
