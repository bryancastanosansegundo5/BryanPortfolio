/** Aplica una apariencia al documento como variables CSS. */
import { esClaro, familiaDe, type Apariencia } from '@shared/apariencia'

const aVariable = (clave: string) => `--${clave.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`

export function aplicarApariencia(a: Apariencia): void {
  const raiz = document.documentElement.style
  for (const [clave, valor] of Object.entries(a.colores)) raiz.setProperty(aVariable(clave), valor)
  raiz.setProperty('--fuente', `${familiaDe(a.fuente)}, system-ui, sans-serif`)
  raiz.setProperty('font-size', `${a.tamano}px`)
  raiz.setProperty('color-scheme', esClaro(a.colores.fondo) ? 'light' : 'dark')
}
