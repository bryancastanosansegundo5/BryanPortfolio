/** Buscador global tipo paleta (Ctrl+K): chats, skills, comandos y acciones de la app. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ComandoCLI, Skill } from '@shared/tipos'
import type { ChatUI } from '../usarChats'
import { bonito } from '../atajos'
import { Icono, Marca } from './Icono'

interface Accion { id: string; nombre: string; atajo?: string; ejecutar: () => void }

interface Props {
  chats: ChatUI[]
  nombreDe: (c: ChatUI) => string
  skills: Skill[]
  comandos: ComandoCLI[]
  acciones: Accion[]
  alAbrirChat: (c: ChatUI) => void
  alUsarTexto: (texto: string) => void
  alCerrar: () => void
}

type Tipo = 'chat' | 'skill' | 'comando' | 'accion'
interface Item { clave: string; tipo: Tipo; titulo: string; sub: string; extra?: React.ReactNode; ejecutar: () => void }

const PESTANAS = [['todo', 'Todo'], ['chat', 'Chats'], ['skill', 'Skills'], ['comando', 'Comandos'], ['accion', 'Acciones']] as const
const TITULOS: Record<Tipo, string> = { chat: 'Chats', skill: 'Skills', comando: 'Comandos', accion: 'Acciones' }
const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function Buscador({ chats, nombreDe, skills, comandos, acciones, alAbrirChat, alUsarTexto, alCerrar }: Props) {
  const [texto, setTexto] = useState('')
  const [pestana, setPestana] = useState(0)
  const [sel, setSel] = useState(0)
  const entrada = useRef<HTMLInputElement>(null)
  const lista = useRef<HTMLDivElement>(null)

  const items = useMemo<Item[]>(() => {
    const usar = (t: string) => () => alUsarTexto(t)
    return [
      ...[...chats].sort((a, b) => b.actualizado - a.actualizado).map((c): Item => ({
        clave: `c:${c.clave}`, tipo: 'chat', titulo: nombreDe(c), sub: c.cwd, extra: <Marca agente={c.agente} tam={14} />, ejecutar: () => alAbrirChat(c)
      })),
      ...skills.map((s): Item => ({
        clave: `s:${s.nombre}`, tipo: 'skill', titulo: s.nombre, sub: s.descripcion,
        extra: <span className="skill-agentes">{s.agentes.map((a) => <Marca key={a} agente={a} tam={14} />)}</span>,
        ejecutar: usar(`${s.agentes.includes('claude') ? '/' : '$'}${s.nombre} `)
      })),
      ...comandos.map((c): Item => ({
        clave: `k:${c.agente}:${c.nombre}`, tipo: 'comando', titulo: `/${c.nombre}`, sub: c.descripcion,
        extra: <Marca agente={c.agente} tam={14} />, ejecutar: usar(`/${c.nombre} `)
      })),
      ...acciones.map((a): Item => ({
        clave: `a:${a.id}`, tipo: 'accion', titulo: a.nombre, sub: '', extra: a.atajo ? <kbd>{bonito(a.atajo)}</kbd> : null, ejecutar: a.ejecutar
      }))
    ]
  }, [chats, nombreDe, skills, comandos, acciones, alAbrirChat, alUsarTexto])

  const secciones = useMemo(() => {
    const q = sinTildes(texto.trim())
    const tipo = pestana ? PESTANAS[pestana][0] : null
    const limite = tipo ? 30 : 8
    if (!q && !tipo) {
      const recientes = items.filter((i) => i.tipo === 'chat').slice(0, 8)
      return [['Recientes', [...recientes, ...items.filter((i) => i.tipo === 'accion')]]] as [string, Item[]][]
    }
    const coincide = (i: Item) => !q || sinTildes(`${i.titulo} ${i.sub}`).includes(q)
    return (Object.keys(TITULOS) as Tipo[])
      .filter((t) => !tipo || t === tipo)
      .map((t): [string, Item[]] => [TITULOS[t], items.filter((i) => i.tipo === t && coincide(i)).slice(0, limite)])
      .filter(([, l]) => l.length)
  }, [items, texto, pestana])

  const planas = secciones.flatMap(([, l]) => l)
  useEffect(() => { setSel(0) }, [texto, pestana])
  useEffect(() => { lista.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }) }, [sel, secciones])

  const elegir = (i?: Item) => i && (alCerrar(), i.ejecutar())
  const tecla = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const { selectionStart: ini, selectionEnd: fin, value } = e.currentTarget
    const cambiarPestana = (d: number) => (e.preventDefault(), setPestana((pestana + d + PESTANAS.length) % PESTANAS.length))
    if (e.key === 'Escape') (e.preventDefault(), alCerrar())
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (planas.length) setSel((sel + (e.key === 'ArrowDown' ? 1 : -1) + planas.length) % planas.length)
    } else if (e.key === 'ArrowRight' && ini === value.length && fin === ini) cambiarPestana(1)
    else if (e.key === 'ArrowLeft' && ini === 0 && fin === 0) cambiarPestana(-1)
    else if (e.key === 'Enter') (e.preventDefault(), elegir(planas[sel]))
  }

  let n = -1
  return createPortal(
    <div className="velo velo-buscador" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <div className="modal buscador-global" role="dialog" aria-label="Buscador">
        <label className="buscador">
          <Icono nombre="buscar" />
          <input ref={entrada} autoFocus role="combobox" aria-expanded aria-controls="buscador-lista" aria-label="Buscar"
            placeholder="Buscar chats, skills, comandos y acciones…" value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={tecla} />
        </label>
        <div className="pestanas-g" role="tablist">
          {PESTANAS.map(([id, nombre], i) => (
            <button key={id} role="tab" aria-selected={i === pestana} className={i === pestana ? 'activo' : ''}
              tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => (setPestana(i), entrada.current?.focus())}>{nombre}</button>
          ))}
        </div>
        <div className="buscador-resultados" id="buscador-lista" role="listbox" ref={lista}>
          {secciones.map(([titulo, l]) => (
            <section key={titulo}>
              <h4>{titulo}</h4>
              {l.map((i) => {
                const idx = ++n
                return (
                  <div key={i.clave} role="option" aria-selected={idx === sel} className={`buscador-item ${idx === sel ? 'sel' : ''}`}
                    onMouseMove={() => idx !== sel && setSel(idx)} onMouseDown={(e) => e.preventDefault()} onClick={() => elegir(i)}>
                    <b>{i.titulo}</b>
                    {i.sub && <small>{i.sub}</small>}
                    {i.extra}
                  </div>
                )
              })}
            </section>
          ))}
          {!planas.length && <p className="vacio">Sin resultados.</p>}
        </div>
        <footer className="buscador-pie">
          <span><kbd>↑</kbd><kbd>↓</kbd> moverse</span>
          <span><kbd>←</kbd><kbd>→</kbd> sección</span>
          <span><kbd>Enter</kbd> abrir</span>
          <span><kbd>Esc</kbd> cerrar</span>
        </footer>
      </div>
    </div>,
    document.body
  )
}
