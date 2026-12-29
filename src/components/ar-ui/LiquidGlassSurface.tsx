import type { ReactNode } from 'react'

interface LiquidGlassSurfaceProps {
  children: ReactNode
  strong?: boolean
  className?: string
}

/**
 * Lightweight CSS-only Liquid Glass surface container for WebXR DOM Overlay controls.
 * Always stamps `data-ar-ui="true"` so capture-phase `beforexrselect` blocks XR placement.
 */
export function LiquidGlassSurface({
  children,
  strong = false,
  className = '',
}: LiquidGlassSurfaceProps) {
  return (
    <div
      data-ar-ui="true"
      className={`${strong ? 'liquid-glass-strong' : 'liquid-glass'} pointer-events-auto ${className}`}
    >
      {children}
    </div>
  )
}
