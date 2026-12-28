import { useLayoutEffect, useRef, useState } from 'react'
import type { AppRoute } from '../../utils/routing'
import { buildRouteHref } from '../../utils/routing'

/*
 * Adapted from React Bits `PillNav` (https://reactbits.dev/components/pill-nav)
 * License: MIT + Commons Clause License Condition v1.0, Copyright (c) 2026 David Haz.
 * Simplified into a zero-dependency CSS sliding pill indicator for Hortizi's Kota Stone palette.
 */

interface PillNavigationProps {
  route: AppRoute
  preparedCount: number
  onNavigate: (route: AppRoute) => void
}

type NavKey = 'catalogue' | 'builder'

export function PillNavigation({ route, preparedCount, onNavigate }: PillNavigationProps) {
  const activeKey: NavKey = route.view === 'builder' ? 'builder' : 'catalogue'
  const trackRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Record<NavKey, HTMLAnchorElement | null>>({
    catalogue: null,
    builder: null,
  })
  const prevKeyRef = useRef<NavKey | null>(null)
  const [thumb, setThumb] = useState<{
    left: number
    width: number
    ready: boolean
    animate: boolean
  }>({
    left: 0,
    width: 0,
    ready: false,
    animate: false,
  })

  useLayoutEffect(() => {
    const updateThumb = (allowAnimate: boolean) => {
      const el = itemRefs.current[activeKey]
      if (!el || el.offsetWidth === 0) return
      const nextLeft = el.offsetLeft
      const nextWidth = el.offsetWidth
      setThumb((prev) => {
        if (prev.ready && prev.left === nextLeft && prev.width === nextWidth) {
          return prev
        }
        return {
          left: nextLeft,
          width: nextWidth,
          ready: true,
          animate: allowAnimate && prev.ready,
        }
      })
    }

    const keyChanged = prevKeyRef.current !== null && prevKeyRef.current !== activeKey
    prevKeyRef.current = activeKey
    updateThumb(keyChanged)

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => updateThumb(false))
        : null
    if (resizeObserver && trackRef.current) {
      resizeObserver.observe(trackRef.current)
    }
    return () => resizeObserver?.disconnect()
  }, [activeKey, preparedCount])

  const search = typeof window !== 'undefined' ? window.location.search : ''

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    target: AppRoute,
  ) => {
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
    onNavigate(target)
  }

  return (
    <nav aria-label="Main navigation" className="shrink-0">
      <div
        ref={trackRef}
        className="kota-inset-track relative inline-flex items-center gap-0.5 rounded-full p-1"
      >
        <span
          aria-hidden="true"
          className={`${thumb.animate ? 'rubber-thumb' : ''} pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-[var(--color-primary)] shadow-[var(--shadow-pill-active)]`}
          style={{
            width: thumb.width,
            transform: `translateX(${thumb.left}px)`,
            opacity: thumb.ready ? 1 : 0,
          }}
        />

        <a
          ref={(el) => {
            itemRefs.current.catalogue = el
          }}
          href={buildRouteHref({ view: 'catalogue' }, search)}
          onClick={(e) => handleLinkClick(e, { view: 'catalogue' })}
          aria-current={route.view === 'catalogue' ? 'page' : undefined}
          className={`relative z-10 inline-flex min-h-[38px] items-center rounded-full px-3 text-[12px] font-semibold tracking-[-0.01em] whitespace-nowrap no-underline transition-colors sm:min-h-[40px] sm:px-4 sm:text-[13px] ${
            activeKey === 'catalogue'
              ? thumb.ready
                ? 'text-[#f8f7f3]'
                : 'bg-[var(--color-primary)] text-[#f8f7f3] shadow-[var(--shadow-pill-active)]'
              : 'text-[var(--color-text)] hover:text-[var(--color-primary)]'
          }`}
        >
          Catalogue
        </a>

        <a
          ref={(el) => {
            itemRefs.current.builder = el
          }}
          href={buildRouteHref({ view: 'builder' }, search)}
          onClick={(e) => handleLinkClick(e, { view: 'builder' })}
          aria-current={route.view === 'builder' ? 'page' : undefined}
          className={`relative z-10 inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold tracking-[-0.01em] whitespace-nowrap no-underline transition-colors sm:min-h-[40px] sm:px-4 sm:text-[13px] ${
            activeKey === 'builder'
              ? thumb.ready
                ? 'text-[#f8f7f3]'
                : 'bg-[var(--color-primary)] text-[#f8f7f3] shadow-[var(--shadow-pill-active)]'
              : 'text-[var(--color-text)] hover:text-[var(--color-primary)]'
          }`}
        >
          <span className="hidden sm:inline">My Arrangements</span>
          <span className="sm:hidden">Arrangements</span>
          <span
            aria-label={`${preparedCount} prepared`}
            className={`inline-flex h-[19px] min-w-[19px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums transition-colors sm:h-[20px] sm:min-w-[20px] ${
              activeKey === 'builder'
                ? 'bg-white/20 text-[#f8f7f3]'
                : preparedCount > 0
                  ? 'bg-[var(--color-accent)] text-[#f8f7f3]'
                  : 'bg-[var(--color-surface)]/80 text-[var(--color-text-muted)]'
            }`}
          >
            {preparedCount}
          </span>
        </a>
      </div>
    </nav>
  )
}
