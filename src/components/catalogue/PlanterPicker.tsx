import { useCallback, useEffect, useRef, useState } from 'react'
import { checkCompatibility } from '../../assets/catalog'
import type { PlantAsset, PlanterAsset } from '../../types/catalog'
import { getNextCarouselIndex, prefersReducedMotion } from '../../utils/viewTransition'
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from '../ui/Icons'

/*
 * Adapted pattern from React Bits `Carousel` (https://reactbits.dev/components/carousel)
 * License: MIT + Commons Clause License Condition v1.0, Copyright (c) 2026 David Haz.
 * Simplified into a zero-dependency CSS scroll-snap carousel on mobile and calm 2-column
 * grid on desktop — no autoplay, no infinite loop, no animation libraries, no Hugeicons.
 */

interface PlanterPickerProps {
  plant: PlantAsset
  planters: PlanterAsset[]
  selectedPlanterId: string
  researchOverrideEnabled: boolean
  onSelect: (planterId: string) => void
  onResetDefault: () => void
  onToggleResearchOverride: (enabled: boolean) => void
}

export function PlanterPicker({
  plant,
  planters,
  selectedPlanterId,
  researchOverrideEnabled,
  onSelect,
  onResetDefault,
  onToggleResearchOverride,
}: PlanterPickerProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])
  const [canScrollPrev, setCanScrollPrev] = useState(false)
  const [canScrollNext, setCanScrollNext] = useState(planters.length > 1)

  const isDefaultPlanter = selectedPlanterId === plant.defaultPlanterId

  const updateScrollEdges = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    setCanScrollPrev(el.scrollLeft > 4)
    setCanScrollNext(el.scrollLeft < el.scrollWidth - el.clientWidth - 4)
  }, [])

  useEffect(() => {
    updateScrollEdges()
    const el = trackRef.current
    if (!el) return
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateScrollEdges) : null
    ro?.observe(el)
    return () => ro?.disconnect()
  }, [planters.length, updateScrollEdges])

  const scrollTrackBy = (direction: -1 | 1) => {
    const el = trackRef.current
    if (!el) return
    const distance = Math.max(168, Math.round(el.clientWidth * 0.72)) * direction
    el.scrollBy({
      left: distance,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    })
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = planters.findIndex((pl) => pl.id === selectedPlanterId)
    if (currentIndex === -1) return
    const nextIdx = getNextCarouselIndex(currentIndex, event.key, planters.length)
    if (nextIdx === null) return

    event.preventDefault()
    const nextPlanter = planters[nextIdx]
    onSelect(nextPlanter.id)
    const btn = itemRefs.current[nextIdx]
    btn?.focus()
    btn?.scrollIntoView({
      inline: 'nearest',
      block: 'nearest',
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    })
  }

  return (
    <section aria-labelledby="planter-picker-heading" className="space-y-3">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2
            id="planter-picker-heading"
            className="font-display text-[20px] font-medium tracking-[-0.015em] text-[var(--color-text)]"
          >
            Pair a planter
          </h2>
          <span className="text-[12px] font-medium text-[var(--color-secondary)] tabular-nums">
            {planters.length} option{planters.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!isDefaultPlanter && (
            <button
              type="button"
              onClick={onResetDefault}
              className="min-h-[36px] rounded-full px-2.5 text-[12px] font-semibold text-[var(--color-primary)] underline decoration-[var(--color-primary-border)] underline-offset-2 transition-colors hover:decoration-[var(--color-primary)]"
            >
              Reset
            </button>
          )}

          {/* Mobile carousel arrows — hidden on desktop grid */}
          <div className="flex items-center gap-1 lg:hidden" aria-label="Scroll planter options">
            <button
              type="button"
              disabled={!canScrollPrev}
              onClick={() => scrollTrackBy(-1)}
              aria-label="Previous planters"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] shadow-[var(--shadow-raised-sm)] transition-opacity hover:border-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!canScrollNext}
              onClick={() => scrollTrackBy(1)}
              aria-label="Next planters"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] shadow-[var(--shadow-raised-sm)] transition-opacity hover:border-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal scroll-snap carousel on mobile; serene 2-col grid on desktop */}
      <div className="relative">
        <div
          ref={trackRef}
          role="radiogroup"
          aria-label={`Compatible planters for ${plant.name}`}
          onScroll={updateScrollEdges}
          onKeyDown={handleKeyDown}
          className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pt-1 pb-2.5 lg:mx-0 lg:grid lg:grid-cols-2 lg:gap-3 lg:overflow-visible lg:p-0"
        >
          {planters.map((planter, idx) => {
            const isSelected = planter.id === selectedPlanterId
            const isDefault = planter.id === plant.defaultPlanterId
            const compat = checkCompatibility(plant, planter, {
              allowResearchOverride: researchOverrideEnabled,
            })

            return (
              <button
                key={planter.id}
                ref={(el) => {
                  itemRefs.current[idx] = el
                }}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => {
                  onSelect(planter.id)
                  itemRefs.current[idx]?.scrollIntoView({
                    inline: 'nearest',
                    block: 'nearest',
                    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
                  })
                }}
                className={`group flex w-[156px] shrink-0 snap-start flex-col overflow-hidden rounded-[var(--radius-md)] p-2 text-left transition-shadow duration-150 lg:w-auto lg:shrink ${
                  isSelected
                    ? 'bg-[var(--color-surface-elevated)] shadow-[var(--shadow-raised)] ring-2 ring-[var(--color-primary)]'
                    : compat.overridden
                      ? 'bg-[var(--color-warning-bg)]/55 shadow-[var(--shadow-raised-sm)] ring-1 ring-[var(--color-warning-border)] hover:ring-[var(--color-primary-border)]'
                      : 'kota-card hover:shadow-[var(--shadow-raised-hover)]'
                }`}
              >
                <div className="relative aspect-[5/4] w-full overflow-hidden rounded-[9px] bg-[#c9cacb]">
                  <img
                    src={planter.thumbnailUrl}
                    alt={planter.shortName}
                    width={160}
                    height={128}
                    loading="lazy"
                    decoding="async"
                    className="motion-safe-img h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-primary)] text-[#f8f7f3] shadow-sm"
                    >
                      <CheckIcon className="h-3 w-3" />
                    </span>
                  )}
                  {!isSelected && isDefault && (
                    <span className="absolute top-1.5 left-1.5 rounded-full bg-[var(--color-surface)]/92 px-2 py-0.5 text-[10px] font-semibold text-[var(--color-primary)]">
                      Default
                    </span>
                  )}
                  {!isSelected && compat.overridden && (
                    <span className="absolute top-1.5 left-1.5 rounded-full bg-[var(--color-warning-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-warning-text)]">
                      Override
                    </span>
                  )}
                </div>

                <div className="mt-2 flex flex-1 flex-col justify-between gap-1 px-0.5">
                  <div className="flex items-start gap-1.5">
                    <span
                      className="mt-[4px] h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: planter.swatch }}
                      aria-hidden="true"
                    />
                    <span className="text-[12.5px] leading-tight font-semibold text-[var(--color-text)]">
                      {planter.shortName}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pl-4 text-[11px] font-medium text-[var(--color-secondary)]">
                    <span>{planter.sizeLabel}</span>
                    <span className="text-[10.5px] font-semibold text-[var(--color-text-muted)]">
                      {planter.sizeClass}
                    </span>
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Subtle right-edge scroll cue on mobile when more planters remain */}
        {canScrollNext && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1 right-0 bottom-2.5 w-8 bg-gradient-to-l from-[var(--color-bg)] to-transparent lg:hidden"
          />
        )}
      </div>

      {/* Research compatibility override toggle */}
      <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-[12px] font-medium text-[var(--color-text-muted)] select-none">
        <input
          type="checkbox"
          checked={researchOverrideEnabled}
          onChange={(e) => onToggleResearchOverride(e.target.checked)}
          className="h-4 w-4 rounded border-[var(--color-border)] accent-[var(--color-primary)]"
        />
        <span>Show all planters (research compatibility override)</span>
      </label>
    </section>
  )
}
