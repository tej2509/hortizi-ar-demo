interface StatusBadgeProps {
  tone?: 'neutral' | 'accent' | 'warning'
  children: React.ReactNode
}

export function StatusBadge({ tone = 'neutral', children }: StatusBadgeProps) {
  const toneClass =
    tone === 'accent'
      ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--ready-border)]'
      : tone === 'warning'
        ? 'bg-[var(--warning-bg)] text-[var(--warning-text)] border-[var(--warning-border)]'
        : 'bg-[var(--surface-muted)] text-[var(--text-strong)] border-[var(--border)]'

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap ${toneClass}`}
    >
      {children}
    </span>
  )
}
