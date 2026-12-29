import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { detectImmersiveArSupport, type XrSupportStatus } from './ar/session/xrSupport'
import { loadCatalog } from './assets/catalog'
import { HortiziHeader } from './components/ui/HortiziHeader'
import { ArrangementBuilderPage } from './pages/ArrangementBuilderPage'
import { CataloguePage } from './pages/CataloguePage'
import { PlantDetailPage } from './pages/PlantDetailPage'
import { useAppStore } from './store/useAppStore'
import { usePreparedStore } from './store/usePreparedStore'
import { buildRouteHref, parseAppRoute, type AppRoute } from './utils/routing'
import { runWithViewTransition } from './utils/viewTransition'

const LazyArExperience = lazy(() =>
  import('./components/ar-ui/ArExperience').then((m) => ({ default: m.ArExperience })),
)

const LazyDevArUiPreview = import.meta.env.DEV
  ? lazy(() =>
      import('./components/ar-ui/ArUiPreview.dev').then((m) => ({ default: m.ArUiPreview })),
    )
  : null

export default function App() {
  const catalog = useAppStore((s) => s.catalog)
  const catalogError = useAppStore((s) => s.catalogError)
  const isLoadingCatalog = useAppStore((s) => s.isLoadingCatalog)
  const setCatalog = useAppStore((s) => s.setCatalog)
  const setCatalogError = useAppStore((s) => s.setCatalogError)
  const setLoadingCatalog = useAppStore((s) => s.setLoadingCatalog)

  const preparedArrangements = usePreparedStore((s) => s.arrangements)
  const hydrateFromStorage = usePreparedStore((s) => s.hydrateFromStorage)

  const [route, setRoute] = useState<AppRoute>({ view: 'catalogue' })
  const routeRef = useRef<AppRoute>(route)
  useEffect(() => {
    routeRef.current = route
  }, [route])
  const [heroPlantId, setHeroPlantId] = useState<string | null>(null)
  const [usedFallbackTransition, setUsedFallbackTransition] = useState(false)
  const [arOpen, setArOpen] = useState(false)
  const [arSnapshot, setArSnapshot] = useState(preparedArrangements)
  const [arSupport, setArSupport] = useState<XrSupportStatus>({
    supported: false,
    code: 'checking',
    isSecureContext: typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false,
    hasWebXr: typeof navigator !== 'undefined' && Boolean(navigator.xr),
    message: 'Checking WebXR AR support…',
  })

  const emulateEnabled = useMemo(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('xr-emulate') === '1',
    [],
  )

  const [devPreviewOpen, setDevPreviewOpen] = useState(
    () =>
      import.meta.env.DEV &&
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('ar-ui-preview') === '1',
  )

  useEffect(() => {
    let active = true
    setLoadingCatalog(true)
    loadCatalog()
      .then((data) => {
        if (!active) return
        setCatalog(data)
        hydrateFromStorage(data)
        if (typeof window !== 'undefined') {
          const initialRoute = parseAppRoute(window.location.pathname, window.location.search, data)
          setRoute(initialRoute)
          if (initialRoute.view === 'detail') {
            setHeroPlantId(initialRoute.plantId)
          }
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setCatalogError(err instanceof Error ? err.message : 'Unable to load asset catalog.')
        }
      })
    return () => {
      active = false
    }
  }, [setCatalog, setCatalogError, setLoadingCatalog, hydrateFromStorage])

  useEffect(() => {
    let active = true
    detectImmersiveArSupport().then((status) => {
      if (active) setArSupport(status)
    })
    return () => {
      active = false
    }
  }, [])

  // Handle browser back/forward navigation cleanly while preserving prepared arrangements
  useEffect(() => {
    if (!catalog || typeof window === 'undefined') return
    const handlePopState = () => {
      const prev = routeRef.current
      const next = parseAppRoute(window.location.pathname, window.location.search, catalog)
      runWithViewTransition(
        () => {
          if (next.view === 'detail') setHeroPlantId(next.plantId)
          else if (prev.view === 'detail') setHeroPlantId(prev.plantId)
          else setHeroPlantId(null)
          setUsedFallbackTransition(false)
          setRoute(next)
        },
        {
          onFallback: () => setUsedFallbackTransition(true),
        },
      )
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [catalog])

  const navigate = useCallback((nextRoute: AppRoute, options?: { replace?: boolean }) => {
    const applyHistory = () => {
      if (typeof window === 'undefined') return
      const href = buildRouteHref(nextRoute, window.location.search)
      if (options?.replace) window.history.replaceState(null, '', href)
      else window.history.pushState(null, '', href)
      if (!options?.replace) window.scrollTo({ top: 0, behavior: 'auto' })
    }

    // Planter swap inside the same PlantDetailPage must never trigger a page view transition
    if (options?.replace) {
      setRoute(nextRoute)
      applyHistory()
      return
    }

    const isHeroRoute =
      nextRoute.view === 'detail' ||
      (route.view === 'detail' && nextRoute.view === 'catalogue')

    runWithViewTransition(
      () => {
        if (nextRoute.view === 'detail') {
          setHeroPlantId(nextRoute.plantId)
        } else if (route.view === 'detail' && nextRoute.view === 'catalogue') {
          setHeroPlantId(route.plantId)
        } else {
          setHeroPlantId(null)
        }
        setUsedFallbackTransition(false)
        setRoute(nextRoute)
        applyHistory()
      },
      {
        skip: !isHeroRoute && nextRoute.view === route.view,
        onFallback: () => setUsedFallbackTransition(true),
      },
    )
  }, [route])

  const handleLaunchAr = useCallback(() => {
    // Capture an immutable snapshot of prepared arrangements for this AR session
    setArSnapshot(usePreparedStore.getState().arrangements.map((a) => ({ ...a })))
    setArOpen(true)
  }, [])

  if (catalogError) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-lg font-bold text-[var(--text-strong)]">Catalog failed to load</h1>
        <p className="mt-2 text-sm text-[var(--warning-text)]">{catalogError}</p>
      </div>
    )
  }

  if (isLoadingCatalog || !catalog) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center" role="status" aria-live="polite">
        <p className="text-sm font-medium text-[var(--text)]">Loading Hortizi asset catalogue…</p>
      </div>
    )
  }

  const activePlant =
    route.view === 'detail'
      ? (catalog.plants.find((p) => p.id === route.plantId) ?? null)
      : null

  return (
    <div className="mx-auto w-full max-w-[1380px] px-4 py-4 pb-12 sm:px-6">
      <HortiziHeader
        route={route}
        preparedCount={preparedArrangements.length}
        onNavigate={(next) => navigate(next)}
      />

      {route.view === 'detail' && activePlant ? (
        <div key={`detail-${activePlant.id}`} className={usedFallbackTransition ? 'page-fade-enter' : ''}>
          <PlantDetailPage
            catalog={catalog}
            plant={activePlant}
            selectedPlanterId={
              route.view === 'detail' && route.planterId
                ? route.planterId
                : activePlant.defaultPlanterId
            }
            onPlanterChange={(planterId) =>
              navigate({ view: 'detail', plantId: activePlant.id, planterId }, { replace: true })
            }
            onNavigate={(next) => navigate(next)}
          />
        </div>
      ) : route.view === 'builder' ? (
        <div key="builder" className={usedFallbackTransition ? 'page-fade-enter' : ''}>
          <ArrangementBuilderPage
            catalog={catalog}
            arSupport={arSupport}
            emulateEnabled={emulateEnabled}
            onNavigate={(next) => navigate(next)}
            onLaunchAr={handleLaunchAr}
          />
        </div>
      ) : (
        <div key="catalogue" className={usedFallbackTransition ? 'page-fade-enter' : ''}>
          <CataloguePage
            catalog={catalog}
            preparedCount={preparedArrangements.length}
            heroPlantId={heroPlantId}
            onNavigate={(next) => navigate(next)}
          />
        </div>
      )}

      {arOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg)] text-sm font-medium text-[var(--text-strong)]">
              Loading WebXR AR module…
            </div>
          }
        >
          <LazyArExperience
            catalog={catalog}
            preparedSnapshot={arSnapshot}
            support={arSupport}
            onClose={() => setArOpen(false)}
          />
        </Suspense>
      )}

      {LazyDevArUiPreview && devPreviewOpen && (
        <Suspense fallback={null}>
          <LazyDevArUiPreview
            catalog={catalog}
            support={arSupport}
            onClose={() => setDevPreviewOpen(false)}
          />
        </Suspense>
      )}
    </div>
  )
}
