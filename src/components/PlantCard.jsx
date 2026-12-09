export function PlantCard({ plant, isSelected, onSelect }) {
  return (
    <button
      type="button"
      className={`plant-card${isSelected ? ' is-selected' : ''}`}
      onClick={() => onSelect(plant)}
      aria-pressed={isSelected}
    >
      <div className="plant-card-header">
        <span className="plant-category">{plant.category}</span>
        {isSelected && <span className="plant-active-badge">Viewing</span>}
      </div>

      <div className="plant-card-title-group">
        <h3 className="plant-card-name">{plant.name}</h3>
        <p className="plant-card-scientific">{plant.scientificName}</p>
      </div>

      <p className="plant-card-description">{plant.description}</p>

      <div className="plant-card-meta">
        <span>{plant.light}</span>
        <span>{plant.placement}</span>
      </div>

      <div className="plant-card-file">
        <code>{plant.fileName}</code>
      </div>
    </button>
  )
}
