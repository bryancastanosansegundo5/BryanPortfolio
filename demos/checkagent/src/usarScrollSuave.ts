/** Scroll con inercia (Lenis) en un contenedor. No se activa con «reducir movimiento». Devuelve la instancia para `scrollTo`. */
import { useEffect, useRef, type RefObject } from 'react'
import Lenis from 'lenis'

export function usarScrollSuave(ref: RefObject<HTMLElement | null>) {
  const lenis = useRef<Lenis | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el?.firstElementChild || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const l = new Lenis({
      wrapper: el, content: el.firstElementChild as HTMLElement, autoRaf: true, lerp: 0.12, wheelMultiplier: 0.9,
      prevent: (nodo) => !!nodo.closest('pre, textarea, [data-lenis-prevent]') // bloques de código y cuadros de texto desplazan solos
    })
    lenis.current = l
    return () => { l.destroy(); lenis.current = null }
  }, [ref])
  return lenis
}
