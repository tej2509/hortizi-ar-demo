import { ArrowLeftIcon, MoreVerticalIcon } from '../ui/Icons'
import { LiquidGlassSurface } from './LiquidGlassSurface'

export type ArHeaderTone = 'neutral' | 'ready' | 'active' | 'reposition' | 'locked'

interface ArFloatingHeaderProps {
  statusLabel: string
  placedLabel: string
  tone: ArHeaderTone
  overflowOpen: boolean
  showDiag: boolean
  unlockedCount: number
  lockedCount: number
  onExit: () => void
  onToggleOverflow: () => void
  onToggleDiag: () => void
  onClearUnlocked: () => void
  onCloseOverflow: () => void
}

const DOT_COLOR: Record<ArHeaderTone, string> = {
  neutral: 'bg-white/60',
  ready: 'bg-[#86d27a]',
  active: 'bg-[#b7e2ae]',
  reposition: 'bg-[#e6a43e]',
  locked: 'bg-[#c9b796]',
}

/**
 * Minimal floating top AR toolbar: Exit · concise status pill · overflow menu (⋮).
 * Diagnostics, secondary actions, and telemetry stay tucked inside the overflow menu.
 */
export function ArFloatingHeader({
  statusLabel,
  placedLabel,
  tone,
  overflowOpen,
  showDiag,
  unlockedCount,
  lockedCount,
  onExit,
  onToggleOverflow,
  onToggleDiag,
  onClearUnlocked,
  onCloseOverflow,
}: ArFloatingHeaderProps) {
  return (
    <div className="relative flex items-start justify-between gap-2 pt-[env(safe-area-inset-top,0px)]">
      {/* Left: Exit AR pill */}
      <button
        type="button"
        data-ar-ui="true"
        onClick={onExit}
        aria-label="Exit AR session"
        className="liquid-glass pointer-events-auto inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold active:scale-95"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        <span>Exit</span>
      </button>

      {/* Center: Compact single-pill status readout */}
      <LiquidGlassSurface className="flex min-h-[44px] min-w-0 items-center gap-2 rounded-full px-3.5 py-1.5">
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${DOT_COLOR[tone]}`}
          aria-hidden="true"
        />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[12px] font-semibold text-[#f8f7f3]">{statusLabel}</p>
          <p className="truncate text-[10px] font-medium text-white/75 tabular-nums">
            {placedLabel}
          </p>
        </div>
      </LiquidGlassSurface>

      {/* Right: Overflow menu button */}
      <div data-ar-ui="true" className="pointer-events-auto relative shrink-0">
        <button
          type="button"
          aria-label="AR options and diagnostics"
          aria-expanded={overflowOpen}
          aria-haspopup="menu"
          onClick={onToggleOverflow}
          className="liquid-glass inline-flex h-[44px] w-[44px] items-center justify-center rounded-full active:scale-95"
        >
          <MoreVerticalIcon className="h-[18px] w-[18px]" />
        </button>

        {overflowOpen && (
          <LiquidGlassSurface
            strong
            className="ar-sheet-enter absolute top-[52px] right-0 z-30 w-[228px] rounded-2xl p-2"
          >
            <div role="menu" aria-label="AR options" className="flex flex-col gap-1">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onToggleDiag()
                  onCloseOverflow()
                }}
                className="flex min-h-[42px] w-full items-center justify-between rounded-xl px-3 text-left text-[12.5px] font-semibold text-[#f8f7f3] hover:bg-white/10"
              >
                <span>{showDiag ? 'Hide Diagnostics' : 'Show Diagnostics'}</span>
                <span className="text-[10px] font-medium text-white/60 uppercase">Dev</span>
              </button>

              {unlockedCount > 0 && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onClearUnlocked()
                    onCloseOverflow()
                  }}
                  className="flex min-h-[42px] w-full items-center justify-between rounded-xl px-3 text-left text-[12.5px] font-semibold text-[#f2b3af] hover:bg-white/10"
                >
                  <span>Clear Unlocked ({unlockedCount})</span>
                </button>
              )}

              <div className="mt-1 border-t border-white/15 px-3 pt-2 pb-1 text-[10.5px] leading-snug text-white/70">
                <p>1:1 metric scale · Horizontal plane</p>
                {lockedCount > 0 && (
                  <p className="mt-0.5 text-[#dfd2ba]">
                    {lockedCount} locked item{lockedCount === 1 ? '' : 's'} protected
                  </p>
                )}
              </div>
            </div>
          </LiquidGlassSurface>
        )}
      </div>
    </div>
  )
}
