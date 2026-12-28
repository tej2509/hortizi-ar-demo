interface StatusBadgeProps {
  tone?: 'neutral' | 'accent' | 'warning' | 'error' | 'bougainvillea'
  children: React.ReactNode
}

export function StatusBadge({ tone = 'neutral', children }: StatusBadgeProps) {
  const toneClass =
    tone === 'accent'
      ? 'bg-[var(--color-success-soft)] text-[var(--color-success)] border-[var(--color-success-border)]'
      : tone === 'bougainvillea'
        ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)] border-[var(--color-accent-border)]'
        : tone === 'error'
          ? 'bg-[var(--color-error-soft)] text-[var(--color-error)] border-[var(--color-error-border)]'
          : tone === 'warning'
            ? 'bg-[var(--color-warning-bg)] text-[var(--color-warning-text)] border-[var(--color-warning-border)]'
            : 'bg-[var(--color-surface-recessed)] text-[var(--color-text)] border-[var(--color-border)]'

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap ${toneClass}`}
    >
      {children}
    </span>
  )
}
