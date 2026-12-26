export function PlantCard({ plant, isSelected, onSelect }) {
  return (
    <button
      type="button"
      className={`plant-tile${isSelected ? ' is-selected' : ''}`}
      onClick={() => onSelect(plant)}
      aria-pressed={isSelected}
      aria-label={`${plant.name}, ${plant.plantHeightM.toFixed(2)} meters tall`}
    >
      <div className="plant-tile-media">
        <img
          className="plant-tile-thumb"
          src={plant.thumbnailUrl}
          alt={plant.name}
          width="256"
          height="256"
          loading="eager"
          decoding="async"
        />
      </div>
      <span className="plant-tile-name">{plant.name}</span>
    </button>
  )
}
