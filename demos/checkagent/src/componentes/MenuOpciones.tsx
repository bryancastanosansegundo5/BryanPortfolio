/** Botón «+» del compositor: abre un menú de tarjetas (animado con GSAP) con los interruptores secundarios, para que la barra quede corta. */
import gsap from 'gsap'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icono, type NombreIcono } from './Icono'

export interface Opcion {
  id: string
  icono: NombreIcono | 'power'
  titulo: string
  detalle: string
  activo: boolean
  deshabilitado?: boolean
  alPulsar: () => void
}

const quieteMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function MenuOpciones({ opciones }: { opciones: Opcion[] }) {
  const [abierto, setAbierto] = useState(false)
  const caja = useRef<HTMLSpanElement>(null)
  const lista = useRef<HTMLDivElement>(null)
  const activas = opciones.filter((o) => o.activo).length

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: MouseEvent) => !caja.current?.contains(e.target as Node) && setAbierto(false)
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false)
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', tecla)
    return () => (document.removeEventListener('mousedown', fuera), document.removeEventListener('keydown', tecla))
  }, [abierto])

  // Las tarjetas salen en abanico desde el «+» (de abajo arriba) con un rebote suave.
  useLayoutEffect(() => {
    const tarjetas = lista.current?.children
    if (!abierto || !tarjetas?.length || quieteMovimiento()) return
    const anim = gsap.fromTo(tarjetas, { opacity: 0, y: 18, scale: 0.9, transformOrigin: 'left bottom' },
      { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(1.6)', stagger: { each: 0.05, from: 'end' }, clearProps: 'transform,opacity' })
    return () => { anim.kill() }
  }, [abierto])

  return (
    <span className="menu-opciones" ref={caja}>
      <button className={`opciones-boton ${abierto ? 'abierto' : ''} ${activas ? 'con-activas' : ''}`} onClick={() => setAbierto(!abierto)} aria-expanded={abierto} aria-label="Más opciones"
        title="Más opciones: ahorro, plan, acceso, apagar al terminar">
        <Icono nombre="mas" tam={15} />
        {activas > 0 && <b>{activas}</b>}
      </button>
      {abierto && (
        <div className="opciones-lista" ref={lista} role="menu">
          {opciones.map((o) => (
            <button key={o.id} role="menuitemcheckbox" aria-checked={o.activo} className={`opcion ${o.activo ? 'on' : ''}`} disabled={o.deshabilitado} onClick={o.alPulsar}>
              <span className="opcion-icono">
                {o.icono === 'power'
                  ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M12 3v9M6.3 6.3a8 8 0 1 0 11.4 0" /></svg>
                  : <Icono nombre={o.icono} tam={15} />}
              </span>
              <span className="opcion-texto"><b>{o.titulo}</b><small>{o.detalle}</small></span>
            </button>
          ))}
        </div>
      )}
    </span>
  )
}
