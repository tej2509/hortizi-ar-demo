import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { PlantCard } from './components/PlantCard'
import { QrHandoff } from './components/QrHandoff'
import { getActivePlantAsset, PLANTS, PLANTERS } from './data/plants'
import './App.css'

// Lazy-load PlantViewer so the catalogue homepage never downloads @google/model-viewer or any GLB.
const PlantViewer = lazy(() =>
  import('./components/PlantViewer').then((mod) => ({ default: mod.PlantViewer })),
)

const DEFAULT_TITLE = 'Hortizi — Preview Plants in Your Space'

function buildDefaultPlanterSelections() {
  const initial = {}
  for (const plant of PLANTS) {
    if (plant.isModular && plant.defaultPlanterId) {
      initial[plant.id] = plant.defaultPlanterId
    }
  }
  return initial
}

function isValidPlanterForPlant(plant, planterId) {
  return Boolean(
    planterId &&
      plant?.isModular &&
      plant.compatiblePlanterIds.includes(planterId) &&
      plant.combos?.[planterId],
  )
}

function parseLocationRoute(pathname, search) {
  const cleanPath = pathname.replace(/\/+$/, '') || '/'
  const params = new URLSearchParams(search)
  const rawPlanterId = params.get('planter')

  // Dedicated detail route: /plants/:plantId
  const detailMatch = cleanPath.match(/^\/plants\/([^/]+)$/)
  if (detailMatch) {
    const rawId = decodeURIComponent(detailMatch[1])
    const plant = PLANTS.find((item) => item.id === rawId)
    if (plant) {
      return {
        view: 'detail',
        plantId: plant.id,
        urlPlanterId: isValidPlanterForPlant(plant, rawPlanterId) ? rawPlanterId : null,
        invalidPlanterParam: Boolean(rawPlanterId && !isValidPlanterForPlant(plant, rawPlanterId)),
        isLegacyRedirect: false,
      }
    }
    return {
      view: 'catalogue',
      plantId: null,
      urlPlanterId: null,
      invalidPlanterParam: false,
      isLegacyRedirect: true,
    }
  }

  // Backward-compatible legacy deep link: /?plant=<id>&planter=<id>
  const legacyPlantId = params.get('plant')
  if (cleanPath === '/' && legacyPlantId) {
    const plant = PLANTS.find((item) => item.id === legacyPlantId)
    if (plant) {
      return {
        view: 'detail',
        plantId: plant.id,
        urlPlanterId: isValidPlanterForPlant(plant, rawPlanterId) ? rawPlanterId : null,
        invalidPlanterParam: Boolean(rawPlanterId && !isValidPlanterForPlant(plant, rawPlanterId)),
        isLegacyRedirect: true,
      }
    }
    return {
      view: 'catalogue',
      plantId: null,
      urlPlanterId: null,
      invalidPlanterParam: false,
      isLegacyRedirect: true,
    }
  }

  return {
    view: 'catalogue',
    plantId: null,
    urlPlanterId: null,
    invalidPlanterParam: false,
    isLegacyRedirect: false,
  }
}

function buildDetailHref(plantId, planterId, currentSearch = '') {
  const params = new URLSearchParams(currentSearch)
  params.delete('plant')
  if (planterId) {
    params.set('planter', planterId)
  } else {
    params.delete('planter')
  }
  const query = params.toString()
  return `/plants/${encodeURIComponent(plantId)}${query ? `?${query}` : ''}`
}

function buildShareUrl(plantId, planterId) {
  if (typeof window === 'undefined') return ''
  const url = new URL(`/plants/${encodeURIComponent(plantId)}`, window.location.origin)
  if (planterId) {
    url.searchParams.set('planter', planterId)
  }
  return url.href
}

function getInitialAppState() {
  const planterByPlant = buildDefaultPlanterSelections()
  if (typeof window === 'undefined') {
    return {
      route: { view: 'catalogue', plantId: null, urlPlanterId: null, isLegacyRedirect: false },
      planterByPlant,
    }
  }

  const route = parseLocationRoute(window.location.pathname, window.location.search)
  if (route.view === 'detail' && route.plantId && route.urlPlanterId) {
    planterByPlant[route.plantId] = route.urlPlanterId
  }
  return { route, planterByPlant }
}

