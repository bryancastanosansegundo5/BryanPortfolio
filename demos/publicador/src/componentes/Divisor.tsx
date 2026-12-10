import type { CSSProperties, KeyboardEvent, PointerEvent as EventoPuntero } from 'react'

interface Props {
  etiqueta: string
  posicion: CSSProperties
  /** Horizontal: cambia una altura (se arrastra arriba/abajo). Por defecto, un ancho. */
  horizontal?: boolean
  /** Píxeles que se ha movido el ratón (o ±16 con las flechas). */
  onMover: (d: number) => void
  onReiniciar: () => void
}

/** Barra que se arrastra para cambiar el ancho (o el alto) de un panel. Doble clic: tamaño por defecto. */
export function Divisor({ etiqueta, posicion, horizontal = false, onMover, onReiniciar }: Props) {
  const eje = (e: { clientX: number; clientY: number }) => (horizontal ? e.clientY : e.clientX)
  const empezar = (e: EventoPuntero) => {
    e.preventDefault()
    let previo = eje(e)
    const mover = (ev: PointerEvent) => {
      onMover(eje(ev) - previo)
      previo = eje(ev)
    }
    const soltar = () => {
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', soltar)
      document.body.classList.remove('redimensionando')
      document.body.style.cursor = ''
    }
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
    document.body.classList.add('redimensionando')
    document.body.style.cursor = horizontal ? 'row-resize' : 'col-resize'
  }
  const teclas = (e: KeyboardEvent) => {
    if (e.key === (horizontal ? 'ArrowUp' : 'ArrowLeft')) onMover(-16)
    if (e.key === (horizontal ? 'ArrowDown' : 'ArrowRight')) onMover(16)
  }
  return (
    <div className={`divisor ${horizontal ? 'divisor-h' : 'divisor-v'}`} role="separator"
      aria-orientation={horizontal ? 'horizontal' : 'vertical'} aria-label={etiqueta} tabIndex={0}
      title={`${etiqueta} (doble clic para el tamaño normal)`} style={posicion}
      onPointerDown={empezar} onDoubleClick={onReiniciar} onKeyDown={teclas} />
  )
}
