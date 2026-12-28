import { useEffect } from 'react'
import { loadCatalog } from './assets/catalog'
import { HomePage } from './pages/HomePage'
import { useAppStore } from './store/useAppStore'

export default function App() {
  const catalog = useAppStore((s) => s.catalog)
  const catalogError = useAppStore((s) => s.catalogError)
  const isLoadingCatalog = useAppStore((s) => s.isLoadingCatalog)
  const setCatalog = useAppStore((s) => s.setCatalog)
  const setCatalogError = useAppStore((s) => s.setCatalogError)
  const setLoadingCatalog = useAppStore((s) => s.setLoadingCatalog)

  useEffect(() => {
    let active = true
    setLoadingCatalog(true)
    loadCatalog()
      .then((data) => {
        if (active) setCatalog(data)
      })
      .catch((err: unknown) => {
        if (active) {
          setCatalogError(err instanceof Error ? err.message : 'Unable to load asset catalog.')
        }
      })
    return () => {
      active = false
    }
  }, [setCatalog, setCatalogError, setLoadingCatalog])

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

  return <HomePage />
}
