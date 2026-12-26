export function PlantCard({ plant, href, onOpen }) {
  const handleClick = (event) => {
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
    onOpen(plant)
  }

  return (
    <a
      href={href}
      className="catalog-card"
      onClick={handleClick}
      aria-label={`${plant.name}, ${plant.plantHeightM.toFixed(2)} meters tall. View 3D model and planters.`}
    >
      <div className="catalog-card-media">
        <img
          className="catalog-card-thumb"
          src={plant.thumbnailUrl}
          alt={plant.name}
          width="256"
          height="256"
          loading="eager"
          decoding="async"
        />
      </div>
      <div className="catalog-card-body">
        <div className="catalog-card-head">
          <h2 className="catalog-card-name">{plant.name}</h2>
          <span className="catalog-card-height">{plant.plantHeightM.toFixed(2)} m</span>
        </div>
        <p className="catalog-card-desc">{plant.description}</p>
      </div>
    </a>
  )
}
