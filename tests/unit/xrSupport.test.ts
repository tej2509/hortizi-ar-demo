import { describe, expect, it, vi } from 'vitest'
import { classifySessionError, detectImmersiveArSupport } from '../../src/ar/session/xrSupport'

describe('detectImmersiveArSupport', () => {
  it('flags insecure HTTP contexts as unsupported_insecure', async () => {
    const res = await detectImmersiveArSupport({ isSecureContext: false })
    expect(res.supported).toBe(false)
    expect(res.code).toBe('unsupported_insecure')
    expect(res.isSecureContext).toBe(false)
  })

  it('flags missing navigator.xr as unsupported_no_webxr', async () => {
    const res = await detectImmersiveArSupport({ isSecureContext: true, xr: undefined })
    expect(res.supported).toBe(false)
    expect(res.code).toBe('unsupported_no_webxr')
    expect(res.hasWebXr).toBe(false)
  })

  it('returns supported when immersive-ar is supported', async () => {
    const isSessionSupported = vi.fn(async () => true)
    const res = await detectImmersiveArSupport({
      isSecureContext: true,
      xr: { isSessionSupported },
    })
    expect(isSessionSupported).toHaveBeenCalledWith('immersive-ar')
    expect(res.supported).toBe(true)
    expect(res.code).toBe('supported')
  })

  it('returns unsupported_no_ar when immersive-ar is false', async () => {
    const res = await detectImmersiveArSupport({
      isSecureContext: true,
      xr: { isSessionSupported: async () => false },
    })
    expect(res.supported).toBe(false)
    expect(res.code).toBe('unsupported_no_ar')
  })

  it('handles capability query rejections gracefully', async () => {
    const res = await detectImmersiveArSupport({
      isSecureContext: true,
      xr: {
        isSessionSupported: async () => {
          throw new Error('blocked by policy')
        },
      },
    })
    expect(res.supported).toBe(false)
    expect(res.code).toBe('check_error')
    expect(res.message).toContain('blocked by policy')
  })
})

describe('classifySessionError', () => {
  it('classifies permission denial distinctly from unsupported features', () => {
    const denied = classifySessionError(new DOMException('Permission denied', 'NotAllowedError'))
    expect(denied.isPermissionDenied).toBe(true)
    expect(denied.title).toContain('permission denied')

    const unsupported = classifySessionError(new DOMException('hit-test unsupported', 'NotSupportedError'))
    expect(unsupported.isPermissionDenied).toBe(false)
    expect(unsupported.title).toContain('feature unavailable')
  })
})
