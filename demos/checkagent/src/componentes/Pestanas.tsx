/** Barra de pestañas (en la franja del título): clic central o × cierra, «+» abre una pestaña de chat nuevo. */
import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { Flip } from 'gsap/Flip'
import type { ChatUI, Conversacion } from '../usarChats'
import type { Pestana } from '../usarPestanas'
import { Icono, Marca } from './Icono'

interface Props {
  pestanas: Pestana[]
  actual: string
  chats: ChatUI[]
  conversaciones: Record<string, Conversacion>
  nombreDe: (c: ChatUI) => string
  alIr: (p: Pestana) => void
  alCerrar: (id: string) => void
  alNueva: () => void
  alMover: (desde: string, hasta: string) => void
  alSalir: () => void
}

gsap.registerPlugin(Flip)

export function Pestanas({ pestanas, actual, chats, conversaciones, nombreDe, alIr, alCerrar, alNueva, alMover, alSalir }: Props) {
  // Al reordenar, las pestañas se deslizan a su sitio (GSAP Flip): se guarda el estado antes del cambio y se anima tras pintarlo.
  const antes = useRef<Flip.FlipState | null>(null)
  useLayoutEffect(() => {
    if (!antes.current) return
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) Flip.from(antes.current, { duration: 0.35, ease: 'power3.out' })
    antes.current = null
  }, [pestanas])
  const mover = (desde: string, hasta: string) => (antes.current = Flip.getState('.pestanas .pestana'), alMover(desde, hasta))
  return (
    <div className="pestanas">
      {pestanas.map((p) => {
        const chat = chats.find((c) => c.clave === p.clave)
        return (
          <div key={p.id} role="tab" aria-selected={p.id === actual} className={`pestana ${p.id === actual ? 'activa' : ''}`}
            title={chat ? nombreDe(chat) : 'Nuevo chat'}
            draggable onDragStart={(e) => e.dataTransfer.setData('text/pestana', p.id)}
            onDragOver={(e) => e.dataTransfer.types.includes('text/pestana') && e.preventDefault()}
            onDrop={(e) => mover(e.dataTransfer.getData('text/pestana'), p.id)}
            onMouseDown={(e) => e.button === 1 && (e.preventDefault(), alCerrar(p.id))}
            onClick={() => alIr(p)}>
            {chat ? <Marca agente={chat.agente} tam={14} /> : <Icono nombre="mas" tam={13} />}
            <span>{chat ? nombreDe(chat) : 'Nuevo chat'}</span>
            {chat && conversaciones[chat.clave]?.enCurso && <i className="pulso" />}
            <button className="cerrar" title="Cerrar (Ctrl W)" onClick={(e) => (e.stopPropagation(), alCerrar(p.id))}>×</button>
          </div>
        )
      })}
      <button className="pestana-nueva" title="Nueva pestaña (Ctrl T)" onClick={alNueva}><Icono nombre="mas" tam={14} /></button>
      <span className="pestanas-der">
        <button className="salir" onClick={alSalir} title="Salir de CheckAgent" aria-label="Salir de CheckAgent"><Icono nombre="apagar" tam={16} /></button>
      </span>
    </div>
  )
}
