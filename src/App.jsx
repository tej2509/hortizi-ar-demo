import { useEffect, useState } from 'react'
import { PlantCard } from './components/PlantCard'
import { PlantViewer } from './components/PlantViewer'
import { QrHandoff } from './components/QrHandoff'
import { getActivePlantAsset, PLANTS, PLANTERS } from './data/plants'
import './App.css'

function buildDefaultPlanterSelections() {
  const initial = {}
  for (const plant of PLANTS) {
    if (plant.isModular && plant.defaultPlanterId) {
      initial[plant.id] = plant.defaultPlanterId
    }
  }
  return initial
}

function getInitialSelectionFromUrl() {
  const defaultSelections = buildDefaultPlanterSelections()
  const fallbackPlant = PLANTS[0]

  if (typeof window === 'undefined') {
    return { plantId: fallbackPlant.id, planterByPlant: defaultSelections }
  }

  const params = new URLSearchParams(window.location.search)
  const rawPlantId = params.get('plant')
  const rawPlanterId = params.get('planter')

  const matchedPlant = PLANTS.find((item) => item.id === rawPlantId) ?? fallbackPlant
  const planterByPlant = { ...defaultSelections }

  if (
    rawPlanterId &&
    matchedPlant.isModular &&
    matchedPlant.compatiblePlanterIds.includes(rawPlanterId) &&
    matchedPlant.combos?.[rawPlanterId]
  ) {
    planterByPlant[matchedPlant.id] = rawPlanterId
  }

  return { plantId: matchedPlant.id, planterByPlant }
}

function buildShareUrl(plantId, planterId) {
  if (typeof window === 'undefined') return ''
  const url = new URL(window.location.pathname, window.location.origin)
  url.searchParams.set('plant', plantId)
  if (planterId) {
    url.searchParams.set('planter', planterId)
  }
  return url.href
}

function App() {
  const [initialState] = useState(getInitialSelectionFromUrl)
  const [selectedPlantId, setSelectedPlantId] = useState(initialState.plantId)
  const [selectedPlanterByPlant, setSelectedPlanterByPlant] = useState(initialState.planterByPlant)

  const selectedPlant = PLANTS.find((plant) => plant.id === selectedPlantId) ?? PLANTS[0]
  const activePlanterId = selectedPlant.isModular
    ? (selectedPlanterByPlant[selectedPlant.id] ?? selectedPlant.defaultPlanterId)
    : null
  const activeAsset = getActivePlantAsset(selectedPlant, activePlanterId)
  const compatiblePlanters = selectedPlant.isModular
    ? selectedPlant.compatiblePlanterIds.map((id) => PLANTERS[id]).filter(Boolean)
    : []

  const shareUrl = buildShareUrl(selectedPlant.id, activePlanterId)

  // Keep selected plant & planter synced in URL while preserving existing params (e.g. ?ar=scene-viewer)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const nextUrl = new URL(window.location.href)
    nextUrl.searchParams.set('plant', selectedPlant.id)
    if (activePlanterId) {
      nextUrl.searchParams.set('planter', activePlanterId)
    } else {
      nextUrl.searchParams.delete('planter')
    }
    const nextHref = `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`
    const currentHref = `${window.location.pathname}${window.location.search}${window.location.hash}`
    if (nextHref !== currentHref) {
      window.history.replaceState(null, '', nextHref)
    }
  }, [selectedPlant.id, activePlanterId])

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

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand-mark" href="/" aria-label="Hortizi home">
          <span className="brand-dot" aria-hidden="true" />
          <span className="brand-name">Hortizi</span>
        </a>
        <h1 className="site-tagline">Preview Plants in Your Space</h1>
      </header>

      <main className="studio-layout">
        <PlantViewer
          plant={selectedPlant}
          selectedPlanterId={activePlanterId}
        />

        <aside className="studio-controls" aria-label="Plant selection and customization">
          <section className="control-block" aria-labelledby="plant-rail-heading">
            <div className="block-heading">
              <h2 id="plant-rail-heading">Choose a Plant</h2>
              <span className="rail-hint" aria-hidden="true">Scroll →</span>
            </div>

            <div className="plant-rail-wrap">
              <div className="plant-rail" role="group" aria-label="Available plants">
                {PLANTS.map((plant) => (
                  <PlantCard
                    key={plant.id}
                    plant={plant}
                    isSelected={plant.id === selectedPlant.id}
                    onSelect={(nextPlant) => setSelectedPlantId(nextPlant.id)}
                  />
                ))}
              </div>
              <div className="plant-rail-fade" aria-hidden="true" />
            </div>
          </section>

          <section className="control-block plant-details-card" aria-label={`Details for ${selectedPlant.name}`}>
            <div className="details-top">
              <h2 className="details-name">{selectedPlant.name}</h2>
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
                <h2 id="planter-picker-heading">Planter</h2>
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

          {/* Reserved slot for Phase 4 customer enquiry action */}
          <div className="enquiry-slot" />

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

export default App
