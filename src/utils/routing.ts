import { findPlantById, checkCompatibility } from '../assets/catalog'
import type { AssetCatalog } from '../types/catalog'

export type AppRoute =
  | { view: 'catalogue' }
  | { view: 'detail'; plantId: string; planterId: string | null }
  | { view: 'builder' }

const PRESERVED_QUERY_KEYS = ['ar-debug', 'xr-emulate'] as const

function extractPreservedParams(search: string): URLSearchParams {
  const incoming = new URLSearchParams(search)
  const kept = new URLSearchParams()
  for (const key of PRESERVED_QUERY_KEYS) {
    const val = incoming.get(key)
    if (val !== null) kept.set(key, val)
  }
  return kept
}

export function parseAppRoute(
  pathname: string,
  search: string,
  catalog: AssetCatalog,
): AppRoute {
  const cleanPath = pathname.replace(/\/+$/, '') || '/'
  const params = new URLSearchParams(search)
  const rawPlanterId = params.get('planter')

  if (cleanPath === '/ar-list') {
    return { view: 'builder' }
  }

  const detailMatch = cleanPath.match(/^\/plants\/([^/]+)$/)
  if (detailMatch) {
    const rawId = decodeURIComponent(detailMatch[1])
    const plant = findPlantById(catalog, rawId)
    if (plant) {
      const planter = rawPlanterId
        ? catalog.planters.find((pl) => pl.id === rawPlanterId)
        : undefined
      const validPlanterId =
        planter && checkCompatibility(plant, planter).compatible ? planter.id : null
      return { view: 'detail', plantId: plant.id, planterId: validPlanterId }
    }
    return { view: 'catalogue' }
  }

  // Backward-compatible legacy deep link: /?plant=<id>&planter=<id>
  const legacyPlantId = params.get('plant')
  if (cleanPath === '/' && legacyPlantId) {
    const plant = findPlantById(catalog, legacyPlantId)
    if (plant) {
      const planter = rawPlanterId
        ? catalog.planters.find((pl) => pl.id === rawPlanterId)
        : undefined
      const validPlanterId =
        planter && checkCompatibility(plant, planter).compatible ? planter.id : null
      return { view: 'detail', plantId: plant.id, planterId: validPlanterId }
    }
  }

  return { view: 'catalogue' }
}

export function buildRouteHref(route: AppRoute, currentSearch = ''): string {
  const params = extractPreservedParams(currentSearch)
  if (route.view === 'detail') {
    if (route.planterId) params.set('planter', route.planterId)
    const qs = params.toString()
    return `/plants/${encodeURIComponent(route.plantId)}${qs ? `?${qs}` : ''}`
  }
  const qs = params.toString()
  if (route.view === 'builder') {
    return `/ar-list${qs ? `?${qs}` : ''}`
  }
  return `/${qs ? `?${qs}` : ''}`
}

export function buildShareUrl(plantId: string, planterId: string): string {
  if (typeof window === 'undefined') return ''
  const url = new URL(`/plants/${encodeURIComponent(plantId)}`, window.location.origin)
  url.searchParams.set('planter', planterId)
  return url.href
}
