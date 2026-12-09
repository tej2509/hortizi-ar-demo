import '@google/model-viewer'
import { useEffect, useRef, useState } from 'react'

// Production order: WebXR first, Scene Viewer second, Quick Look for iOS.
// Append ?ar=scene-viewer to the page URL to isolate Scene Viewer on a device.
const AR_MODES_DEFAULT = 'webxr scene-viewer quick-look'
const AR_MODES_ALLOWED = new Set(['webxr', 'scene-viewer', 'quick-look'])

function getArModes() {
  if (typeof window === 'undefined') return AR_MODES_DEFAULT
  const override = new URLSearchParams(window.location.search).get('ar')
  const modes = (override ?? '').split(/[\s,]+/).filter((m) => AR_MODES_ALLOWED.has(m))
  return modes.length > 0 ? modes.join(' ') : AR_MODES_DEFAULT
}

// Documented Scene Viewer intent (package com.google.ar.core). Used as a plain <a href>, so the
// browser handles it natively inside the tap gesture, independent of model-viewer's async click.
function buildSceneViewerIntent(modelUrl, title) {
  const pageUrl = window.location.href.split('#')[0]
  const params = new URLSearchParams({
    file: modelUrl,
    mode: 'ar_preferred',
    title,
    link: pageUrl,
    disable_occlusion: 'true',
  })
  return (
    `intent://arvr.google.com/scene-viewer/1.0?${params.toString()}` +
    `#Intent;scheme=https;package=com.google.ar.core;action=android.intent.action.VIEW;` +
    `S.browser_fallback_url=${encodeURIComponent(pageUrl)};end;`
  )
}

