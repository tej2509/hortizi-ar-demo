import { useEffect, useRef, useState } from 'react'
import { checkCompatibility, getPlantersForPlant } from '../../assets/catalog'
import type { PreparedArrangement } from '../../store/usePreparedStore'
import type { AssetCatalog, PlantAsset, PlanterAsset } from '../../types/catalog'
import { hasVerifiedScientificName } from '../../utils/catalogueFilter'
import { prefersReducedMotion } from '../../utils/viewTransition'
import { CopyIcon, EditIcon, TrashIcon } from '../ui/Icons'

/*
 * Row entrance/exit pattern inspired by React Bits `AnimatedList`
 * (https://reactbits.dev/components/animated-list)
 * License: MIT + Commons Clause License Condition v1.0, Copyright (c) 2026 David Haz.
 * Pure finite CSS transitions, zero Hugeicons, zero animation libraries, NO swipe-to-delete.
 */

interface ArrangementCardProps {
  index: number
  entry: PreparedArrangement
  plant: PlantAsset
  planter: PlanterAsset
  catalog: AssetCatalog
  researchOverrideEnabled: boolean
  onEdit: () => void
  onChangePlanter: (planterId: string) => void
  onDuplicate: () => void
  onRemove: () => void
}

export function ArrangementCard({
  index,
  entry,
  plant,
  planter,
  catalog,
  researchOverrideEnabled,
  onEdit,
  onChangePlanter,
  onDuplicate,
  onRemove,
}: ArrangementCardProps) {
  const [exiting, setExiting] = useState(false)
  const exitTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current)
      }
    }
  }, [])

  const isStrictCompat = checkCompatibility(plant, planter).compatible
  const compatiblePlanters = getPlantersForPlant(catalog, plant, {
    allowResearchOverride: researchOverrideEnabled || !isStrictCompat,
  })
  const verifiedTaxonomy = hasVerifiedScientificName(plant)
  const estTotalHeightM = plant.dimensionsM.aboveSoilHeightM + planter.soilHeightM

  const handleRemoveClick = () => {
    if (exiting) return
    if (prefersReducedMotion()) {
      onRemove()
      return
    }
    setExiting(true)
    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = null
      onRemove()
    }, 185)
  }

  return (
    <li
      className={`kota-card rounded-[var(--radius-md)] p-3.5 sm:p-4 ${
        exiting ? 'kota-row-exit' : 'kota-row-enter'
      }`}
    >
      <div className="flex items-start gap-3.5 sm:gap-4">
        {/* Plant + Planter visual pair (uses lightweight .webp thumbnails — ZERO GLB loads) */}
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Open ${plant.name} in 3D viewer`}
          className="group relative h-[76px] w-[76px] shrink-0 overflow-visible rounded-[12px] bg-[#c9cacb] sm:h-[84px] sm:w-[84px]"
        >
          <img
            src={plant.thumbnailUrl}
            alt={plant.name}
            width={84}
            height={84}
            loading="lazy"
            decoding="async"
            className="h-full w-full rounded-[12px] object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
          <span
            title={planter.shortName}
            className="absolute -right-1.5 -bottom-1.5 h-8 w-8 overflow-hidden rounded-full border-2 border-[var(--color-surface)] bg-[#c9cacb] shadow-[var(--shadow-raised-sm)]"
          >
            <img
              src={planter.thumbnailUrl}
              alt=""
              width={32}
              height={32}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-contain"
            />
          </span>
        </button>

        {/* Core identity & pairing selector */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-[11px] font-semibold tracking-[0.06em] text-[var(--color-secondary)] tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h2 className="font-display text-[19px] leading-tight font-medium tracking-[-0.015em] text-[var(--color-text)] sm:text-[21px]">
                  {plant.name}
                </h2>
                {!isStrictCompat && (
                  <span className="rounded-full border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-warning-text)]">
                    Override
                  </span>
                )}
              </div>
              <p
                className={`mt-0.5 text-[12px] text-[var(--color-text-muted)] ${
                  verifiedTaxonomy ? 'font-display italic' : ''
                }`}
              >
                {verifiedTaxonomy ? plant.scientificName : plant.category}
              </p>
            </div>

            <div className="hidden shrink-0 text-right sm:block">
              <p className="font-display text-[16px] font-medium text-[var(--color-text)] tabular-nums">
                ~{estTotalHeightM.toFixed(2)} m
              </p>
              <p className="text-[11px] text-[var(--color-secondary)] tabular-nums">
                {plant.dimensionsM.aboveSoilHeightM.toFixed(2)} m plant
              </p>
            </div>
          </div>

          {/* Inline planter switcher */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <label
              htmlFor={`planter-${entry.id}`}
              className="flex min-w-0 items-center gap-1.5 text-[12px] font-medium text-[var(--color-secondary)]"
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                style={{ backgroundColor: planter.swatch }}
                aria-hidden="true"
              />
              <span className="sr-only">Planter for {plant.name}</span>
              <select
                id={`planter-${entry.id}`}
                value={entry.planterId}
                onChange={(e) => onChangePlanter(e.target.value)}
                className="kota-inset-track min-h-[36px] max-w-full rounded-full px-3.5 text-[12.5px] font-semibold text-[var(--color-text)]"
              >
                {compatiblePlanters.map((pl) => (
                  <option key={pl.id} value={pl.id}>
                    {pl.shortName} ({pl.sizeLabel})
                  </option>
                ))}
              </select>
            </label>

            <span className="text-[11.5px] font-medium text-[var(--color-secondary)] tabular-nums sm:hidden">
              {plant.dimensionsM.aboveSoilHeightM.toFixed(2)} m plant · ~{estTotalHeightM.toFixed(2)} m total
            </span>
          </div>
        </div>
      </div>

      {/* Explicit visible actions (NO swipe-to-delete) */}
      <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5 border-t border-[var(--color-border-subtle)] pt-2.5">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${plant.name} in ${planter.shortName}`}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3.5 text-[12px] font-semibold text-[var(--color-text)] transition-colors hover:border-[var(--color-primary-border)] hover:text-[var(--color-primary)]"
        >
          <EditIcon className="h-3.5 w-3.5" />
          <span>Edit</span>
        </button>

        <button
          type="button"
          onClick={onDuplicate}
          aria-label={`Duplicate ${plant.name} in ${planter.shortName}`}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3.5 text-[12px] font-semibold text-[var(--color-text)] transition-colors hover:border-[var(--color-primary-border)] hover:text-[var(--color-primary)]"
        >
          <CopyIcon className="h-3.5 w-3.5" />
          <span>Duplicate</span>
        </button>

        <button
          type="button"
          onClick={handleRemoveClick}
          disabled={exiting}
          aria-label={`Remove ${plant.name} in ${planter.shortName}`}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3.5 text-[12px] font-semibold text-[var(--color-error)] transition-colors hover:border-[var(--color-error-border)] hover:bg-[var(--color-error-soft)]/55 disabled:opacity-50"
        >
          <TrashIcon className="h-3.5 w-3.5" />
          <span>Remove</span>
        </button>
      </div>
    </li>
  )
}
