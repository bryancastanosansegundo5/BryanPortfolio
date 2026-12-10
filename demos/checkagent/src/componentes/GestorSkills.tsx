/** Skills compartidas por los dos agentes: listar, añadir (carpeta con SKILL.md), crear y quitar. */
import { useEffect, useState } from 'react'
import type { Skill } from '@shared/tipos'
import { Modal, type Pregunta } from './Dialogo'
import { Icono, Marca } from './Icono'

interface Props {
  confirmar: (p: Pregunta) => Promise<boolean>
  alCambiar: () => void
  alCerrar: () => void
}

export function GestorSkills({ confirmar, alCambiar, alCerrar }: Props) {
  return (
    <Modal titulo="Skills" clase="gestor" alCerrar={alCerrar}>
      <CuerpoSkills confirmar={confirmar} alCambiar={alCambiar} />
    </Modal>
  )
}

/** Contenido de la gestión de skills (reutilizado en «Plugins y conectores»). */
export function CuerpoSkills({ confirmar, alCambiar }: Omit<Props, 'alCerrar'>) {
  const [skills, setSkills] = useState<Skill[] | null>(null)
  const [creando, setCreando] = useState(false)
  const [error, setError] = useState('')
  const cargar = () => window.api.skills().then(setSkills)
  useEffect(() => void cargar(), [])

  const hacer = async (f: () => Promise<unknown>) => {
    setError('')
    try {
      await f()
      await cargar()
      alCambiar()
    } catch (e) {
      setError(String((e as Error).message ?? e).replace(/^Error invoking remote method '\w+': (Error: )?/, ''))
    }
  }

  const quitar = async (s: Skill) => {
    if (await confirmar({ mensaje: `¿Quitar la skill «${s.nombre}»?`, detalle: 'Se mueve a la papelera en los dos agentes.', boton: 'Quitar' }))
      hacer(() => window.api.eliminarSkill(s.nombre))
  }

  return (
    <>
      <p className="nota">El mismo SKILL.md sirve a los dos agentes. Se invocan con <code>/nombre</code> en Claude y <code>$nombre</code> en Codex (escribe «/» en el chat).</p>
      <div className="gestor-acciones">
        <button onClick={() => hacer(() => window.api.instalarSkill())}><Icono nombre="carpeta" tam={14} /> Añadir desde carpeta</button>
        <button onClick={() => setCreando(!creando)}><Icono nombre="mas" tam={14} /> Crear skill</button>
      </div>
      {creando && <FormSkill alCrear={(n, d, i) => hacer(async () => (await window.api.crearSkill(n, d, i), setCreando(false)))} />}
      {error && <p className="error-gestor">{error}</p>}
      <ul className="gestor-lista">
        {skills === null && <p className="vacio">Cargando…</p>}
        {skills?.length === 0 && <p className="vacio">No tienes skills instaladas.</p>}
        {skills?.map((s) => (
          <li key={s.nombre} className="gestor-fila skill-fila">
            <div>
              <strong>{s.nombre}</strong>
              <small>{s.descripcion}</small>
            </div>
            <span className="skill-agentes">{s.agentes.map((a) => <Marca key={a} agente={a} tam={14} />)}</span>
            <button className="papelera" title="Quitar" onClick={() => quitar(s)}><Icono nombre="papelera" tam={14} /></button>
          </li>
        ))}
      </ul>
    </>
  )
}

function FormSkill({ alCrear }: { alCrear: (nombre: string, descripcion: string, instrucciones: string) => void }) {
  const [nombre, setNombre] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [instrucciones, setInstrucciones] = useState('')
  return (
    <form className="form-skill" onSubmit={(e) => (e.preventDefault(), alCrear(nombre.trim(), descripcion.trim(), instrucciones))}>
      <input required autoFocus placeholder="nombre-en-minusculas" pattern="[a-z0-9][a-z0-9\-]*" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      <input required placeholder="Cuándo usarla (descripción)" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
      <textarea required rows={5} placeholder="Instrucciones para el agente…" value={instrucciones} onChange={(e) => setInstrucciones(e.target.value)} />
      <button type="submit">Crear en los dos agentes</button>
    </form>
  )
}
