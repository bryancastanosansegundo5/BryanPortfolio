/** Atajos de teclado configurables: registro central, lectura de combinaciones y preferencia guardada. */
import { usarPreferencia } from './preferencia'

export type IdAtajo = 'nuevoChat' | 'nuevaPestana' | 'cerrarPestana' | 'siguientePestana' | 'anteriorPestana' | 'panel' | 'buscador' | 'parar' | 'dictar' | 'ajustes' | 'tareas' | 'extensiones'

export const ATAJOS: Record<IdAtajo, { nombre: string; combo: string }> = {
  nuevoChat: { nombre: 'Chat nuevo', combo: 'Ctrl+N' },
  nuevaPestana: { nombre: 'Nueva pestaña', combo: 'Ctrl+T' },
  cerrarPestana: { nombre: 'Cerrar pestaña', combo: 'Ctrl+W' },
  siguientePestana: { nombre: 'Pestaña siguiente', combo: 'Ctrl+Tab' },
  anteriorPestana: { nombre: 'Pestaña anterior', combo: 'Ctrl+Shift+Tab' },
  panel: { nombre: 'Mostrar u ocultar el panel', combo: 'Ctrl+B' },
  buscador: { nombre: 'Buscador', combo: 'Ctrl+K' },
  parar: { nombre: 'Parar la respuesta', combo: 'Escape' },
  dictar: { nombre: 'Dictar', combo: 'Ctrl+D' },
  ajustes: { nombre: 'Ajustes', combo: 'Ctrl+,' },
  tareas: { nombre: 'Tareas programadas', combo: 'Ctrl+Shift+L' },
  extensiones: { nombre: 'Plugins y conectores', combo: 'Ctrl+Shift+E' }
}

const MODIFICADORES = ['Control', 'Shift', 'Alt', 'Meta', 'AltGraph']
const NOMBRES: Record<string, string> = { ' ': 'Space', '+': 'Plus', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right' }

/** Combinación de un evento (`Ctrl+Shift+K`, compatible con aceleradores de Electron); null si solo es un modificador. */
export function comboDe(e: KeyboardEvent): string | null {
  if (MODIFICADORES.includes(e.key)) return null
  const tecla = /^(?:Key|Digit)(.)$/.exec(e.code)?.[1] ?? NOMBRES[e.key] ?? (e.key.length === 1 ? e.key.toUpperCase() : e.key)
  return [e.ctrlKey || e.metaKey ? 'Ctrl' : '', e.altKey ? 'Alt' : '', e.shiftKey ? 'Shift' : '', tecla].filter(Boolean).join('+')
}

/** ¿El evento es esta combinación? Un combo vacío nunca coincide. */
export const coincide = (e: KeyboardEvent, combo: string) => !!combo && comboDe(e)?.toLowerCase() === combo.toLowerCase()

export const bonito = (combo: string) => combo.replace('Escape', 'Esc').split('+').join(' + ')

export function usarAtajos() {
  const [guardados, setGuardados] = usarPreferencia<Partial<Record<IdAtajo, string>>>('atajos', {})
  const combos = Object.fromEntries(
    (Object.keys(ATAJOS) as IdAtajo[]).map((id) => [id, guardados[id] ?? ATAJOS[id].combo])
  ) as Record<IdAtajo, string>
  return {
    combos,
    cambiar: (id: IdAtajo, combo: string) => setGuardados({ ...guardados, [id]: combo }),
    restablecer: () => setGuardados({})
  }
}
