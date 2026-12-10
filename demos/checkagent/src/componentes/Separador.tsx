/** Borde arrastrable para cambiar el ancho de un panel. El ancho vive en una variable CSS y se recuerda entre sesiones. */
import { useRef } from 'react'

const VARIABLES = ['--w-lateral', '--w-derecho', '--w-nav', '--w-chatlat']
for (const v of VARIABLES) {
  const guardado = localStorage.getItem('ancho' + v)
  if (guardado) document.documentElement.style.setProperty(v, guardado)
}

interface Props {
  variable: (typeof VARIABLES)[number]
  /** 'izq': el panel es el padre (el separador va dentro, en su borde derecho). 'der': el panel es el hermano siguiente. */
  lado: 'izq' | 'der'
  min: number
  max: number
}

export function Separador({ variable, lado, min, max }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const empezar = (e: React.PointerEvent<HTMLDivElement>) => {
    const panel = lado === 'izq' ? ref.current?.parentElement : ref.current?.nextElementSibling
    if (!panel) return
    e.preventDefault()
    const x0 = e.clientX
    const ancho0 = panel.getBoundingClientRect().width
    const raiz = document.documentElement
    const mover = (m: PointerEvent) => {
      const delta = lado === 'izq' ? m.clientX - x0 : x0 - m.clientX
      raiz.style.setProperty(variable, `${Math.round(Math.min(Math.min(max, innerWidth * 0.7), Math.max(min, ancho0 + delta)))}px`)
    }
    const soltar = () => {
      removeEventListener('pointermove', mover)
      removeEventListener('pointerup', soltar)
      document.body.classList.remove('redimensionando')
      localStorage.setItem('ancho' + variable, raiz.style.getPropertyValue(variable))
    }
    document.body.classList.add('redimensionando')
    addEventListener('pointermove', mover)
    addEventListener('pointerup', soltar)
  }
  return <div ref={ref} className={`separador ${lado}`} onPointerDown={empezar} onDoubleClick={() => {
    document.documentElement.style.removeProperty(variable)
    localStorage.removeItem('ancho' + variable)
  }} title="Arrastra para cambiar el ancho (doble clic: restablecer)" />
}
