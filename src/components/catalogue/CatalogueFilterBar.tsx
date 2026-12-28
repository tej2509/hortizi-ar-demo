import { useLayoutEffect, useRef, useState } from 'react'
import type { CatalogueEnvironmentFilter, FilterOption } from '../../utils/catalogueFilter'

/*
 * Adapted from React Bits `RubberSegment` (https://reactbits.dev/micro/rubber-segment)
 * License: MIT + Commons Clause License Condition v1.0, Copyright (c) 2026 David Haz.
 * Zero-dependency pure CSS spring-easing thumb using strictly verified catalog.json environments.
 */

interface CatalogueFilterBarProps {
  options: FilterOption[]
  value: CatalogueEnvironmentFilter
  onChange: (next: CatalogueEnvironmentFilter) => void
}

export function CatalogueFilterBar({ options, value, onChange }: CatalogueFilterBarProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const btnRefs = useRef<Partial<Record<CatalogueEnvironmentFilter, HTMLButtonElement | null>>>({})
  const prevValueRef = useRef<CatalogueEnvironmentFilter | null>(null)
  const [thumb, setThumb] = useState<{
    left: number
    width: number
    ready: boolean
    animate: boolean
  }>({
    left: 0,
    width: 0,
    ready: false,
    animate: false,
  })

  useLayoutEffect(() => {
    const updateThumb = (allowAnimate: boolean) => {
      const btn = btnRefs.current[value]
      if (!btn || btn.offsetWidth === 0) return
      const nextLeft = btn.offsetLeft
      const nextWidth = btn.offsetWidth
      setThumb((prev) => {
        if (prev.ready && prev.left === nextLeft && prev.width === nextWidth) {
          return prev
        }
        return {
          left: nextLeft,
          width: nextWidth,
          ready: true,
          animate: allowAnimate && prev.ready,
        }
      })
    }

    const valueChanged = prevValueRef.current !== null && prevValueRef.current !== value
    prevValueRef.current = value
    updateThumb(valueChanged)

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => updateThumb(false))
        : null
    if (resizeObserver && trackRef.current) {
      resizeObserver.observe(trackRef.current)
    }
    return () => resizeObserver?.disconnect()
  }, [value, options])

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = options.findIndex((o) => o.value === value)
    if (idx === -1) return

    let nextIdx = -1
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIdx = (idx + 1) % options.length
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIdx = (idx - 1 + options.length) % options.length
    } else if (event.key === 'Home') {
      nextIdx = 0
    } else if (event.key === 'End') {
      nextIdx = options.length - 1
    }

    if (nextIdx !== -1) {
      event.preventDefault()
      const next = options[nextIdx].value
      onChange(next)
      btnRefs.current[next]?.focus()
    }
  }

  return (
    <div
      ref={trackRef}
      role="radiogroup"
      aria-label="Filter plants by placement environment"
      onKeyDown={handleKeyDown}
      className="kota-inset-track relative inline-flex w-full max-w-full items-center overflow-x-auto rounded-full p-1 sm:w-auto"
    >
      <span
        aria-hidden="true"
        className={`${thumb.animate ? 'rubber-thumb' : ''} pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-[var(--color-primary)] shadow-[var(--shadow-pill-active)]`}
        style={{
          width: thumb.width,
          transform: `translateX(${thumb.left}px)`,
          opacity: thumb.ready ? 1 : 0,
        }}
      />

      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            ref={(el) => {
              btnRefs.current[option.value] = el
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={`relative z-10 inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold tracking-[-0.01em] whitespace-nowrap transition-colors sm:flex-none sm:px-4 ${
              active
                ? 'text-[#f8f7f3]'
                : 'text-[var(--color-text)] hover:text-[var(--color-primary)]'
            }`}
          >
            <span>{option.label}</span>
            <span
              className={`text-[11px] font-medium tabular-nums ${
                active ? 'text-[#e9e8e2]/80' : 'text-[var(--color-text-subtle)]'
              }`}
            >
              {option.count}
            </span>
          </button>
        )
      })}
    </div>
  )
}
