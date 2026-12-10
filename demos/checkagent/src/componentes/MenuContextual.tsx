/** Menú del botón derecho: opciones con icono, tecla rápida, submenús y separadores. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { AgenteId } from '@shared/tipos'
import { Icono, Marca, type NombreIcono } from './Icono'

export interface OpcionMenu {
  etiqueta: string
  icono?: NombreIcono
  /** Logo de agente en lugar de icono, o texto (p. ej. un emoji). */
  marca?: AgenteId
  emoji?: string
  marcada?: boolean
  tecla?: string
  peligro?: boolean
  accion?: () => void
  favorita?: boolean
  alternarFavorito?: () => void
  seleccionada?: boolean
  resaltado?: boolean
  hijos?: OpcionMenu[]
}
export type ElementoMenu = OpcionMenu | '-' | { titulo: string; resaltado?: boolean }
/** `arriba`: el menú se abre hacia arriba desde (x, y). */
export interface EstadoMenu { x: number; y: number; opciones: ElementoMenu[]; arriba?: boolean }

function Lista({ opciones, alElegir, alCerrar }: { opciones: ElementoMenu[]; alElegir: (o: OpcionMenu) => void; alCerrar: () => void }) {
  return (
    <div className="menu" role="menu">
      {opciones.map((o, i) => o === '-'
        ? <hr key={i} />
        : 'titulo' in o ? <h5 key={o.titulo} className={o.resaltado ? 'menu-titulo-favoritos' : ''}>{o.titulo}</h5> : (
          <div key={o.etiqueta} className={`menu-opcion${o.resaltado ? ' menu-favorito' : ''}`}>
            <button role="menuitem" className={`menu-eleccion${o.peligro ? ' peligro' : ''}`} onClick={() => !o.hijos && alElegir(o)}>
              <span className="menu-icono">
                {o.marca ? <Marca agente={o.marca} tam={16} /> : o.emoji ?? (o.icono && <Icono nombre={o.icono} tam={15} />)}
              </span>
              <span className="menu-etiqueta">{o.etiqueta}</span>
              {o.hijos ? <Icono nombre="flecha" tam={13} /> : !o.marcada && !o.seleccionada && !o.alternarFavorito && o.tecla && <kbd>{o.tecla}</kbd>}
            </button>
            {o.alternarFavorito && <button className={`menu-favorito-toggle${o.favorita ? ' activa' : ''}`} title={o.favorita ? 'Quitar de favoritos' : 'A\u00f1adir a favoritos'} aria-label={o.favorita ? 'Quitar de favoritos' : 'A\u00f1adir a favoritos'} onClick={() => { o.alternarFavorito?.(); alCerrar() }}>{o.favorita ? '\u2605' : '\u2606'}</button>}
            {o.seleccionada && !o.marcada && <span className="menu-seleccionada">{'\u2022'}</span>}
            {o.marcada && <span className="menu-marcada">{'\u2713'}</span>}
            {o.hijos && <Lista opciones={o.hijos} alElegir={alElegir} alCerrar={alCerrar} />}
          </div>
        ))}
    </div>
  )
}

export function MenuContextual({ menu, alCerrar }: { menu: EstadoMenu; alCerrar: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ left: menu.x, top: menu.y })

  // Que no se salga de la ventana.
  useLayoutEffect(() => {
    const r = ref.current!.firstElementChild!.getBoundingClientRect()
    setPos({ left: Math.min(menu.x, innerWidth - r.width - 8), top: menu.arriba ? Math.max(8, menu.y - Math.min(r.height, innerHeight - 24)) : Math.min(menu.y, innerHeight - r.height - 8) })
  }, [menu])

  const elegir = (o: OpcionMenu) => (alCerrar(), o.accion?.())

  useEffect(() => {
    const fuera = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && alCerrar()
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return alCerrar()
      const o = menu.opciones.find((o): o is OpcionMenu => typeof o === 'object' && 'etiqueta' in o && o.tecla?.toLowerCase() === e.key.toLowerCase())
      if (o) (e.preventDefault(), elegir(o))
    }
    addEventListener('mousedown', fuera)
    addEventListener('keydown', tecla)
    addEventListener('blur', alCerrar)
    addEventListener('resize', alCerrar)
    return () => {
      removeEventListener('mousedown', fuera)
      removeEventListener('keydown', tecla)
      removeEventListener('blur', alCerrar)
      removeEventListener('resize', alCerrar)
    }
  }, [menu, alCerrar])

  // En el body: un ancestro con transform movería un `position: fixed`.
  return createPortal(
    <div ref={ref} className="menu-contextual" style={pos} onContextMenu={(e) => e.preventDefault()}>
      <Lista opciones={menu.opciones} alElegir={elegir} alCerrar={alCerrar} />
    </div>,
    document.body
  )
}
