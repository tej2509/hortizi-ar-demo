import type { PlacedArrangement } from '../../store/useArSceneStore'
import {
  CloseIcon,
  LockIcon,
  MoveIcon,
  RotateIcon,
  TrashIcon,
  UnlockIcon,
} from '../ui/Icons'
import { LiquidGlassSurface } from './LiquidGlassSurface'

/*
 * Contextual toolbar inspired by React Bits `BubbleMenu`
 * (https://reactbits.dev/components/bubble-menu)
 * License: MIT + Commons Clause License Condition v1.0, Copyright (c) 2026 David Haz.
 * Pure CSS finite pop-in transitions — ZERO GSAP, ZERO shaders, full keyboard & reduced-motion support.
 */

interface ArContextToolbarProps {
  item: PlacedArrangement
  plantName: string
  planterName: string
  rotationDeg: number
  onMove: () => void
  onOpenRotate: () => void
  onToggleLock: () => void
  onRemove: () => void
  onDeselect: () => void
}

export function ArContextToolbar({
  item,
  plantName,
  planterName,
  rotationDeg,
  onMove,
  onOpenRotate,
  onToggleLock,
  onRemove,
  onDeselect,
}: ArContextToolbarProps) {
  const locked = item.locked

  const pillBase =
    'ar-bubble-pill inline-flex min-h-[54px] flex-1 flex-col items-center justify-center gap-1 rounded-2xl border px-1.5 py-2 text-[10.5px] font-semibold transition-colors active:scale-95 disabled:opacity-38 disabled:cursor-not-allowed'

  return (
    <LiquidGlassSurface strong className="w-full rounded-[24px] p-3">
      {/* Compact active object summary */}
      <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-1.5">
            <p className="truncate font-display text-[17px] font-medium text-[#f8f7f3]">
              {item.label} {plantName}
            </p>
            {locked && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#756550]/75 px-2 py-0.5 text-[10px] font-semibold text-[#f5ebd8]">
                <LockIcon className="h-2.5 w-2.5" />
                Locked
              </span>
            )}
          </div>
          <p className="truncate text-[11px] text-white/75 tabular-nums">
            {planterName} · {rotationDeg}° · 1:1 metric
          </p>
        </div>

        <button
          type="button"
          onClick={onDeselect}
          aria-label="Deselect arrangement"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/90 hover:bg-white/18"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>

      {/* Bubble Menu action pills */}
      <div className="flex items-stretch gap-1.5" role="toolbar" aria-label="Selected arrangement actions">
        <button
          type="button"
          disabled={locked}
          onClick={onMove}
          className={`${pillBase} border-white/22 bg-white/12 text-[#f8f7f3] hover:bg-white/20`}
        >
          <MoveIcon className="h-[17px] w-[17px]" />
          <span>Move</span>
        </button>

        <button
          type="button"
          disabled={locked}
          onClick={onOpenRotate}
          className={`${pillBase} border-white/22 bg-white/12 text-[#f8f7f3] hover:bg-white/20`}
        >
          <RotateIcon className="h-[17px] w-[17px]" />
          <span>Rotate</span>
        </button>

        <button
          type="button"
          onClick={onToggleLock}
          aria-pressed={locked}
          className={`${pillBase} ${
            locked
              ? 'border-[#e6cda0]/85 bg-[#846f53]/90 text-[#fff9ee]'
              : 'border-white/22 bg-white/12 text-[#f8f7f3] hover:bg-white/20'
          }`}
        >
          {locked ? <UnlockIcon className="h-[17px] w-[17px]" /> : <LockIcon className="h-[17px] w-[17px]" />}
          <span>{locked ? 'Unlock' : 'Lock'}</span>
        </button>

        <button
          type="button"
          disabled={locked}
          onClick={onRemove}
          className={`${pillBase} border-[#f2a8a4]/65 bg-[#8f2824]/82 text-[#fff4f3] hover:bg-[#a8322d]`}
        >
          <TrashIcon className="h-[17px] w-[17px]" />
          <span>Remove</span>
        </button>
      </div>
    </LiquidGlassSurface>
  )
}
