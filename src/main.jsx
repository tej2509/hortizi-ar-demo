import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './App.css'
import App from './App.jsx'
import { ModularArDemo } from './pages/ModularArDemo.jsx'

const pathname = typeof window !== 'undefined' ? window.location.pathname.replace(/\/+$/, '') : ''
const RootComponent = pathname === '/modular-ar-demo' ? ModularArDemo : App

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RootComponent />
  </StrictMode>,
)
