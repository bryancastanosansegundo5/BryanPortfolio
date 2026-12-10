import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque/standard.css'
import '@fontsource-variable/onest'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/manrope'
import '@fontsource-variable/outfit'
import './estilos.css'
import { App } from './App'
import { Banner } from './Banner'
import { mockApi } from './mock-api'

window.api = mockApi

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Banner />
    <App />
  </StrictMode>
)
