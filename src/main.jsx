import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './App.css'
import App from './App.jsx'

// Lazy-load ModularArDemo so the catalogue homepage never downloads @google/model-viewer.
// oxlint-disable-next-line react/only-export-components
const ModularArDemo = lazy(() =>
  import('./pages/ModularArDemo.jsx').then((mod) => ({ default: mod.ModularArDemo })),
)

const pathname = typeof window !== 'undefined' ? window.location.pathname.replace(/\/+$/, '') : ''
const isModularDemo = pathname === '/modular-ar-demo'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isModularDemo ? (
      <Suspense fallback={<div className="app-shell" aria-busy="true">Loading AR demo…</div>}>
        <ModularArDemo />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
