/** Anima con GSAP Flip los elementos [data-flip-id] cuando cambian de sitio en el DOM. */
import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { Flip } from 'gsap/Flip'

gsap.registerPlugin(Flip)

const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function usarFlip(dependencia: unknown): () => void {
  const estado = useRef<Flip.FlipState | null>(null)

  useLayoutEffect(() => {
    if (!estado.current) return
    const previo = estado.current
    estado.current = null
    if (sinMovimiento()) return
    Flip.from(previo, {
      targets: '[data-flip-id]',
      duration: 0.7,
      ease: 'power3.inOut',
      // Sin «absolute»: sacar los elementos del flujo encogía las columnas y movía el scroll de todo el tablero.
      zIndex: 20,
      nested: true,
      onEnter: (nuevos) => gsap.fromTo(nuevos, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.45 }),
      onLeave: (salen) => gsap.to(salen, { opacity: 0, scale: 0.85, duration: 0.3 })
    })
  }, [dependencia])

  // Llamar justo antes de cambiar el estado que mueve los elementos.
  return () => {
    estado.current = Flip.getState('[data-flip-id]')
  }
}
