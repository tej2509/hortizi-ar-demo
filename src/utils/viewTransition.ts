import { flushSync } from 'react-dom'

type StartViewTransitionFn = (callback: () => void) => {
  ready?: Promise<void>
  updateCallbackDone?: Promise<void>
  finished?: Promise<void>
}

interface ViewTransitionHost {
  startViewTransition?: StartViewTransitionFn
}

export const HERO_VIEW_TRANSITION_NAME = 'hortizi-plant-hero'

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function supportsViewTransitions(): boolean {
  if (typeof document === 'undefined') return false
  return typeof (document as unknown as ViewTransitionHost).startViewTransition === 'function'
}

/**
 * Runs a state transition through the native View Transitions API when available
 * and motion is permitted; otherwise executes immediately so the CSS fade fallback takes over.
 */
export function runWithViewTransition(
  update: () => void,
  options?: { skip?: boolean; onFallback?: () => void },
): boolean {
  if (options?.skip || prefersReducedMotion() || !supportsViewTransitions()) {
    update()
    options?.onFallback?.()
    return false
  }

  try {
    const doc = document as unknown as ViewTransitionHost
    const transition = doc.startViewTransition!(() => {
      flushSync(update)
    })
    // Chromium rejects ready, updateCallbackDone, AND finished on benign skipped transitions
    transition?.ready?.catch(() => {})
    transition?.updateCallbackDone?.catch(() => {})
    transition?.finished?.catch(() => {})
    return true
  } catch {
    update()
    options?.onFallback?.()
    return false
  }
}

/**
 * Pure circular-safe (clamped, non-infinite) index helper for keyboard
 * navigation inside the PlanterPicker carousel.
 */
export function getNextCarouselIndex(
  currentIndex: number,
  key: string,
  count: number,
): number | null {
  if (count <= 0) return null
  if (key === 'ArrowRight' || key === 'ArrowDown') {
    return Math.min(count - 1, currentIndex + 1)
  }
  if (key === 'ArrowLeft' || key === 'ArrowUp') {
    return Math.max(0, currentIndex - 1)
  }
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return null
}
