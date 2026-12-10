/** «Plugins y conectores»: conectores MCP, plugins y skills de los dos agentes en una sola ventana. */
import { useEffect, useState } from 'react'
import type { AgenteId, Extension } from '@shared/tipos'
import { Modal, type Pregunta } from './Dialogo'
import { Icono, Marca, type NombreIcono } from './Icono'
import { CuerpoSkills } from './GestorSkills'

type Pestana = 'todo' | 'conectores' | 'plugins' | 'skills'

interface Props {
  confirmar: (p: Pregunta) => Promise<boolean>
  alCambiarSkills: () => void
  alCerrar: () => void
  pestanaInicial?: Pestana
}

const PESTANAS: [Pestana, string][] = [['todo', 'Todo'], ['conectores', 'Conectores'], ['plugins', 'Plugins'], ['skills', 'Skills']]
const TIPO: Record<Pestana, Extension['tipo'] | null> = { todo: null, conectores: 'conector', plugins: 'plugin', skills: 'skill' }
const ICONO: Record<Extension['tipo'], NombreIcono> = { conector: 'enlace', plugin: 'herramienta', skill: 'burbuja' }
const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const limpiar = (e: unknown) => String((e as Error).message ?? e).replace(/^Error invoking remote method '\w+': (Error: )?/, '')

export function GestorExtensiones({ confirmar, alCambiarSkills, alCerrar, pestanaInicial = 'todo' }: Props) {
  const [pestana, setPestana] = useState<Pestana>(pestanaInicial)
  const [lista, setLista] = useState<Extension[] | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [menu, setMenu] = useState(false)
  const [anadiendo, setAnadiendo] = useState(false)
  const [mensaje, setMensaje] = useState<{ texto: string; error: boolean } | null>(null)
  const cargar = () => window.api.extensiones.listar().then(setLista)
  useEffect(() => void cargar(), [])

  const quitar = async (x: Extension) => {
    if (!(await confirmar({ mensaje: `¿Quitar el conector «${x.nombre}»?`, boton: 'Quitar' }))) return
    try {
      await window.api.extensiones.quitarConector(x.nombre, x.agentes)
      await cargar()
    } catch (e) {
      setMensaje({ texto: limpiar(e), error: true })
    }
  }

  const q = sinTildes(busqueda)
  const tipo = TIPO[pestana]
  const visibles = (lista ?? []).filter((x) => (!tipo || x.tipo === tipo) && (!q || sinTildes(`${x.nombre} ${x.descripcion} ${x.origen}`).includes(q)))

  return (
    <Modal titulo="Plugins y conectores" clase="gestor extensiones" alCerrar={alCerrar}>
      <div className="ext-barra">
        <div className="pestanas-g" role="tablist">
          {PESTANAS.map(([id, nombre]) => (
            <button key={id} role="tab" aria-selected={id === pestana} className={id === pestana ? 'activo' : ''} onClick={() => (setPestana(id), setMenu(false))}>{nombre}</button>
          ))}
        </div>
        {pestana !== 'skills' && (
          <div className="ext-anadir">
            <button aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>Añadir <Icono nombre="plegar" tam={12} /></button>
            {menu && (
              <div className="ext-menu" role="menu">
                <button role="menuitem" onClick={() => (setMenu(false), setMensaje(null), setAnadiendo(true))}>Conector (MCP)…</button>
              </div>
            )}
          </div>
        )}
      </div>

      {pestana === 'skills' ? (
        <CuerpoSkills confirmar={confirmar} alCambiar={() => (cargar(), alCambiarSkills())} />
      ) : (
        <>
          <label className="buscador">
            <Icono nombre="buscar" />
            <input autoFocus aria-label="Buscar" placeholder="Buscar por nombre, descripción u origen…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </label>
          {anadiendo && <FormConector alHecho={(r) => (setAnadiendo(false), setMensaje(r), cargar())} alCancelar={() => setAnadiendo(false)} />}
          {mensaje && <pre className={mensaje.error ? 'error-gestor' : 'ext-salida'} role={mensaje.error ? 'alert' : 'status'}>{mensaje.texto}</pre>}
          <ul className="gestor-lista">
            {lista === null && <p className="vacio">Cargando…</p>}
            {lista && !visibles.length && <p className="vacio">Nada que mostrar.</p>}
            {visibles.map((x) => (
              <li key={`${x.tipo}:${x.nombre}:${x.origen}`} className="gestor-fila skill-fila">
                <Icono nombre={ICONO[x.tipo]} tam={16} />
                <div>
                  <strong>{x.nombre}</strong>
                  {x.descripcion && <small>{x.descripcion}</small>}
                </div>
                <em className="origen">{x.origen}</em>
                <span className="skill-agentes">{x.agentes.map((a) => <Marca key={a} agente={a} tam={14} />)}</span>
                {x.tipo === 'conector' && <button className="papelera" title="Quitar" aria-label={`Quitar ${x.nombre}`} onClick={() => quitar(x)}><Icono nombre="papelera" tam={14} /></button>}
              </li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  )
}

function FormConector({ alHecho, alCancelar }: { alHecho: (r: { texto: string; error: boolean }) => void; alCancelar: () => void }) {
  const [nombre, setNombre] = useState('')
  const [destino, setDestino] = useState('')
  const [agentes, setAgentes] = useState<AgenteId[]>(['claude', 'codex'])
  const [ocupado, setOcupado] = useState(false)
  const alternar = (a: AgenteId) => setAgentes(agentes.includes(a) ? agentes.filter((x) => x !== a) : [...agentes, a])

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    setOcupado(true)
    try {
      alHecho({ texto: (await window.api.extensiones.anadirConector({ nombre: nombre.trim(), destino: destino.trim(), agentes })) || 'Conector añadido.', error: false })
    } catch (err) {
      alHecho({ texto: limpiar(err), error: true })
    }
  }

  return (
    <form className="form-skill" onSubmit={enviar}>
      <input required autoFocus aria-label="Nombre del conector" placeholder="nombre-del-conector" pattern="[A-Za-z0-9_\-]+" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      <input required aria-label="URL o comando" placeholder="URL (https://…) o comando del servidor MCP" value={destino} onChange={(e) => setDestino(e.target.value)} />
      <div className="gestor-acciones">
        {(['claude', 'codex'] as AgenteId[]).map((a) => (
          <label key={a} className="tarea-check">
            <input type="checkbox" checked={agentes.includes(a)} onChange={() => alternar(a)} /> <Marca agente={a} tam={14} /> {a === 'claude' ? 'Claude Code' : 'Codex'}
          </label>
        ))}
        <span className="hueco" />
        <button type="button" onClick={alCancelar}>Cancelar</button>
        <button type="submit" disabled={ocupado || !agentes.length}>{ocupado ? 'Añadiendo…' : 'Añadir conector'}</button>
      </div>
    </form>
  )
}