function ViewerFallback({ plant }) {
  return (
    <section className="studio-viewer" aria-label={`Loading 3D viewer for ${plant.name}`}>
      <div className="studio-stage">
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
            <div className="thin-progress-track is-indeterminate" aria-hidden="true">
              <div className="thin-progress-fill" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function App() {
  const [initialState] = useState(getInitialAppState)
  const [route, setRoute] = useState(initialState.route)
  const [selectedPlanterByPlant, setSelectedPlanterByPlant] = useState(initialState.planterByPlant)

  const selectedPlant =
    route.view === 'detail' ? PLANTS.find((plant) => plant.id === route.plantId) ?? null : null
  const activePlanterId = selectedPlant?.isModular
    ? (selectedPlanterByPlant[selectedPlant.id] ?? selectedPlant.defaultPlanterId)
    : null

  const navigate = useCallback((href, { replace = false } = {}) => {
    if (typeof window === 'undefined') return
    if (replace) {
      window.history.replaceState(null, '', href)
    } else {
      window.history.pushState(null, '', href)
    }
    const nextUrl = new URL(href, window.location.origin)
    const nextRoute = parseLocationRoute(nextUrl.pathname, nextUrl.search)
    if (nextRoute.view === 'detail' && nextRoute.plantId && nextRoute.urlPlanterId) {
      setSelectedPlanterByPlant((prev) => ({
        ...prev,
        [nextRoute.plantId]: nextRoute.urlPlanterId,
      }))
    }
    setRoute(nextRoute)
    if (!replace) {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }, [])

  // Handle browser back/forward navigation while preserving session planter selections
  useEffect(() => {
    if (typeof window === 'undefined') return
    const handlePopState = () => {
      const nextRoute = parseLocationRoute(window.location.pathname, window.location.search)
      if (nextRoute.view === 'detail' && nextRoute.plantId && nextRoute.urlPlanterId) {
        setSelectedPlanterByPlant((prev) => ({
          ...prev,
          [nextRoute.plantId]: nextRoute.urlPlanterId,
        }))
      }
      setRoute(nextRoute)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  // Sync canonical URL (normalizes legacy ?plant= links, invalid routes, and planter changes; preserves ?ar=)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const currentHref = `${window.location.pathname}${window.location.search}${window.location.hash}`

    if (route.view === 'catalogue') {
      document.title = DEFAULT_TITLE
      if (route.isLegacyRedirect) {
        const params = new URLSearchParams(window.location.search)
        params.delete('plant')
        params.delete('planter')
        const query = params.toString()
        const nextHref = `/${query ? `?${query}` : ''}${window.location.hash}`
        if (nextHref !== currentHref) {
          window.history.replaceState(null, '', nextHref)
        }
      }
      return
    }

    if (selectedPlant) {
      document.title = `${selectedPlant.name} — Hortizi`
      const nextHref = `${buildDetailHref(selectedPlant.id, activePlanterId, window.location.search)}${window.location.hash}`
      if (nextHref !== currentHref) {
        window.history.replaceState(null, '', nextHref)
      }
    }
  }, [route.view, route.isLegacyRedirect, selectedPlant, activePlanterId])

  const handleOpenPlant = (plant) => {
    const savedPlanterId = plant.isModular
      ? (selectedPlanterByPlant[plant.id] ?? plant.defaultPlanterId)
      : null
    const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '')
    const arOnly = params.get('ar')
    const baseSearch = arOnly ? `?ar=${encodeURIComponent(arOnly)}` : ''
    navigate(buildDetailHref(plant.id, savedPlanterId, baseSearch))
  }

  const handleBackToCatalogue = (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    event.preventDefault()
    const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '')
    const arOnly = params.get('ar')
    navigate(`/${arOnly ? `?ar=${encodeURIComponent(arOnly)}` : ''}`)
  }

  const handleSelectPlanter = (plantId, planterId) => {
    const plant = PLANTS.find((item) => item.id === plantId)
    if (!plant || !plant.isModular || !plant.compatiblePlanterIds.includes(planterId)) return
    setSelectedPlanterByPlant((prev) => ({
      ...prev,
      [plantId]: planterId,
    }))
  }

  const handleResetPlanter = (plantId) => {
    const plant = PLANTS.find((item) => item.id === plantId)
    if (!plant || !plant.isModular || !plant.defaultPlanterId) return
    setSelectedPlanterByPlant((prev) => ({
      ...prev,
      [plantId]: plant.defaultPlanterId,
    }))
  }

  if (route.view === 'detail' && selectedPlant) {
    const activeAsset = getActivePlantAsset(selectedPlant, activePlanterId)
    const compatiblePlanters = selectedPlant.isModular
      ? selectedPlant.compatiblePlanterIds.map((id) => PLANTERS[id]).filter(Boolean)
      : []
    const shareUrl = buildShareUrl(selectedPlant.id, activePlanterId)

    return (
      <div className="app-shell">
        <header className="site-header site-header-detail">
          <a
            className="back-link"
            href="/"
            onClick={handleBackToCatalogue}
            aria-label="Back to plant catalogue"
          >
            <span aria-hidden="true">←</span>
            <span>Catalogue</span>
          </a>
          <a
            className="brand-mark"
            href="/"
            onClick={handleBackToCatalogue}
            aria-label="Hortizi home"
          >
            <span className="brand-dot" aria-hidden="true" />
            <span className="brand-name">Hortizi</span>
          </a>
        </header>

        <main className="studio-layout">
          <Suspense fallback={<ViewerFallback plant={selectedPlant} />}>
            <PlantViewer
              plant={selectedPlant}
              selectedPlanterId={activePlanterId}
            />
          </Suspense>

          <aside className="studio-controls" aria-label={`Details and planters for ${selectedPlant.name}`}>
            <section className="control-block plant-details-card" aria-label={`Details for ${selectedPlant.name}`}>
              <div className="details-top">
                <h1 className="details-name">{selectedPlant.name}</h1>
                <span className="details-env-pill">{selectedPlant.environmentLabel}</span>
              </div>
              <p className="details-description">{selectedPlant.description}</p>
              <dl className="details-dims">
                <div className="dim-item">
                  <dt>Plant height</dt>
                  <dd>{selectedPlant.plantHeightM.toFixed(2)} m</dd>
                </div>
                {activeAsset.totalHeightM && (
                  <div className="dim-item">
                    <dt>Total with planter</dt>
                    <dd>{activeAsset.totalHeightM.toFixed(2)} m</dd>
                  </div>
                )}
              </dl>
            </section>

            {selectedPlant.isModular && (
              <section className="control-block" aria-labelledby="planter-picker-heading">
                <div className="block-heading">
                  <h2 id="planter-picker-heading">Compatible Planters</h2>
                  {!activeAsset.isDefaultPlanter && (
                    <button
                      type="button"
                      className="reset-planter-btn"
                      onClick={() => handleResetPlanter(selectedPlant.id)}
                    >
                      Reset to default
                    </button>
                  )}
                </div>

                <div className="planter-grid" role="group" aria-label={`Compatible planters for ${selectedPlant.name}`}>
                  {compatiblePlanters.map((planter) => {
                    const isSelected = planter.id === activeAsset.planter?.id
                    const isDefault = planter.id === selectedPlant.defaultPlanterId
                    return (
                      <button
                        key={planter.id}
                        type="button"
                        className={`planter-option${isSelected ? ' is-selected' : ''}`}
                        onClick={() => handleSelectPlanter(selectedPlant.id, planter.id)}
                        aria-pressed={isSelected}
                        aria-label={`${planter.name}, ${planter.sizeLabel}${isDefault ? ', default' : ''}`}
                      >
                        <div className="planter-option-media">
                          <img
                            className="planter-option-img"
                            src={planter.previewImg}
                            alt={planter.name}
                            width="256"
                            height="256"
                            loading="lazy"
                            decoding="async"
                          />
                        </div>
                        <div className="planter-option-body">
                          <span className="planter-option-name">{planter.name}</span>
                          <span className="planter-option-size">{planter.sizeLabel}</span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </section>
            )}

            <QrHandoff
              shareUrl={shareUrl}
              plantName={selectedPlant.name}
              planterName={activeAsset.planter?.name ?? null}
            />
          </aside>
        </main>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand-mark" href="/" aria-label="Hortizi home">
          <span className="brand-dot" aria-hidden="true" />
          <span className="brand-name">Hortizi</span>
        </a>
        <span className="site-tagline">Indoor Plant Catalogue</span>
      </header>

      <main className="catalog-main">
        <section className="catalog-intro" aria-labelledby="catalog-heading">
          <h1 id="catalog-heading" className="catalog-title">
            Preview plants in your space
          </h1>
          <p className="catalog-subtitle">
            Choose a plant to inspect it in 3D, pair a compatible planter, and place it in AR.
          </p>
        </section>

        <section className="catalog-grid" aria-label="Available plants">
          {PLANTS.map((plant) => {
            const savedPlanterId = plant.isModular
              ? (selectedPlanterByPlant[plant.id] ?? plant.defaultPlanterId)
              : null
            return (
              <PlantCard
                key={plant.id}
                plant={plant}
                href={buildDetailHref(plant.id, savedPlanterId)}
                onOpen={handleOpenPlant}
              />
            )
          })}
        </section>
      </main>
    </div>
  )
}

export default App
