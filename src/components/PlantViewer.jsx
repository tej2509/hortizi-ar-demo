import '@google/model-viewer'
import { useEffect, useRef, useState } from 'react'
import { getActivePlantAsset } from '../data/plants'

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

function buildAbsoluteModelUrl(relativePath, assetTag, retryCount = 0) {
  if (typeof window === 'undefined') return relativePath
  const url = new URL(relativePath.replace(/^\//, ''), new URL(import.meta.env.BASE_URL, window.location.origin))
  if (assetTag) {
    url.searchParams.set('v', assetTag)
  }
  if (retryCount > 0) {
    url.searchParams.set('retry', String(retryCount))
  }
  return url.href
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

function detectMobileDevice() {
  if (typeof navigator === 'undefined') return false
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
}

// Module-scoped retry counts keyed by comboId so counts survive catalogue <-> detail navigation.
const sessionRetryCounts = {}

export function PlantViewer({ plant, selectedPlanterId }) {
  const viewerRef = useRef(null)
  const arSlotButtonRef = useRef(null)
  const [loadState, setLoadState] = useState('loading')
  const [loadedModelUrl, setLoadedModelUrl] = useState(null)
  const [progress, setProgress] = useState(0)
  const [arAvailable, setArAvailable] = useState(null)
  const [arStatus, setArStatus] = useState('not-presenting')
  const [arLaunchError, setArLaunchError] = useState(null)
  // Session-scoped retry counts keyed by comboId; never reset on switch, unmount, or load success.
  const [retryCountsByCombo, setRetryCountsByCombo] = useState(() => ({ ...sessionRetryCounts }))

  const activeAsset = getActivePlantAsset(plant, selectedPlanterId)
  const comboId = activeAsset.comboId
  const retryNonce = retryCountsByCombo[comboId] ?? 0
  const resolvedModelUrl = buildAbsoluteModelUrl(activeAsset.modelUrl, activeAsset.assetTag, retryNonce)
  const isModelReady = loadState === 'loaded' && loadedModelUrl === resolvedModelUrl

  const arModes = getArModes()
  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
  const isMobile = detectMobileDevice()
  const arTitle = activeAsset.planter ? `${plant.name} — ${activeAsset.planter.name}` : plant.name
  const sceneViewerHref =
    isAndroid && isModelReady && typeof window !== 'undefined'
      ? buildSceneViewerIntent(resolvedModelUrl, arTitle)
      : null

  useEffect(() => {
    const el = viewerRef.current
    if (!el) return

    let cancelled = false
    let observer = null
    let fallbackTimer = null

    setLoadState('loading')
    setLoadedModelUrl(null)
    setProgress(0)
    setArAvailable(null)
    setArStatus('not-presenting')
    setArLaunchError(null)

    const syncArAvailability = () => {
      if (!cancelled && typeof el.canActivateAR === 'boolean') {
        setArAvailable(el.canActivateAR)
      }
    }

    const handleProgress = (event) => {
      if (cancelled) return
      const ratio = event?.detail?.totalProgress ?? 0
      setProgress(Math.round(ratio * 100))
    }

    const handleLoad = () => {
      if (cancelled) return
      // Prevent stale model load events from unlocking AR for a different selection.
      if (el.getAttribute('src') !== resolvedModelUrl && el.src !== resolvedModelUrl) {
        return
      }
      setLoadState('loaded')
      setLoadedModelUrl(resolvedModelUrl)
      setProgress(100)
      syncArAvailability()
    }

    const handleError = () => {
      if (cancelled) return
      setLoadState('error')
      setLoadedModelUrl(null)
      syncArAvailability()
    }

    const handleArStatus = (event) => {
      if (cancelled) return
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
    fallbackTimer = setTimeout(syncArAvailability, 350)

    return () => {
      cancelled = true
      if (observer) observer.disconnect()
      if (fallbackTimer) clearTimeout(fallbackTimer)
      el.removeEventListener('progress', handleProgress)
      el.removeEventListener('load', handleLoad)
      el.removeEventListener('error', handleError)
      el.removeEventListener('ar-status', handleArStatus)
    }
  }, [resolvedModelUrl, retryNonce])

  const handleResetView = () => {
    const el = viewerRef.current
    if (!el) return
    el.cameraOrbit = 'auto auto auto'
    el.fieldOfView = 'auto'
    if (typeof el.jumpCameraToGoal === 'function') {
      el.jumpCameraToGoal()
    }
  }

  const handleRetryModel = () => {
    const nextRetry = (sessionRetryCounts[comboId] ?? 0) + 1
    sessionRetryCounts[comboId] = nextRetry
    setLoadState('loading')
    setLoadedModelUrl(null)
    setProgress(0)
    setRetryCountsByCombo((prev) => ({
      ...prev,
      [comboId]: Math.max((prev[comboId] ?? 0) + 1, nextRetry),
    }))
  }

  const handleArLaunch = async (event) => {
    const el = viewerRef.current
    if (!el || !isModelReady) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    const activeSrc = el.src || el.getAttribute('src')
    if (activeSrc !== resolvedModelUrl) {
      event.preventDefault()
      event.stopPropagation()
      setArLaunchError('Active model is still updating. Please wait a moment and try again.')
      return
    }
    setArLaunchError(null)
  }

  const handleVisibleArClick = () => {
    if (!isModelReady) return
    arSlotButtonRef.current?.click()
  }

  // Strictly ONE primary contextual message beneath the viewer
  let primaryStatus = null
  if (arLaunchError) {
    primaryStatus = { tone: 'warning', role: 'alert', text: arLaunchError }
  } else if (arStatus === 'failed') {
    primaryStatus = {
      tone: 'warning',
      role: 'status',
      text: 'AR could not start here. Check camera permissions or try Chrome on Android or Safari on iOS.',
    }
  } else if (arAvailable === false) {
    primaryStatus = {
      tone: 'neutral',
      role: 'status',
      text: isMobile
        ? 'AR isn’t available in this browser. Try Chrome on Android or Safari on iOS — 3D preview is ready above.'
        : 'Open this page on your phone to place the plant in your room.',
    }
  }

  const showArActionBar = arAvailable === true || (isMobile && arAvailable === null)
  const hasDeterminateProgress = progress > 0 && progress < 100
  const viewerKey = retryNonce === 0 ? activeAsset.comboId : `${activeAsset.comboId}:${retryNonce}`

  return (
    <section className="studio-viewer" aria-label={`3D and AR viewer for ${arTitle}`}>
      {activeAsset.planter && (
        <div className="viewer-planter-bar" aria-live="polite">
          <span className="viewer-planter-label">Selected planter</span>
          <span className="viewer-planter-name">
            <span
              className="viewer-planter-dot"
              style={{ backgroundColor: activeAsset.planter.swatch }}
              aria-hidden="true"
            />
            {activeAsset.planter.name}
          </span>
        </div>
      )}

      <div className="studio-stage">
        <button
          type="button"
          className="stage-reset-btn"
          onClick={handleResetView}
          disabled={!isModelReady}
          aria-label="Reset 3D camera view"
          title="Reset view"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>

        <model-viewer
          key={viewerKey}
          ref={viewerRef}
          src={resolvedModelUrl}
          alt={`3D model of ${arTitle}`}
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
          <button
            ref={arSlotButtonRef}
            slot="ar-button"
            className="mv-ar-slot-proxy"
            type="button"
            disabled={!isModelReady}
            aria-hidden="true"
            tabIndex={-1}
            onClick={handleArLaunch}
          />
        </model-viewer>

        {loadState === 'loading' && (
          <div className="viewer-loading-overlay" role="status" aria-live="polite">
            <div className="viewer-loading-content">
              {plant.thumbnailUrl && (
                <img
                  className="viewer-loading-thumb"
                  src={plant.thumbnailUrl}
                  alt=""
                  width="96"
                  height="96"
                  decoding="async"
                />
              )}
              <p className="viewer-loading-label">Loading {plant.name}…</p>
              <div
                className={`thin-progress-track${hasDeterminateProgress ? '' : ' is-indeterminate'}`}
                role="progressbar"
                aria-label={`Loading ${plant.name}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={hasDeterminateProgress ? progress : undefined}
              >
                <div
                  className="thin-progress-fill"
                  style={hasDeterminateProgress ? { width: `${progress}%` } : undefined}
                />
              </div>
            </div>
          </div>
        )}

        {loadState === 'error' && (
          <div className="viewer-overlay viewer-overlay-error" role="alert">
            <div className="error-card">
              <p className="error-title">This model didn’t load.</p>
              <button type="button" className="retry-btn" onClick={handleRetryModel}>
                Retry
              </button>
            </div>
          </div>
        )}
      </div>

      {showArActionBar && (
        <div className="stage-ar-bar">
          <button
            type="button"
            className="ar-launch-btn"
            disabled={!isModelReady || arAvailable !== true}
            onClick={handleVisibleArClick}
          >
            <span className="ar-icon" aria-hidden="true">
              AR
            </span>
            {isModelReady && arAvailable === true ? 'View in AR' : 'Loading Model…'}
          </button>
        </div>
      )}

      {(primaryStatus || sceneViewerHref) && (
        <div className="viewer-status-bar">
          {primaryStatus && (
            <div
              className={`ar-notice${primaryStatus.tone === 'warning' ? ' ar-notice-warning' : ''}`}
              role={primaryStatus.role}
            >
              {primaryStatus.text}
            </div>
          )}

          {sceneViewerHref && (
            <a className="ar-direct-link" href={sceneViewerHref}>
              AR not opening?
            </a>
          )}
        </div>
      )}
    </section>
  )
}
