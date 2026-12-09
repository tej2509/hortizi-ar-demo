import { useState } from 'react'
import { PlantCard } from './components/PlantCard'
import { PlantViewer } from './components/PlantViewer'
import { PLANTS } from './data/plants'
import './App.css'

function App() {
  const [selectedPlantId, setSelectedPlantId] = useState(PLANTS[0].id)
  const selectedPlant = PLANTS.find((plant) => plant.id === selectedPlantId) ?? PLANTS[0]

  return (
    <div className="app-shell">
      <header className="hero-header">
        <div className="brand-pill">Horticulture 3D &amp; AR</div>
        <h1>Explore Plants in AR</h1>
        <p className="hero-description">
          Select a botanical model below to inspect it in interactive 3D or preview floor placement in augmented
          reality.
        </p>
      </header>

      <main className="studio-layout">
        <section className="catalog-section" aria-label="Plant collection">
          <div className="section-heading">
            <h2>Select a Plant</h2>
            <span className="model-count">{PLANTS.length} models</span>
          </div>

          <div className="plant-grid">
            {PLANTS.map((plant) => (
              <PlantCard
                key={plant.id}
                plant={plant}
                isSelected={plant.id === selectedPlant.id}
                onSelect={(nextPlant) => setSelectedPlantId(nextPlant.id)}
              />
            ))}
          </div>
        </section>

        <PlantViewer plant={selectedPlant} />
      </main>
    </div>
  )
}

export default App
