import { useCallback, useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../../utils/viewTransition'

/*
 * Adapted from React Bits `HoldButton` (https://reactbits.dev/micro/hold-button)
 * License: MIT + Commons Clause License Condition v1.0, Copyright (c) 2026 David Haz.
 * Uses pure CSS GPU scaleX fill (zero RAF loop) plus an accessible tap/click
 * Confirm / Cancel alternative for screen-reader and reduced-motion users.
 */

interface HoldButtonProps {
  label: string
  holdLabel?: string
  durationMs?: number
  onConfirm: () => void
  className?: string
}

export function HoldButton({
  label,
  holdLabel = 'Keep holding…',
  durationMs = 650,
  onConfirm,
  className = '',
}: HoldButtonProps) {
  const [holding, setHolding] = useState(false)
  const [showTapConfirm, setShowTapConfirm] = useState(false)
  const timerRef = useRef<number | null>(null)
  const didCompleteRef = useRef(false)
  const holdStartedAtRef = useRef<number>(0)

  const clearHoldTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  useEffect(() => clearHoldTimer, [clearHoldTimer])

  const startHold = useCallback(() => {
    if (showTapConfirm) return
    didCompleteRef.current = false
    if (prefersReducedMotion()) {
      setShowTapConfirm(true)
      return
    }
    holdStartedAtRef.current = Date.now()
    setHolding(true)
    clearHoldTimer()
    timerRef.current = window.setTimeout(() => {
      didCompleteRef.current = true
      setHolding(false)
      timerRef.current = null
      onConfirm()
    }, durationMs)
  }, [clearHoldTimer, durationMs, onConfirm, showTapConfirm])

  const cancelHold = useCallback(() => {
    const elapsed = Date.now() - holdStartedAtRef.current
    clearHoldTimer()
    setHolding(false)
    // A brief click/tap opens the accessible explicit confirmation alternative
    if (!didCompleteRef.current && elapsed > 0 && elapsed < 260) {
      setShowTapConfirm(true)
    }
    holdStartedAtRef.current = 0
  }, [clearHoldTimer])

  if (showTapConfirm) {
    return (
      <div
        role="group"
        aria-label="Confirm clearing all prepared arrangements"
        className="inline-flex items-center gap-1.5"
      >
        <button
          type="button"
          onClick={() => {
            setShowTapConfirm(false)
            onConfirm()
          }}
          className="inline-flex min-h-[40px] items-center rounded-full bg-[var(--color-error)] px-4 text-[12.5px] font-semibold text-[#f8f7f3] shadow-[var(--shadow-raised-sm)] transition-opacity hover:opacity-92"
        >
          Confirm clear
        </button>
        <button
          type="button"
          onClick={() => setShowTapConfirm(false)}
          className="inline-flex min-h-[40px] items-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-[12.5px] font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
        >
          Cancel
        </button>
      </div>
    )
  }

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return
        startHold()
      }}
      onPointerUp={cancelHold}
      onPointerLeave={() => {
        if (holding) {
          clearHoldTimer()
          setHolding(false)
          holdStartedAtRef.current = 0
        }
      }}
      onPointerCancel={() => {
        clearHoldTimer()
        setHolding(false)
        holdStartedAtRef.current = 0
      }}
      onClick={() => {
        // Fallback for assistive tech / programmatic click without pointerdown
        if (didCompleteRef.current) {
          didCompleteRef.current = false
          return
        }
        if (holdStartedAtRef.current === 0 && !holding) {
          setShowTapConfirm(true)
        }
      }}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault()
          setShowTapConfirm(true)
        }
      }}
      aria-label={`${label}. Hold briefly to clear immediately, or tap once for confirm and cancel options.`}
      className={`relative inline-flex min-h-[40px] items-center overflow-hidden rounded-full border border-[var(--color-error-border)] bg-[var(--color-surface)] px-4 text-[12.5px] font-semibold text-[var(--color-error)] shadow-[var(--shadow-raised-sm)] select-none touch-none transition-colors hover:bg-[var(--color-error-soft)]/60 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`hold-fill pointer-events-none absolute inset-0 origin-left bg-[var(--color-error-soft)] ${
          holding ? 'is-holding' : ''
        }`}
        style={{ transitionDuration: holding ? `${durationMs}ms` : '140ms' }}
      />
      <span className="relative z-10">{holding ? holdLabel : label}</span>
    </button>
  )
}
