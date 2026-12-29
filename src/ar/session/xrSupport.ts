export type XrSupportCode =
  | 'checking'
  | 'supported'
  | 'unsupported_insecure'
  | 'unsupported_no_webxr'
  | 'unsupported_no_ar'
  | 'check_error'

export interface XrSupportStatus {
  supported: boolean
  code: XrSupportCode
  isSecureContext: boolean
  hasWebXr: boolean
  message: string
}

export interface XrSupportEnv {
  isSecureContext?: boolean
  xr?: {
    isSessionSupported?: (mode: XRSessionMode) => Promise<boolean>
  }
}

/**
 * Pure WebXR immersive-ar feature detection (never relies solely on user-agent sniffing).
 */
export async function detectImmersiveArSupport(env?: XrSupportEnv): Promise<XrSupportStatus> {
  const isSecureContext =
    env?.isSecureContext ??
    (typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false)

  if (!isSecureContext) {
    return {
      supported: false,
      code: 'unsupported_insecure',
      isSecureContext: false,
      hasWebXr: false,
      message:
        'WebXR AR requires a secure HTTPS connection (or localhost). Open this page over HTTPS on a compatible Android device.',
    }
  }

  const xr = env
    ? env.xr
    : typeof navigator !== 'undefined'
      ? navigator.xr
      : undefined

  if (!xr || typeof xr.isSessionSupported !== 'function') {
    return {
      supported: false,
      code: 'unsupported_no_webxr',
      isSecureContext: true,
      hasWebXr: false,
      message:
        'This browser does not expose the WebXR Device API. On iOS Safari, immersive WebXR AR is unavailable — use the interactive 3D preview instead.',
    }
  }

  try {
    const supported = await xr.isSessionSupported('immersive-ar')
    if (supported) {
      return {
        supported: true,
        code: 'supported',
        isSecureContext: true,
        hasWebXr: true,
        message: 'Immersive WebXR AR is supported on this browser and device.',
      }
    }
    return {
      supported: false,
      code: 'unsupported_no_ar',
      isSecureContext: true,
      hasWebXr: true,
      message:
        'WebXR is present, but immersive AR is not supported here. Verify Chrome on an ARCore-compatible Android device with Google Play Services for AR.',
    }
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Unknown capability query error'
    return {
      supported: false,
      code: 'check_error',
      isSecureContext: true,
      hasWebXr: true,
      message: `Could not verify AR capability (${detail}). The 3D preview remains available.`,
    }
  }
}

export function classifySessionError(err: unknown): {
  title: string
  message: string
  isPermissionDenied: boolean
} {
  const raw = err instanceof Error ? `${err.name}: ${err.message}` : String(err)
  const lower = raw.toLowerCase()

  if (lower.includes('notallowed') || lower.includes('permission') || lower.includes('denied')) {
    return {
      title: 'Camera / AR permission denied',
      message:
        'Allow camera access in your browser site settings and tap Start AR again to scan your floor.',
      isPermissionDenied: true,
    }
  }

  if (lower.includes('notsupported') || lower.includes('feature')) {
    return {
      title: 'Required AR feature unavailable',
      message:
        'This browser or device could not enable WebXR hit-testing for floor placement. Ensure Google Play Services for AR is installed and updated.',
      isPermissionDenied: false,
    }
  }

  if (lower.includes('security')) {
    return {
      title: 'Secure context required',
      message: 'Immersive WebXR AR requires HTTPS (or localhost for development).',
      isPermissionDenied: false,
    }
  }

  return {
    title: 'AR session could not start',
    message: raw || 'An unexpected error occurred while initializing the AR session.',
    isPermissionDenied: false,
  }
}
