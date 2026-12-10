/** Vista de un chat abierto: cabecera, mensajes con scroll pegado al final y compositor. */
import { useEffect, useRef, useState } from 'react'
import type { Mensaje } from '@shared/tipos'
import type { ChatUI, Conversacion as Conv } from '../usarChats'
import { Burbuja } from './Burbuja'
import type { Vista } from './GestorAjustes'
import { MenuContinuar, type DestinoContinuar } from './MenuContinuar'
import { TarjetaPermiso } from './TarjetaPermiso'
import { Icono, Marca } from './Icono'
import { usarScrollSuave } from '../usarScrollSuave'
import { proyectoDe } from './Lateral'

interface Props {
  chat: ChatUI
  titulo: string
  conv: Conv | undefined
  pie: React.ReactNode
  alEditar?: (m: Mensaje, texto: string) => void
  vista?: Vista
  alPermiso: (id: string, permitir: boolean) => void
  /** Sigue este chat en la app de Claude o de Codex, o (Claude) en un terminal con Remote Control. */
  alContinuar: (destino: DestinoContinuar) => void
  alNavegador: () => void
}

export function Conversacion({ chat, titulo, conv, pie, alEditar, vista, alPermiso, alContinuar }: Props) {
  const scroll = useRef<HTMLDivElement>(null)
  const pegado = useRef(true)
  const suave = usarScrollSuave(scroll)
  const [separado, setSeparado] = useState(false) // true si el usuario subió: se muestra «Ir al final»

  // Baja al final al abrir el chat y mientras llega texto, salvo que el usuario haya subido.
  useEffect(() => {
    pegado.current = true
    setSeparado(false)
  }, [chat.clave])
  const irAlFinal = () => {
    const s = scroll.current
    if (!s) return
    pegado.current = true
    setSeparado(false)
    if (suave.current) suave.current.scrollTo(s.scrollHeight, { duration: 0.8 })
    else s.scrollTo({ top: s.scrollHeight, behavior: 'smooth' })
  }
  useEffect(() => {
    const s = scroll.current
    if (s && pegado.current) s.scrollTop = s.scrollHeight
  }, [conv?.mensajes, chat.clave])

  const mensajes = conv?.mensajes ?? []
  return (
    <main className="conversacion" key={chat.clave}>
      <header className="cabecera">
        <Marca agente={chat.agente} tam={22} />
        <div>
          <h2>{titulo}</h2>
          <small><Icono nombre="carpeta" tam={11} /> <span className="ruta" title={chat.cwd}>{chat.cwd || 'Sin carpeta'}</span> <span>· {chat.agente === 'claude' ? 'Claude Code' : 'Codex'}</span></small>
        </div>
        {conv?.enCurso && <span className="trabajando"><i className="pulso" /> Trabajando…</span>}
        {chat.cwd && <span className="etiqueta">{proyectoDe(chat.cwd)}</span>}
        {chat.id && <MenuContinuar agente={chat.agente} alElegir={alContinuar} />}
        <button className="boton-continuar" onClick={() => window.alert("El navegador del proyecto est? disponible en la aplicaci?n de escritorio.")} title="Navegador del proyecto"><Icono nombre="globo" tam={13} /> <span className="txt">Web</span></button>
      </header>

      <div className="mensajes" ref={scroll} role="log" aria-live="polite" aria-label="Conversación"
        onScroll={(e) => {
          const s = e.currentTarget
          pegado.current = s.scrollHeight - s.scrollTop - s.clientHeight < 80
          setSeparado(!pegado.current)
        }}>
        <div className="columna">
          {conv?.cargando && <div className="cargando-chat"><span /><span /><span /></div>}
          {conv && !conv.cargando && !conv.enCurso && !mensajes.length && !conv.error && <p className="chat-vacio">Este chat no tiene mensajes legibles todavía.</p>}
          {mensajes.map((m, i) => (
            <Burbuja key={m.id} mensaje={m} agente={m.agente ?? chat.agente} escribiendo={conv?.enCurso && i === mensajes.length - 1 && m.rol === 'agente'} alEditar={conv?.enCurso ? undefined : alEditar} vista={vista} />
          ))}
          {conv?.enCurso && mensajes.at(-1)?.rol === 'usuario' && (
            <div className="mensaje agente"><Marca agente={conv.agenteTurno ?? chat.agente} tam={26} /><div className="pensando"><span /><span /><span /></div></div>
          )}
          {conv?.permisos?.map((p) => <TarjetaPermiso key={p.id} permiso={p} alResponder={(si) => alPermiso(p.id, si)} />)}
          {conv?.error && <div className="aviso-error" role="alert">{conv.error}</div>}
        </div>
      </div>
      <div className="pie">
        {separado && <button className="ir-al-final" onClick={irAlFinal} title="Ir al último mensaje"><Icono nombre="flecha" tam={12} /> {conv?.enCurso ? 'Respondiendo…' : 'Ir al final'}</button>}
        {pie}
      </div>
    </main>
  )
}
