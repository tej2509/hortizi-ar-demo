import { afterEach, describe, expect, it, vi } from 'vitest'
import { getNextCarouselIndex, runWithViewTransition } from '../../src/utils/viewTransition'

describe('getNextCarouselIndex (non-infinite planter carousel)', () => {
  it('clamps ArrowLeft/ArrowRight cleanly without wrapping around', () => {
    expect(getNextCarouselIndex(0, 'ArrowLeft', 4)).toBe(0)
    expect(getNextCarouselIndex(0, 'ArrowRight', 4)).toBe(1)
    expect(getNextCarouselIndex(3, 'ArrowRight', 4)).toBe(3)
    expect(getNextCarouselIndex(2, 'ArrowLeft', 4)).toBe(1)
  })

  it('supports Home/End and ignores unrelated keys', () => {
    expect(getNextCarouselIndex(2, 'Home', 4)).toBe(0)
    expect(getNextCarouselIndex(1, 'End', 4)).toBe(3)
    expect(getNextCarouselIndex(1, 'Enter', 4)).toBeNull()
    expect(getNextCarouselIndex(0, 'ArrowRight', 0)).toBeNull()
  })
})

describe('runWithViewTransition', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('falls back synchronously and invokes onFallback when View Transitions API is unavailable', () => {
    let ran = false
    let fallbackCalled = false
    const usedNative = runWithViewTransition(
      () => {
        ran = true
      },
      {
        onFallback: () => {
          fallbackCalled = true
        },
      },
    )

    expect(usedNative).toBe(false)
    expect(ran).toBe(true)
    expect(fallbackCalled).toBe(true)
  })

  it('skips native transition when skip=true or prefers-reduced-motion matches', () => {
    const startViewTransition = vi.fn((cb: () => void) => {
      cb()
      return { finished: Promise.resolve() }
    })
    vi.stubGlobal('document', { startViewTransition })
    vi.stubGlobal('window', {
      matchMedia: vi.fn(() => ({ matches: true })),
    })

    let ran = false
    const usedNative = runWithViewTransition(() => {
      ran = true
    })

    expect(usedNative).toBe(false)
    expect(ran).toBe(true)
    expect(startViewTransition).not.toHaveBeenCalled()
  })

  it('uses native document.startViewTransition when supported and motion is permitted', () => {
    const startViewTransition = vi.fn((cb: () => void) => {
      cb()
      return { finished: Promise.resolve() }
    })
    vi.stubGlobal('document', { startViewTransition })
    vi.stubGlobal('window', {
      matchMedia: vi.fn(() => ({ matches: false })),
    })

    let ran = false
    const usedNative = runWithViewTransition(() => {
      ran = true
    })

    expect(usedNative).toBe(true)
    expect(ran).toBe(true)
    expect(startViewTransition).toHaveBeenCalledTimes(1)
  })

  it('swallows benign AbortError rejections on ready, updateCallbackDone, and finished', async () => {
    const abort = () => Promise.reject(new DOMException('Transition was skipped', 'AbortError'))
    const startViewTransition = vi.fn((cb: () => void) => {
      cb()
      return {
        ready: abort(),
        updateCallbackDone: abort(),
        finished: abort(),
      }
    })
    vi.stubGlobal('document', { startViewTransition })
    vi.stubGlobal('window', {
      matchMedia: vi.fn(() => ({ matches: false })),
    })

    expect(() => runWithViewTransition(() => {})).not.toThrow()
    // Allow microtasks to drain cleanly without triggering unhandledRejection
    await Promise.resolve()
    await Promise.resolve()
  })
})
