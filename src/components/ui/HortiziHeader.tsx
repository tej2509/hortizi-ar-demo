import type { AppRoute } from '../../utils/routing'

interface HortiziHeaderProps {
  route: AppRoute
  preparedCount: number
  onNavigate: (route: AppRoute) => void
}

export function HortiziHeader({ route, preparedCount, onNavigate }: HortiziHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3.5">
      <div className="flex min-w-0 items-center gap-2.5">
        {route.view !== 'catalogue' ? (
          <button
            type="button"
            onClick={() => onNavigate({ view: 'catalogue' })}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--text-strong)] shadow-[var(--shadow-sm)] transition hover:border-[var(--border-strong)] hover:bg-[var(--accent-soft)]"
          >
            <span aria-hidden="true">←</span>
            <span>Catalogue</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate({ view: 'catalogue' })}
            className="inline-flex items-center gap-2 text-left"
            aria-label="Hortizi home"
          >
            <span className="h-3 w-3 rounded-full bg-[var(--accent)]" aria-hidden="true" />
            <span className="text-lg font-bold tracking-tight text-[var(--text-strong)]">
              Hortizi
            </span>
          </button>
        )}
        {route.view === 'catalogue' && (
          <span className="hidden text-xs font-medium text-[var(--earth)] sm:inline">
            Plant Catalogue &amp; AR Studio
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => onNavigate({ view: 'builder' })}
        className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 text-xs font-bold shadow-[var(--shadow-sm)] transition ${
          route.view === 'builder'
            ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
            : preparedCount > 0
              ? 'border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white'
              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-strong)] hover:border-[var(--border-strong)]'
        }`}
      >
        <span>AR List</span>
        <span
          className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
            route.view === 'builder'
              ? 'bg-white/20 text-white'
              : preparedCount > 0
                ? 'bg-[var(--accent)] text-white'
                : 'bg-[var(--surface-muted)] text-[var(--text-strong)]'
          }`}
        >
          {preparedCount}
        </span>
      </button>
    </header>
  )
}
