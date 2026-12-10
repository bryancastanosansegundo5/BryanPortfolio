/** Pestañas tipo navegador: cada una muestra un chat (o la pantalla de chat nuevo, `clave: null`). */
import { useCallback, useEffect, useRef, useState } from 'react'

export interface Pestana { id: string; clave: string | null }

const nueva = (clave: string | null = null): Pestana => ({ id: crypto.randomUUID(), clave })

/**
 * `activo` es el chat que muestra la pestaña actual; `mostrar` pide a la app que enseñe otro.
 * Abrir un chat desde la lista navega en la pestaña actual; `abrirEnNueva` añade una pestaña.
 */
const GUARDADO = 'pestanas'
const leer = (): { lista: Pestana[]; actual: string } => {
  try {
    const g = JSON.parse(localStorage.getItem(GUARDADO) ?? '')
    if (Array.isArray(g.lista) && g.lista.length && g.lista.some((p: Pestana) => p.id === g.actual)) return g
  } catch { /* sin pestañas guardadas */ }
  const p = nueva()
  return { lista: [p], actual: p.id }
}

export function usarPestanas(activo: string | null, mostrar: (clave: string | null) => void, listo: boolean) {
  const [inicial] = useState(leer)
  const [pestanas, setPestanas] = useState<Pestana[]>(inicial.lista)
  const [actual, setActual] = useState(inicial.actual)
  const restaurada = useRef(false)

  // Al cargar la lista de chats se vuelve a abrir el chat de la pestaña que estaba activa.
  useEffect(() => {
    if (!listo || restaurada.current) return
    restaurada.current = true
    mostrar(pestanas.find((p) => p.id === actual)?.clave ?? null)
  }, [listo]) // eslint-disable-line react-hooks/exhaustive-deps

  // Lo que se abra (o el chat nuevo que recibe su clave) queda en la pestaña actual.
  useEffect(() => {
    if (!restaurada.current) return
    setPestanas((ps) => ps.map((p) => (p.id === actual && p.clave !== activo ? { ...p, clave: activo } : p)))
  }, [activo, actual])

  useEffect(() => localStorage.setItem(GUARDADO, JSON.stringify({ lista: pestanas, actual })), [pestanas, actual])

  /** Arrastrar una pestaña: la mueve a la posición de otra. */
  const mover = useCallback((desde: string, hasta: string) => setPestanas((ps) => {
    const a = ps.findIndex((p) => p.id === desde), b = ps.findIndex((p) => p.id === hasta)
    if (a < 0 || b < 0 || a === b) return ps
    const copia = [...ps]
    copia.splice(b, 0, copia.splice(a, 1)[0])
    return copia
  }), [])

  const ir = useCallback((p: Pestana) => (setActual(p.id), mostrar(p.clave)), [mostrar])

  const abrirEnNueva = useCallback((clave: string | null = null) => {
    const p = nueva(clave)
    setPestanas((ps) => [...ps, p])
    ir(p)
  }, [ir])

  const cerrar = useCallback((id: string) => {
    const i = pestanas.findIndex((p) => p.id === id)
    const resto = pestanas.filter((p) => p.id !== id)
    if (!resto.length) resto.push(nueva())
    setPestanas(resto)
    if (id === actual) ir(resto[Math.min(i, resto.length - 1)])
  }, [pestanas, actual, ir])

  /** Ctrl+Tab / Ctrl+Shift+Tab. */
  const rotar = useCallback((paso: number) => {
    const i = pestanas.findIndex((p) => p.id === actual)
    ir(pestanas[(i + paso + pestanas.length) % pestanas.length])
  }, [pestanas, actual, ir])

  return { pestanas, actual, ir, abrirEnNueva, cerrar, rotar, mover }
}
