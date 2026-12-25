import '@google/model-viewer'
import { useEffect, useRef, useState } from 'react'
import './ModularArDemo.css'

const AR_MODES_DEFAULT = 'webxr scene-viewer quick-look'
const AR_MODES_ALLOWED = new Set(['webxr', 'scene-viewer', 'quick-look'])

const PLANT_INFO = {
  id: 'areca_palm',
  name: 'Areca Palm',
  scientificName: 'Dypsis lutescens',
  heightM: 1.35,
  spreadM: 1.0,
}

const PLANTER_OPTIONS = [
  {
    id: 'dark_ribbed_ceramic_21',
    name: 'Dark Ribbed Ceramic',
    subtitle: 'Default · Ø 21 cm · Textured soil',
    comboId: 'areca_palm__dark_ribbed_ceramic_21',
    modelUrl: '/models/modular/combos/areca_palm__dark_ribbed_ceramic_21.glb',
    previewImg: '/models/modular/previews/planter_dark_ribbed_ceramic_21.png',
    totalHeightM: 1.62,
    planterHeightM: 0.285,
    soilHeightM: 0.266,
    assetTag: 'p1b-1',
    swatch: '#162024',
  },
  {
    id: 'harlequin_ceramic_40',
    name: 'Harlequin Ceramic Cylinder',
    subtitle: 'Large · Ø 40 cm · Bark mulch',
    comboId: 'areca_palm__harlequin_ceramic_40',
    modelUrl: '/models/modular/combos/areca_palm__harlequin_ceramic_40.glb',
    previewImg: '/models/modular/previews/planter_harlequin_ceramic_40.png',
    totalHeightM: 1.78,
    planterHeightM: 0.46,
    soilHeightM: 0.429,
    assetTag: 'p1b-1',
    swatch: '#9f9487',
  },
]

const DEFAULT_PLANTER_ID = 'dark_ribbed_ceramic_21'

function getArModes() {
  if (typeof window === 'undefined') return AR_MODES_DEFAULT
  const override = new URLSearchParams(window.location.search).get('ar')
  const modes = (override ?? '').split(/[\s,]+/).filter((m) => AR_MODES_ALLOWED.has(m))
  return modes.length > 0 ? modes.join(' ') : AR_MODES_DEFAULT
}

