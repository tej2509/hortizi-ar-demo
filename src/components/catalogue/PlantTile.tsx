import { useCallback, useRef } from 'react'
import type { PlantAsset } from '../../types/catalog'
import { hasVerifiedScientificName } from '../../utils/catalogueFilter'
import { buildRouteHref } from '../../utils/routing'
import { HERO_VIEW_TRANSITION_NAME } from '../../utils/viewTransition'

/*
 * Spotlight hover sheen adapted from React Bits `SpotlightCard`
 * (https://reactbits.dev/components/spotlight-card)
 * License: MIT + Commons Clause License Condition v1.0, Copyright (c) 2026 David Haz.
 * Updates CSS custom properties directly on desktop fine pointers only (zero React re-renders, zero RAF).
 */

interface PlantTileProps {
  plant: PlantAsset
  onOpen: (plantId: string) => void
  /** Load first-fold images eagerly; defer below-fold thumbnails. */
  priority?: boolean
  /** True for at most one card matching the last-visited/active plant for View Transitions morphing. */
  isHeroTarget?: boolean
}

export function PlantTile({
  plant,
  onOpen,
  priority = false,
  isHeroTarget = false,
}: PlantTileProps) {
  const tileRef = useRef<HTMLAnchorElement>(null)
  const plateRef = useRef<HTMLDivElement>(null)
  const verifiedTaxonomy = hasVerifiedScientificName(plant)
  const compactEnv =
    plant.environment === 'indoor_outdoor'
      ? plant.environmentLabel.includes('Outdoor')
        ? 'Indoor / Outdoor'
        : 'Indoor / Patio'
      : 'Indoor'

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
    // Assign the transition name strictly to this clicked tile before snapshot capture
    document
      .querySelectorAll<HTMLElement>(`[data-hero-plate="true"]`)
      .forEach((node) => {
        node.style.viewTransitionName = ''
      })
    if (plateRef.current) {
      plateRef.current.style.viewTransitionName = HERO_VIEW_TRANSITION_NAME
    }
    onOpen(plant.id)
  }

  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType !== 'mouse') return
    const el = tileRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--spot-x', `${Math.round(event.clientX - rect.left)}px`)
    el.style.setProperty('--spot-y', `${Math.round(event.clientY - rect.top)}px`)
  }, [])

  return (
    <a
      ref={tileRef}
      href={href}
      onClick={handleClick}
      onPointerMove={handlePointerMove}
      aria-label={`${plant.name}${verifiedTaxonomy ? `, ${plant.scientificName}` : ''}, ${plant.dimensionsM.aboveSoilHeightM.toFixed(2)} meters tall, ${compactEnv}. View 3D model and compatible planters.`}
      className="kota-card spotlight-tile group flex h-full flex-col overflow-hidden rounded-[var(--radius-md)] text-left no-underline"
    >
      {/* Botanical specimen plate framing the square thumbnail without clipping fronds */}
      <div className="p-2 pb-0 sm:p-2.5 sm:pb-0">
        <div
          ref={plateRef}
          data-hero-plate="true"
          style={isHeroTarget ? { viewTransitionName: HERO_VIEW_TRANSITION_NAME } : undefined}
          className="relative aspect-square w-full overflow-hidden rounded-[10px] bg-[var(--color-plate-bg)]"
        >
          <img
            src={plant.thumbnailUrl}
            alt={plant.name}
            width={256}
            height={256}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            className="motion-safe-img h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[10px] shadow-[inset_0_0_0_1px_rgba(28,31,26,0.06)]"
          />
        </div>
      </div>

      {/* Editorial caption block — restrained, no clamped blurbs */}
      <div className="flex flex-1 flex-col justify-between gap-2 px-3 pt-2.5 pb-3 sm:px-3.5 sm:pt-3 sm:pb-3.5">
        <div>
          <h2 className="font-display text-[17px] leading-[1.2] font-medium tracking-[-0.015em] text-[var(--color-text)] sm:text-[18.5px]">
            {plant.name}
          </h2>
          <p
            className={`mt-0.5 text-[12.5px] leading-snug text-[var(--color-text-muted)] ${
              verifiedTaxonomy ? 'font-display italic' : ''
            }`}
          >
            {verifiedTaxonomy ? plant.scientificName : plant.category}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-2 text-[11.5px] font-medium text-[var(--color-secondary)]">
          <span className="truncate">{compactEnv}</span>
          <span className="shrink-0 font-semibold text-[var(--color-primary)] tabular-nums">
            {plant.dimensionsM.aboveSoilHeightM.toFixed(2)} m
          </span>
        </div>
      </div>
    </a>
  )
}
