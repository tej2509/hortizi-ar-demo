import { LiquidGlassSurface } from './LiquidGlassSurface'

interface ArExitDialogProps {
  placedCount: number
  onKeepViewing: () => void
  onConfirmExit: () => void
}

/**
 * Calm Liquid Glass exit confirmation explaining temporary floor placement vs saved prepared list.
 */
export function ArExitDialog({
  placedCount,
  onKeepViewing,
  onConfirmExit,
}: ArExitDialogProps) {
  return (
    <div
      data-ar-ui="true"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/32 p-5"
    >
      <LiquidGlassSurface
        strong
        className="ar-sheet-enter w-full max-w-sm rounded-[24px] p-5"
      >
        <div role="alertdialog" aria-modal="true" aria-labelledby="ar-exit-title">
          <h2 id="ar-exit-title" className="font-display text-[22px] font-medium text-[#f8f7f3]">
            Exit AR session?
          </h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/80">
            Your {placedCount} placed arrangement{placedCount === 1 ? '' : 's'} on the floor{' '}
            {placedCount === 1 ? 'is' : 'are'} temporary and will clear when you exit. Your prepared
            list stays saved locally.
          </p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={onKeepViewing}
              className="min-h-[46px] flex-1 rounded-full border border-white/24 bg-white/10 text-[13px] font-semibold text-[#f8f7f3] hover:bg-white/18"
            >
              Keep Viewing
            </button>
            <button
              type="button"
              onClick={onConfirmExit}
              className="min-h-[46px] flex-1 rounded-full bg-[#a8322d] text-[13px] font-semibold text-[#f8f7f3] hover:brightness-110"
            >
              Exit AR
            </button>
          </div>
        </div>
      </LiquidGlassSurface>
    </div>
  )
}