function buildAbsoluteModelUrl(relativePath, assetTag) {
  if (typeof window === 'undefined') return relativePath
  const url = new URL(relativePath.replace(/^\//, ''), new URL(import.meta.env.BASE_URL, window.location.origin))
  url.searchParams.set('v', assetTag)
  return url.href
}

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

export function ModularArDemo() {
  // Single source of truth for the active planter selection.
  const [selectedPlanterId, setSelectedPlanterId] = useState(DEFAULT_PLANTER_ID)
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false)

  const viewerRef = useRef(null)
  const [loadState, setLoadState] = useState('loading')
  const [loadedModelUrl, setLoadedModelUrl] = useState(null)
  const [progress, setProgress] = useState(0)
  const [arAvailable, setArAvailable] = useState(null)
  const [arStatus, setArStatus] = useState('not-presenting')
  const [arLaunchError, setArLaunchError] = useState(null)

  const selectedPlanter =
    PLANTER_OPTIONS.find((option) => option.id === selectedPlanterId) ?? PLANTER_OPTIONS[0]

  const resolvedModelUrl = buildAbsoluteModelUrl(selectedPlanter.modelUrl, selectedPlanter.assetTag)
  const isModelReady = loadState === 'loaded' && loadedModelUrl === resolvedModelUrl
  const isHttpsUrl = resolvedModelUrl.startsWith('https://')

  const arModes = getArModes()
  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
  const arTitle = `${PLANT_INFO.name} — ${selectedPlanter.name}`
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
      // Guard against stale load events by checking the active element src.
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
  }, [resolvedModelUrl])

  const handleSelectPlanter = (planterId) => {
    if (planterId === selectedPlanterId) return
    setSelectedPlanterId(planterId)
  }

  const handleViewInAr = async () => {
    const el = viewerRef.current
    if (!el || !isModelReady) return
    const activeSrc = el.src || el.getAttribute('src')
    if (activeSrc !== resolvedModelUrl) {
      setArLaunchError('Active model is still updating. Please wait a moment and try again.')
      return
    }
    setArLaunchError(null)
    try {
      await el.activateAR()
    } catch (err) {
      setArLaunchError(err?.message || 'Unable to launch AR session on this device.')
    }
  }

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
    <div className="modular-shell">
      <header className="modular-header">
        <div className="modular-header-top">
          <span className="brand-pill">Phase 1B · Isolated AR Prototype</span>
          <a className="modular-back-link" href="/">
            ← Back to main catalog
          </a>
        </div>
        <h1>{PLANT_INFO.name} — Modular Planter Preview</h1>
        <p className="modular-subtitle">
          <em>{PLANT_INFO.scientificName}</em> · Preview interchangeable planters with static native-AR GLB
          combinations.
        </p>
      </header>

      <main className="modular-layout">
        <section className="viewer-panel modular-viewer-panel" aria-label={`3D and AR preview for ${arTitle}`}>
          <div className="viewer-header">
            <div>
              <span className="viewer-kicker">Active Combination</span>
              <h2 className="viewer-title">{selectedPlanter.name}</h2>
              <p className="viewer-subtitle">
                {selectedPlanter.subtitle} · Total height ~{selectedPlanter.totalHeightM.toFixed(2)} m
              </p>
            </div>

            <button
              type="button"
              className="reset-view-btn"
              onClick={handleResetView}
              disabled={!isModelReady}
            >
              Reset View
            </button>
          </div>

          <div className="viewer-stage modular-viewer-stage">
            <model-viewer
              key={selectedPlanter.comboId}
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
              <div slot="ar-button" className="mv-slot-hidden" aria-hidden="true" />
            </model-viewer>

            {loadState === 'loading' && (
              <div className="viewer-overlay" role="status" aria-live="polite">
                <div className="loader-card">
                  <div className="loader-spinner" aria-hidden="true" />
                  <p className="loader-label">Loading {selectedPlanter.name}…</p>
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
                  <p className="loader-label">Unable to load {selectedPlanter.comboId}.glb</p>
                  <p className="loader-sublabel">
                    Ensure the static combo GLB exists in <code>public/models/modular/combos/</code>.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="modular-actions">
            <button
              type="button"
              className={`modular-customize-btn${isCustomizerOpen ? ' is-open' : ''}`}
              onClick={() => setIsCustomizerOpen((prev) => !prev)}
              aria-expanded={isCustomizerOpen}
              aria-controls="planter-picker-panel"
            >
              {isCustomizerOpen ? 'Hide Planter Options' : 'Customize Your Plant'}
            </button>

            <button
              type="button"
              className="modular-ar-btn"
              onClick={handleViewInAr}
              disabled={!isModelReady}
            >
              <span className="ar-icon" aria-hidden="true">
                AR
              </span>
              {isModelReady ? 'View in AR' : 'Loading Model…'}
            </button>
          </div>

          {sceneViewerHref && (
            <a className="ar-direct-link" href={sceneViewerHref}>
              Android Scene Viewer fallback (selected: {selectedPlanter.name})
            </a>
          )}

          {arLaunchError && (
            <div className="ar-notice ar-notice-warning" role="alert">
              {arLaunchError}
            </div>
          )}

          {!isHttpsUrl && (
            <div className="ar-notice" role="status">
              <strong>Local HTTP origin detected.</strong> WebXR works on localhost, but Android Scene Viewer requires a
              publicly accessible <code>https://</code> URL (such as a Vercel preview deployment).
            </div>
          )}

          {arStatus === 'failed' && (
            <div className="ar-notice ar-notice-warning" role="status">
              AR session could not start on this device. Verify camera permissions or test on Chrome for Android /
              Safari for iOS.
            </div>
          )}

          {arStatus !== 'failed' && arAvailable === false && (
            <div className="ar-notice" role="status">
              AR is unavailable on this browser/device. Interactive 3D preview and planter swapping are active above.
            </div>
          )}

          {arStatus !== 'failed' && arAvailable === true && isModelReady && (
            <div className="ar-notice ar-notice-ready" role="status">
              Ready for AR with <strong>{selectedPlanter.name}</strong>. Tap <strong>View in AR</strong> above.
            </div>
          )}
        </section>

        <aside className="modular-sidebar">
          {isCustomizerOpen ? (
            <section
              id="planter-picker-panel"
              className="modular-picker-card"
              aria-label="Compatible planter options"
            >
              <div className="section-heading">
                <h2>Choose a Planter</h2>
                <span className="model-count">{PLANTER_OPTIONS.length} compatible</span>
              </div>

              <div className="planter-option-list">
                {PLANTER_OPTIONS.map((option) => {
                  const isSelected = option.id === selectedPlanterId
                  return (
                    <button
                      key={option.id}
                      type="button"
                      className={`planter-option-card${isSelected ? ' is-selected' : ''}`}
                      onClick={() => handleSelectPlanter(option.id)}
                      aria-pressed={isSelected}
                    >
                      <img
                        className="planter-option-thumb"
                        src={option.previewImg}
                        alt={option.name}
                        loading="lazy"
                      />
                      <div className="planter-option-meta">
                        <div className="planter-option-title-row">
                          <span className="planter-swatch" style={{ backgroundColor: option.swatch }} />
                          <strong>{option.name}</strong>
                        </div>
                        <span className="planter-option-sub">{option.subtitle}</span>
                        <span className="planter-option-dims">
                          Pot {Math.round(option.planterHeightM * 100)} cm · Soil {Math.round(option.soilHeightM * 100)} cm
                        </span>
                        {isSelected && <span className="planter-selected-pill">Selected</span>}
                      </div>
                    </button>
                  )
                })}
              </div>
            </section>
          ) : (
            <section className="modular-picker-card modular-picker-collapsed">
              <h2>Want a different planter?</h2>
              <p>
                Tap <strong>Customize Your Plant</strong> to compare compatible planters while preserving the Areca
                Palm&apos;s real-world scale.
              </p>
            </section>
          )}

          <section className="modular-debug-card" aria-label="AR verification diagnostics">
            <h3>AR Verification State</h3>
            <dl className="modular-debug-grid">
              <dt>Combo ID</dt>
              <dd>
                <code>{selectedPlanter.comboId}</code>
              </dd>
              <dt>Load State</dt>
              <dd>{isModelReady ? 'ready (synced)' : loadState}</dd>
              <dt>AR Ready</dt>
              <dd>{arAvailable === null ? 'checking…' : String(arAvailable)}</dd>
              <dt>AR Status</dt>
              <dd>{arStatus}</dd>
              <dt>AR Modes</dt>
              <dd>
                <code>{arModes}</code>
              </dd>
              <dt>Active URL</dt>
              <dd className="modular-url-cell">
                <code>{resolvedModelUrl}</code>
              </dd>
            </dl>
          </section>
        </aside>
      </main>
    </div>
  )
}
