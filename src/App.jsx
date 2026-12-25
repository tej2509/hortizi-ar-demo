import { useState } from 'react'
import { PlantCard } from './components/PlantCard'
import { PlantViewer } from './components/PlantViewer'
import { PLANTS, PLANTERS } from './data/plants'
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

function App() {
  const [selectedPlantId, setSelectedPlantId] = useState(PLANTS[0].id)
  const [selectedPlanterByPlant, setSelectedPlanterByPlant] = useState(buildDefaultPlanterSelections)

  const selectedPlant = PLANTS.find((plant) => plant.id === selectedPlantId) ?? PLANTS[0]
  const activePlanterId = selectedPlant.isModular
    ? (selectedPlanterByPlant[selectedPlant.id] ?? selectedPlant.defaultPlanterId)
    : null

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
      <header className="hero-header">
        <div className="brand-pill">Horticulture 3D &amp; AR</div>
        <h1>Explore Plants in AR</h1>
        <p className="hero-description">
          Select a botanical model below to inspect it in interactive 3D, customize compatible planters, or preview
          floor placement in augmented reality.
        </p>
      </header>

      <main className="studio-layout">
        <section className="catalog-section" aria-label="Plant collection">
          <div className="section-heading">
            <h2>Select a Plant</h2>
            <span className="model-count">{PLANTS.length} models</span>
          </div>

          <div className="plant-grid">
            {PLANTS.map((plant) => {
              const chosenPlanterId = plant.isModular
                ? (selectedPlanterByPlant[plant.id] ?? plant.defaultPlanterId)
                : null
              const activePlanter = chosenPlanterId ? PLANTERS[chosenPlanterId] : null
              const isCustomized = Boolean(plant.isModular && chosenPlanterId !== plant.defaultPlanterId)
              return (
                <PlantCard
                  key={plant.id}
                  plant={plant}
                  activePlanter={activePlanter}
                  isCustomized={isCustomized}
                  isSelected={plant.id === selectedPlant.id}
                  onSelect={(nextPlant) => setSelectedPlantId(nextPlant.id)}
                />
              )
            })}
          </div>
        </section>

        <PlantViewer
          plant={selectedPlant}
          selectedPlanterId={activePlanterId}
          onSelectPlanter={(planterId) => handleSelectPlanter(selectedPlant.id, planterId)}
          onResetPlanter={() => handleResetPlanter(selectedPlant.id)}
        />
      </main>
    </div>
  )
}

export default App
