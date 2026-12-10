/** Referencia de comandos: todos los de cada agente con lo que hace cada uno. Clic = escribirlo en el chat. */
import { useState } from 'react'
import type { AgenteId, ComandoCLI, Skill } from '@shared/tipos'
import { listaComandos } from '../comandos'
import { Modal } from './Dialogo'
import { Icono, Marca } from './Icono'

interface Props {
  agente: AgenteId
  skills: Skill[]
  comandos: ComandoCLI[]
  alUsar: (texto: string) => void
  alCerrar: () => void
}

const ORIGEN = { app: 'CheckAgent', cli: 'Comando', skill: 'Skill' }

export function GestorComandos({ agente: inicial, skills, comandos, alUsar, alCerrar }: Props) {
  const [agente, setAgente] = useState(inicial)
  const [busqueda, setBusqueda] = useState('')
  const q = busqueda.toLowerCase()
  const lista = listaComandos(agente, skills, comandos)
    .filter((c) => !q || c.nombre.toLowerCase().includes(q) || c.descripcion.toLowerCase().includes(q))
    .sort((a, b) => Number(!a.nombre.toLowerCase().includes(q)) - Number(!b.nombre.toLowerCase().includes(q)))

  return (
    <Modal titulo="Comandos" clase="gestor comandos" alCerrar={alCerrar}>
      <p className="nota">Leídos de las propias CLIs. Escribe «/» en el chat para usarlos, o pulsa uno para ponerlo en la caja.
        {agente === 'codex' && ' Codex no interpreta «/» al ejecutar: CheckAgent envía el equivalente.'}</p>
      <div className="gestor-acciones">
        {(['claude', 'codex'] as AgenteId[]).map((a) => (
          <button key={a} className={agente === a ? 'activo' : ''} onClick={() => setAgente(a)}>
            <Marca agente={a} tam={14} /> {a === 'claude' ? 'Claude Code' : 'Codex'}
          </button>
        ))}
        <span className="hueco" />
        <span className="nota">{lista.length}</span>
      </div>
      <label className="buscador">
        <Icono nombre="buscar" />
        <input autoFocus placeholder="Buscar por nombre o por lo que hace…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      </label>
      <ul className="gestor-lista">
        {lista.map((c) => (
          <li key={c.origen + c.nombre}>
            <button className="gestor-fila fila-comando" title="Escribirlo en el chat"
              onClick={() => alUsar(c.origen === 'skill' ? c.texto : `/${c.nombre}${c.argumento ? ' ' : ''}`)}>
              <div>
                <b>{c.origen === 'skill' ? '$' : '/'}{c.nombre}</b>{c.argumento && <i> {c.argumento}</i>}
                <small>{c.descripcion || 'Sin descripción'}</small>
              </div>
              <em className={`origen origen-${c.origen}`}>{ORIGEN[c.origen]}</em>
            </button>
          </li>
        ))}
        {!lista.length && <p className="vacio">Ningún comando coincide.</p>}
      </ul>
    </Modal>
  )
}
