import { LiquidGlassSurface } from './LiquidGlassSurface'

interface ArRotationPanelProps {
  plantName: string
  angleDeg: number
  onStep: (deltaDeg: number) => void
  onChange: (deg: number) => void
  onReset: () => void
  onDone: () => void
}

/**
 * Dedicated Y-axis rotation panel shown ONLY when the user selects Rotate.
 * Opening or closing this panel never mutates the arrangement's orientation.
 */
export function ArRotationPanel({
  plantName,
  angleDeg,
  onStep,
  onChange,
  onReset,
  onDone,
}: ArRotationPanelProps) {
  return (
    <LiquidGlassSurface strong className="ar-sheet-enter w-full rounded-[24px] p-3.5">
      <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[12.5px] font-semibold text-[#f8f7f3]">
            Rotate {plantName}
          </p>
          <p className="text-[11px] text-white/75 tabular-nums">
            World-up Y axis · {angleDeg > 0 ? `+${angleDeg}` : angleDeg}°
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onReset}
            className="min-h-[38px] rounded-full border border-white/20 bg-white/8 px-3 text-[11.5px] font-semibold text-white/90 hover:bg-white/14"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onDone}
            className="min-h-[38px] rounded-full bg-[#3d6b35] px-4 text-[12px] font-semibold text-[#f8f7f3] hover:brightness-110"
          >
            Done
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onStep(-15)}
          aria-label="Rotate left 15 degrees"
          className="min-h-[44px] min-w-[52px] shrink-0 rounded-full border border-white/20 bg-white/10 text-[12.5px] font-semibold text-[#f8f7f3] active:scale-95"
        >
          −15°
        </button>

        <input
          type="range"
          min={-180}
          max={180}
          step={5}
          value={angleDeg}
          aria-label="Rotation angle in degrees"
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-2 min-w-0 flex-1 accent-[#86d27a]"
        />

        <button
          type="button"
          onClick={() => onStep(15)}
          aria-label="Rotate right 15 degrees"
          className="min-h-[44px] min-w-[52px] shrink-0 rounded-full border border-white/20 bg-white/10 text-[12.5px] font-semibold text-[#f8f7f3] active:scale-95"
        >
          +15°
        </button>
      </div>
    </LiquidGlassSurface>
  )
}
