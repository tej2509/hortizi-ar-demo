import type { AppRoute } from '../../utils/routing'
import { buildRouteHref } from '../../utils/routing'
import { LeafMark } from './Icons'
import { PillNavigation } from './PillNavigation'

interface HortiziHeaderProps {
  route: AppRoute
  preparedCount: number
  onNavigate: (route: AppRoute) => void
}

export function HortiziHeader({ route, preparedCount, onNavigate }: HortiziHeaderProps) {
  const search = typeof window !== 'undefined' ? window.location.search : ''

  const handleHomeClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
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
    onNavigate({ view: 'catalogue' })
  }

  return (
    <header
      className="flex items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] pb-4"
      style={{ viewTransitionName: 'hortizi-header' }}
    >
      <a
        href={buildRouteHref({ view: 'catalogue' }, search)}
        onClick={handleHomeClick}
        aria-label="Hortizi — Botanical AR Studio home"
        className="group inline-flex min-h-[44px] min-w-0 items-center gap-2.5 no-underline"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-[#f8f7f3] shadow-[var(--shadow-raised-sm)] transition-transform duration-200 group-hover:scale-[1.04] sm:h-9 sm:w-9">
          <LeafMark className="h-[16px] w-[16px] sm:h-[18px] sm:w-[18px]" />
        </span>
        <span className="flex min-w-0 flex-col leading-none">
          <span className="font-display text-[20px] font-medium tracking-[-0.02em] text-[var(--color-text)] sm:text-[24px]">
            Hortizi
          </span>
          <span className="mt-0.5 hidden text-[11px] font-medium tracking-[0.06em] text-[var(--color-secondary)] uppercase sm:block">
            Botanical AR Studio
          </span>
        </span>
      </a>

      <PillNavigation route={route} preparedCount={preparedCount} onNavigate={onNavigate} />
    </header>
  )
}
