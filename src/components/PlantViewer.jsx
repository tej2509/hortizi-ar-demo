import '@google/model-viewer'
import { useEffect, useRef, useState } from 'react'
import { getActivePlantAsset, PLANTERS } from '../data/plants'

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

function buildAbsoluteModelUrl(relativePath, assetTag) {
  if (typeof window === 'undefined') return relativePath
  const url = new URL(relativePath.replace(/^\//, ''), new URL(import.meta.env.BASE_URL, window.location.origin))
  if (assetTag) {
    url.searchParams.set('v', assetTag)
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

export function PlantViewer({ plant, selectedPlanterId, onSelectPlanter, onResetPlanter }) {
  const viewerRef = useRef(null)
  const [loadState, setLoadState] = useState('loading')
  const [loadedModelUrl, setLoadedModelUrl] = useState(null)
  const [progress, setProgress] = useState(0)
  const [arAvailable, setArAvailable] = useState(null)
  const [arStatus, setArStatus] = useState('not-presenting')
  const [arLaunchError, setArLaunchError] = useState(null)
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false)

  const activeAsset = getActivePlantAsset(plant, selectedPlanterId)
  const resolvedModelUrl = buildAbsoluteModelUrl(activeAsset.modelUrl, activeAsset.assetTag)
  const isModelReady = loadState === 'loaded' && loadedModelUrl === resolvedModelUrl
  const compatiblePlanters = plant.isModular
    ? plant.compatiblePlanterIds.map((id) => PLANTERS[id]).filter(Boolean)
    : []

  const arModes = getArModes()
  const showCustomizer = Boolean(plant.isModular && isCustomizerOpen)
  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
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
  }, [resolvedModelUrl])

  const handleResetView = () => {
    const el = viewerRef.current
    if (!el) return
    el.cameraOrbit = 'auto auto auto'
    el.fieldOfView = 'auto'
    if (typeof el.jumpCameraToGoal === 'function') {
      el.jumpCameraToGoal()
    }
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

  return (
    <section className="viewer-panel" aria-label={`3D and AR viewer for ${arTitle}`}>
      <div className="viewer-header">
        <div>
          <span className="viewer-kicker">{plant.category}</span>
          <h2 className="viewer-title">{plant.name}</h2>
          <p className="viewer-subtitle">
            {plant.scientificName}
            {activeAsset.planter && (
              <>
                {' '}
                · {activeAsset.planter.name}
                {activeAsset.totalHeightM ? ` (~${activeAsset.totalHeightM.toFixed(2)} m)` : ''}
              </>
            )}{' '}
            · <code>{activeAsset.fileName}</code>
          </p>
        </div>

        <div className="viewer-header-actions">
          {plant.isModular && (
            <button
              type="button"
              className={`customize-toggle-btn${showCustomizer ? ' is-open' : ''}`}
              onClick={() => setIsCustomizerOpen((prev) => !prev)}
              aria-expanded={showCustomizer}
              aria-controls="viewer-planter-customizer"
            >
              {showCustomizer ? 'Hide Planters' : 'Customize Your Plant'}
            </button>
          )}

          <button
            type="button"
            className="reset-view-btn"
            onClick={handleResetView}
            disabled={!isModelReady}
          >
            Reset View
          </button>
        </div>
      </div>

      {showCustomizer && (
        <div
          id="viewer-planter-customizer"
          className="viewer-customizer"
          role="region"
          aria-label={`Compatible planters for ${plant.name}`}
        >
          <div className="viewer-customizer-head">
            <span className="viewer-customizer-title">
              Compatible Planters ({compatiblePlanters.length})
            </span>
            {!activeAsset.isDefaultPlanter && (
              <button type="button" className="reset-planter-btn" onClick={onResetPlanter}>
                Reset to Default
              </button>
            )}
          </div>

          <div className="viewer-planter-grid">
            {compatiblePlanters.map((planter) => {
              const isSelected = planter.id === activeAsset.planter?.id
              const isDefault = planter.id === plant.defaultPlanterId
              const combo = plant.combos?.[planter.id]
              return (
                <button
                  key={planter.id}
                  type="button"
                  className={`viewer-planter-card${isSelected ? ' is-selected' : ''}`}
                  onClick={() => onSelectPlanter(planter.id)}
                  aria-pressed={isSelected}
                >
                  <img
                    className="viewer-planter-thumb"
                    src={planter.previewImg}
                    alt={planter.name}
                    loading="lazy"
                  />
                  <div className="viewer-planter-meta">
                    <div className="viewer-planter-name-row">
                      <span
                        className="planter-dot"
                        style={{ backgroundColor: planter.swatch }}
                        aria-hidden="true"
                      />
                      <strong>{planter.name}</strong>
                    </div>
                    <span className="viewer-planter-sub">{planter.subtitle}</span>
                    <div className="viewer-planter-tags">
                      {isDefault && <span className="planter-tag">Default</span>}
                      {combo?.sizeMb && <span className="planter-tag">{combo.sizeMb.toFixed(2)} MB</span>}
                      {isSelected && <span className="planter-tag planter-tag-active">Selected</span>}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="viewer-stage">
        <model-viewer
          key={activeAsset.comboId}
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
            slot="ar-button"
            className="ar-launch-btn"
            type="button"
            disabled={!isModelReady}
            onClick={handleArLaunch}
          >
            <span className="ar-icon" aria-hidden="true">
              AR
            </span>
            {isModelReady ? 'View on Your Floor' : 'Loading Model…'}
          </button>
        </model-viewer>

        {loadState === 'loading' && (
          <div className="viewer-overlay" role="status" aria-live="polite">
            <div className="loader-card">
              <div className="loader-spinner" aria-hidden="true" />
              <p className="loader-label">
                Loading {activeAsset.planter ? `${plant.name} (${activeAsset.planter.name})` : '3D plant model'}…
              </p>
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
              <p className="loader-label">Unable to load {activeAsset.fileName}</p>
              <p className="loader-sublabel">
                Check that the GLB file exists at <code>{activeAsset.modelUrl}</code> and try again.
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
            AR not opening? Launch Google Scene Viewer directly ({activeAsset.planter?.name ?? plant.name})
          </a>
        )}

        {arLaunchError && (
          <div className="ar-notice ar-notice-warning" role="alert">
            {arLaunchError}
          </div>
        )}

        {!plant.isModular && (
          <div className="ar-notice" role="status">
            This specimen uses its original combined model and does not yet have interchangeable planters.
          </div>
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

        {arStatus !== 'failed' && arAvailable === true && isModelReady && (
          <div className="ar-notice ar-notice-ready" role="status">
            AR is supported on this device. Tap <strong>View on Your Floor</strong> inside the 3D viewer to launch floor
            placement for <strong>{arTitle}</strong>.
          </div>
        )}
      </div>
    </section>
  )
}