export function PlantViewer({ plant }) {
  const viewerRef = useRef(null)
  const [loadState, setLoadState] = useState('loading')
  const [progress, setProgress] = useState(0)
  const [arAvailable, setArAvailable] = useState(null)
  const [arStatus, setArStatus] = useState('not-presenting')

  // Resolve to an absolute URL so external viewers (e.g. Android Scene Viewer) receive a full origin-qualified model URL.
  const resolvedModelUrl =
    typeof window !== 'undefined'
      ? new URL(plant.modelUrl.replace(/^\//, ''), new URL(import.meta.env.BASE_URL, window.location.origin)).href
      : plant.modelUrl

  const arModes = getArModes()
  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
  const sceneViewerHref =
    isAndroid && typeof window !== 'undefined' ? buildSceneViewerIntent(resolvedModelUrl, plant.name) : null

  useEffect(() => {
    const el = viewerRef.current
    if (!el) return

    let cancelled = false
    let observer = null
    let fallbackTimer = null

    setLoadState('loading')
    setProgress(0)
    setArAvailable(null)
    setArStatus('not-presenting')

    const syncArAvailability = () => {
      if (!cancelled && typeof el.canActivateAR === 'boolean') {
        setArAvailable(el.canActivateAR)
      }
    }

    const handleProgress = (event) => {
      const ratio = event?.detail?.totalProgress ?? 0
      setProgress(Math.round(ratio * 100))
    }

    const handleLoad = () => {
      setLoadState('loaded')
      setProgress(100)
      syncArAvailability()
    }

    const handleError = () => {
      setLoadState('error')
      syncArAvailability()
    }

    const handleArStatus = (event) => {
      const nextStatus = event?.detail?.status ?? 'not-presenting'
      setArStatus(nextStatus)
      syncArAvailability()
    }

    el.addEventListener('progress', handleProgress)
    el.addEventListener('load', handleLoad)
    el.addEventListener('error', handleError)
    el.addEventListener('ar-status', handleArStatus)

    const waitForArSelection = async () => {
      await customElements.whenDefined('model-viewer')
      if (cancelled) return

      if (el.updateComplete) {
        await el.updateComplete
      }
      if (cancelled) return

      const arButtonContainer = el.shadowRoot?.querySelector('.ar-button')
      if (arButtonContainer) {
        observer = new MutationObserver(() => {
          queueMicrotask(syncArAvailability)
        })
        observer.observe(arButtonContainer, {
          attributes: true,
          attributeFilter: ['class'],
        })
      }

      // Mirror model-viewer's async checks in $selectARMode() before reading canActivateAR.
      const pendingChecks = []
      if (typeof navigator !== 'undefined') {
        if (typeof navigator.xr?.isSessionSupported === 'function') {
          pendingChecks.push(navigator.xr.isSessionSupported('immersive-ar').catch(() => false))
        }
        if (typeof navigator.userAgentData?.getHighEntropyValues === 'function') {
          pendingChecks.push(navigator.userAgentData.getHighEntropyValues(['formFactor']).catch(() => null))
        }
      }

      if (pendingChecks.length > 0) {
        await Promise.all(pendingChecks)
      }

      await Promise.resolve()
      syncArAvailability()
    }

    waitForArSelection()
    fallbackTimer = setTimeout(syncArAvailability, 300)

    return () => {
      cancelled = true
      if (observer) observer.disconnect()
      if (fallbackTimer) clearTimeout(fallbackTimer)
      el.removeEventListener('progress', handleProgress)
      el.removeEventListener('load', handleLoad)
      el.removeEventListener('error', handleError)
      el.removeEventListener('ar-status', handleArStatus)
    }
  }, [plant.id])

  const handleResetView = () => {
    const el = viewerRef.current
    if (!el) return
    el.cameraOrbit = 'auto auto auto'
    el.fieldOfView = 'auto'
    if (typeof el.jumpCameraToGoal === 'function') {
      el.jumpCameraToGoal()
    }
  }

  return (
    <section className="viewer-panel" aria-label={`3D and AR viewer for ${plant.name}`}>
      <div className="viewer-header">
        <div>
          <span className="viewer-kicker">{plant.category}</span>
          <h2 className="viewer-title">{plant.name}</h2>
          <p className="viewer-subtitle">
            {plant.scientificName} · <code>{plant.fileName}</code>
          </p>
        </div>

        <button
          type="button"
          className="reset-view-btn"
          onClick={handleResetView}
          disabled={loadState !== 'loaded'}
        >
          Reset View
        </button>
      </div>

      <div className="viewer-stage">
        <model-viewer
          key={plant.id}
          ref={viewerRef}
          src={resolvedModelUrl}
          alt={`3D model of ${plant.name}`}
          camera-controls={true}
          touch-action="pan-y"
          loading="eager"
          reveal="auto"
          ar={true}
          ar-modes={arModes}
          ar-placement="floor"
          shadow-intensity="1"
          environment-image="neutral"
          interaction-prompt="auto"
          className="plant-model-viewer"
        >
          <div slot="progress-bar" className="mv-slot-hidden" aria-hidden="true" />
          <button slot="ar-button" className="ar-launch-btn" type="button">
            <span className="ar-icon" aria-hidden="true">
              AR
            </span>
            View on Your Floor
          </button>
        </model-viewer>

        {loadState === 'loading' && (
          <div className="viewer-overlay" role="status" aria-live="polite">
            <div className="loader-card">
              <div className="loader-spinner" aria-hidden="true" />
              <p className="loader-label">Loading 3D plant model…</p>
              <div className="loader-bar-track" aria-hidden="true">
                <div className="loader-bar-fill" style={{ width: `${Math.max(progress, 8)}%` }} />
              </div>
              <span className="loader-percent">{progress}%</span>
            </div>
          </div>
        )}

        {loadState === 'error' && (
          <div className="viewer-overlay viewer-overlay-error" role="alert">
            <div className="loader-card">
              <p className="loader-label">Unable to load {plant.fileName}</p>
              <p className="loader-sublabel">
                Check that the GLB file is present in <code>public/models/</code> and reload the page.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="viewer-footer">
        <div className="viewer-hints">
          <span>Drag to rotate</span>
          <span>Scroll or pinch to zoom</span>
          <span>Floor AR placement</span>
        </div>

        {sceneViewerHref && (
          <a className="ar-direct-link" href={sceneViewerHref}>
            AR not opening? Launch Google Scene Viewer directly
          </a>
        )}

        {arStatus === 'failed' && (
          <div className="ar-notice ar-notice-warning" role="status">
            AR session could not start on this device or browser. Verify camera permissions or open this page in Chrome
            on Android (WebXR / Scene Viewer) or Safari on iOS (Quick Look).
          </div>
        )}

        {arStatus !== 'failed' && arAvailable === false && (
          <div className="ar-notice" role="status">
            <strong>AR is unavailable on this browser or device.</strong> Interactive 3D rotation and zoom are active
            above. To place this plant on your floor in AR, open this page on a supported mobile browser (Chrome on
            Android for WebXR / Scene Viewer, or Safari on iOS for Quick Look).
          </div>
        )}

        {arStatus !== 'failed' && arAvailable === true && (
          <div className="ar-notice ar-notice-ready" role="status">
            AR is supported on this device. Tap <strong>View on Your Floor</strong> inside the 3D viewer to launch floor
            placement.
          </div>
        )}
      </div>
    </section>
  )
}
