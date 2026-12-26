export function PlantCard({ plant, activePlanter, isCustomized, isSelected, onSelect }) {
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

      <div className="plant-card-top">
        {plant.thumbnailUrl && (
          <img
            className="plant-card-thumb"
            src={plant.thumbnailUrl}
            alt={plant.name}
            loading="lazy"
          />
        )}
        <div className="plant-card-title-group">
          <h3 className="plant-card-name">{plant.name}</h3>
          <p className="plant-card-scientific">{plant.scientificName}</p>
        </div>
      </div>

      <p className="plant-card-description">{plant.description}</p>

      <div className="plant-card-meta">
        <span>{plant.light}</span>
        <span>{plant.placement}</span>
      </div>

      {activePlanter && (
        <div className="plant-card-planter">
          <span className="planter-dot" style={{ backgroundColor: activePlanter.swatch }} aria-hidden="true" />
          <span>
            {activePlanter.name}
            {isCustomized ? ' · Customized' : ' · Default'}
          </span>
        </div>
      )}

      <div className="plant-card-file">
        <code>{plant.isModular ? `${plant.compatiblePlanterIds.length} compatible planters` : plant.fileName}</code>
      </div>
    </button>
  )
}
