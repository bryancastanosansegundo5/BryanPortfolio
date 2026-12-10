import { createRoot } from 'react-dom/client'
import { mockApi } from './mock-api'
import { Banner } from './Banner'
import './demo.css'
import '@fontsource-variable/manrope'
import '@fontsource-variable/space-grotesk'
import './estilos.css'
import './estilos/commit.css'
import './estilos/atajos.css'
import './estilos/buscador-global.css'
import './estilos/ajustes.css'
import './estilos/tareas.css'
import './estilos/extensiones.css'
import './estilos/pestanas.css'
import './estilos/permiso.css'
import './estilos/herramientas.css'
import './estilos/ahorro.css'
import './estilos/navegador.css'
import { App } from './App'
import { iniciarAnimaciones } from './animar'

window.api = mockApi
iniciarAnimaciones()
createRoot(document.getElementById('raiz')!).render(<App />)
// El banner va fuera de #raiz para que React de la app no lo pise.
const banner = document.createElement('div')
document.body.appendChild(banner)
createRoot(banner).render(<Banner />)
