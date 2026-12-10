/** Ventana para limpiar proyectos y chats: lista con papelera en cada fila. */
import { useState } from 'react'
import type { ChatUI } from '../usarChats'
import { Modal } from './Dialogo'
import { Icono, Marca } from './Icono'

interface Props {
  chats: ChatUI[]
  nombreDe: (c: ChatUI) => string
  nombreProyecto: (cwd: string) => string
  emojiDe: (cwd: string) => string | undefined
  /** Pide confirmación y elimina. */
  alEliminar: (chats: ChatUI[], que: string) => void
  alCerrar: () => void
}

export function GestorEliminar({ chats, nombreDe, nombreProyecto, emojiDe, alEliminar, alCerrar }: Props) {
  const [abiertos, setAbiertos] = useState<string[]>([])
  const [busqueda, setBusqueda] = useState('')

  const conId = chats.filter((c) => c.id)
  const mapa = new Map<string, ChatUI[]>()
  for (const c of conId) mapa.set(c.cwd, [...(mapa.get(c.cwd) ?? []), c])
  const q = busqueda.toLowerCase()
  const proyectos = [...mapa].map(([cwd, lista]) => ({ cwd, nombre: cwd ? nombreProyecto(cwd) : 'Sin carpeta', lista }))
    .filter((p) => !q || [p.nombre, p.cwd, ...p.lista.map(nombreDe)].some((t) => t.toLowerCase().includes(q)))
    .sort((a, b) => a.nombre.localeCompare(b.nombre))

  const alternar = (cwd: string) => setAbiertos((a) => (a.includes(cwd) ? a.filter((x) => x !== cwd) : [...a, cwd]))

  return (
    <Modal titulo="Eliminar proyectos y chats" clase="gestor" alCerrar={alCerrar}>
      <p className="nota">Se mueven a la papelera los ficheros de sesión de Claude Code y Codex. Las carpetas de tus proyectos no se tocan.</p>
      <label className="buscador">
        <Icono nombre="buscar" />
        <input autoFocus placeholder="Filtrar…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      </label>
      <ul className="gestor-lista">
        {proyectos.map((p) => (
          <li key={p.cwd}>
            <div className="gestor-fila proyecto-fila">
              <button className="gestor-nombre" onClick={() => alternar(p.cwd)} title={p.cwd}>
                <span className={`chevron ${abiertos.includes(p.cwd) ? 'abierto' : ''}`}><Icono nombre="flecha" tam={12} /></span>
                <span>{emojiDe(p.cwd) ?? <Icono nombre="carpeta" tam={13} />}</span>
                <strong>{p.nombre}</strong>
                <small>{p.cwd}</small>
                <em>{p.lista.length}</em>
              </button>
              <button className="papelera" title="Eliminar el proyecto (todos sus chats)"
                onClick={() => alEliminar(p.lista, `el proyecto «${p.nombre}» (${p.lista.length} chat${p.lista.length > 1 ? 's' : ''})`)}>
                <Icono nombre="papelera" tam={15} />
              </button>
            </div>
            {abiertos.includes(p.cwd) && p.lista.map((c) => (
              <div key={c.clave} className="gestor-fila chat-fila">
                <Marca agente={c.agente} tam={14} />
                <span className="gestor-titulo">{nombreDe(c)}</span>
                <small>{new Date(c.actualizado).toLocaleDateString()}</small>
                <button className="papelera" title="Eliminar este chat" onClick={() => alEliminar([c], `«${nombreDe(c)}»`)}>
                  <Icono nombre="papelera" tam={14} />
                </button>
              </div>
            ))}
          </li>
        ))}
        {!proyectos.length && <p className="vacio">Nada que eliminar.</p>}
      </ul>
    </Modal>
  )
}
