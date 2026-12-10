/** Tareas programadas: lista con estado, ejecutar ya, editar, eliminar y formulario de alta. */
import { useEffect, useState } from 'react'
import type { AgenteId, Tarea, TareaNueva } from '@shared/tipos'
import { Modal, type Pregunta } from './Dialogo'
import { Icono, Marca } from './Icono'

interface Props {
  confirmar: (p: Pregunta) => Promise<boolean>
  alCerrar: () => void
}

const DIAS: [number, string][] = [[1, 'L'], [2, 'M'], [3, 'X'], [4, 'J'], [5, 'V'], [6, 'S'], [0, 'D']]
const NUEVA: TareaNueva = { nombre: '', prompt: '', agente: 'claude', cwd: '', accesoTotal: false, frecuencia: 'diaria', hora: '09:00', dias: [1, 2, 3, 4, 5], cadaMin: 60, fecha: '', activa: true }

const hhmm = (d: Date) => d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })

/** «Hoy 18:30», «Mañana 09:00» o «12 dic 09:00». */
function cuando(ms: number) {
  const d = new Date(ms)
  const dias = Math.round((new Date(ms).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5)
  const dia = dias === 0 ? 'Hoy' : dias === 1 ? 'Mañana' : d.toLocaleDateString('es', { day: 'numeric', month: 'short' })
  return `${dia} ${hhmm(d)}`
}

function frecuenciaDe(t: Tarea) {
  if (t.frecuencia === 'una-vez') return 'Una vez'
  if (t.frecuencia === 'intervalo') return `Cada ${t.cadaMin} min`
  if (t.frecuencia === 'diaria') return `Cada día a las ${t.hora}`
  return `${DIAS.filter(([n]) => t.dias?.includes(n)).map(([, l]) => l).join(' ')} a las ${t.hora}`
}

export function GestorTareas({ confirmar, alCerrar }: Props) {
  const [tareas, setTareas] = useState<Tarea[] | null>(null)
  const [form, setForm] = useState<TareaNueva | null>(null)
  const [error, setError] = useState('')
  const cargar = () => window.api.tareas.listar().then(setTareas)
  useEffect(() => {
    cargar()
    return window.api.tareas.alCambiar(cargar)
  }, [])

  const hacer = async (f: () => Promise<unknown>) => {
    setError('')
    try {
      await f()
    } catch (e) {
      setError(String((e as Error).message ?? e).replace(/^Error invoking remote method '\w+': (Error: )?/, ''))
    }
  }
  const guardar = (t: TareaNueva) => hacer(async () => (setTareas(await window.api.tareas.guardar(t)), setForm(null)))
  const alternar = (t: Tarea) => hacer(async () => setTareas(await window.api.tareas.guardar({ ...t, activa: !t.activa })))
  const quitar = async (t: Tarea) => {
    if (await confirmar({ mensaje: `¿Eliminar la tarea «${t.nombre}»?`, boton: 'Eliminar' }))
      hacer(async () => setTareas(await window.api.tareas.eliminar(t.id)))
  }

  return (
    <Modal titulo="Tareas programadas" clase="gestor tareas" alCerrar={alCerrar}>
      {form ? (
        <FormTarea inicial={form} error={error} alGuardar={guardar} alCancelar={() => (setError(''), setForm(null))} />
      ) : (
        <>
          <p className="nota">Se lanzan solas a su hora mientras CheckAgent esté abierta (o en la bandeja).</p>
          <div className="gestor-acciones">
            <button onClick={() => setForm(NUEVA)}><Icono nombre="mas" tam={14} /> Nueva tarea</button>
          </div>
          {error && <p className="error-gestor" role="alert">{error}</p>}
          <ul className="gestor-lista">
            {tareas === null && <p className="vacio">Cargando…</p>}
            {tareas?.length === 0 && <p className="vacio">No hay tareas programadas. Crea una para que un agente trabaje por ti a una hora fija.</p>}
            {tareas?.map((t) => (
              <li key={t.id} className={`gestor-fila tarea-fila ${t.activa ? '' : 'pausada'}`}>
                <Marca agente={t.agente} tam={16} />
                <div>
                  <strong>{t.nombre}</strong>
                  <small>{frecuenciaDe(t)}{t.activa && t.proxima ? ` · Próxima: ${cuando(t.proxima)}` : ' · Pausada'}</small>
                  {t.ultima && (
                    <small className={t.ultima.ok ? 'tarea-ok' : 'tarea-mal'} title={t.ultima.resumen}>
                      {t.ultima.ok ? '✓' : '✗'} {cuando(t.ultima.fecha)} · {t.ultima.resumen}
                    </small>
                  )}
                </div>
                <button role="switch" aria-checked={t.activa} aria-label={`${t.activa ? 'Pausar' : 'Activar'} ${t.nombre}`}
                  className={`toggle ${t.activa ? 'on' : ''}`} onClick={() => alternar(t)} />
                <button className="papelera" title="Ejecutar ahora" aria-label={`Ejecutar ${t.nombre} ahora`} onClick={() => hacer(() => window.api.tareas.ejecutar(t.id))}>▶</button>
                <button className="papelera" title="Editar" aria-label={`Editar ${t.nombre}`} onClick={() => setForm(t)}><Icono nombre="editar" tam={14} /></button>
                <button className="papelera" title="Eliminar" aria-label={`Eliminar ${t.nombre}`} onClick={() => quitar(t)}><Icono nombre="papelera" tam={14} /></button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  )
}

function FormTarea({ inicial, error, alGuardar, alCancelar }: { inicial: TareaNueva; error: string; alGuardar: (t: TareaNueva) => void; alCancelar: () => void }) {
  const [t, setT] = useState(inicial)
  const [fallo, setFallo] = useState('')
  const poner = <K extends keyof TareaNueva>(k: K, v: TareaNueva[K]) => setT({ ...t, [k]: v })
  const elegir = async () => {
    const c = await window.api.elegirCarpeta()
    if (c) poner('cwd', c)
  }
  const alternarDia = (d: number) => poner('dias', t.dias?.includes(d) ? t.dias.filter((x) => x !== d) : [...(t.dias ?? []), d])

  const enviar = (e: React.FormEvent) => {
    e.preventDefault()
    if (!t.cwd) return setFallo('Elige la carpeta de trabajo.')
    if (t.frecuencia === 'semanal' && !t.dias?.length) return setFallo('Elige al menos un día.')
    setFallo('')
    alGuardar(t)
  }

  return (
    <form className="form-skill form-tarea" onSubmit={enviar}>
      <h4>{t.id ? 'Editar tarea' : 'Nueva tarea'}</h4>
      <input required autoFocus aria-label="Nombre" placeholder="Nombre" value={t.nombre} onChange={(e) => poner('nombre', e.target.value)} />
      <textarea required rows={5} aria-label="Prompt" placeholder="Qué debe hacer el agente…" value={t.prompt} onChange={(e) => poner('prompt', e.target.value)} />
      <div className="gestor-acciones" role="group" aria-label="Agente">
        {(['claude', 'codex'] as AgenteId[]).map((a) => (
          <button type="button" key={a} className={t.agente === a ? 'activo' : ''} onClick={() => poner('agente', a)}>
            <Marca agente={a} tam={14} /> {a === 'claude' ? 'Claude Code' : 'Codex'}
          </button>
        ))}
      </div>
      <div className="gestor-acciones">
        <input readOnly aria-label="Carpeta" placeholder="Carpeta de trabajo" value={t.cwd} onClick={elegir} />
        <button type="button" onClick={elegir}><Icono nombre="carpeta" tam={14} /> Elegir…</button>
      </div>
      <label className="tarea-check"><input type="checkbox" checked={t.accesoTotal} onChange={(e) => poner('accesoTotal', e.target.checked)} /> Acceso completo (sin pedir permisos)</label>
      <div className="gestor-acciones">
        <select aria-label="Frecuencia" value={t.frecuencia} onChange={(e) => poner('frecuencia', e.target.value as TareaNueva['frecuencia'])}>
          <option value="una-vez">Una vez</option>
          <option value="diaria">Cada día</option>
          <option value="semanal">Cada semana</option>
          <option value="intervalo">Cada N minutos</option>
        </select>
        {t.frecuencia === 'una-vez' && <input required type="datetime-local" aria-label="Fecha y hora" value={t.fecha ?? ''} onChange={(e) => poner('fecha', e.target.value)} />}
        {(t.frecuencia === 'diaria' || t.frecuencia === 'semanal') && <input required type="time" aria-label="Hora" value={t.hora ?? ''} onChange={(e) => poner('hora', e.target.value)} />}
        {t.frecuencia === 'intervalo' && (
          <label className="tarea-check">Cada <input required type="number" min={1} aria-label="Minutos" value={t.cadaMin ?? ''} onChange={(e) => poner('cadaMin', Number(e.target.value))} /> min</label>
        )}
      </div>
      {t.frecuencia === 'semanal' && (
        <div className="pestanas-g tarea-dias" role="group" aria-label="Días">
          {DIAS.map(([n, l]) => (
            <button type="button" key={n} className={t.dias?.includes(n) ? 'activo' : ''} aria-pressed={!!t.dias?.includes(n)} onClick={() => alternarDia(n)}>{l}</button>
          ))}
        </div>
      )}
      {(fallo || error) && <p className="error-gestor" role="alert">{fallo || error}</p>}
      <div className="gestor-acciones">
        <span className="hueco" />
        <button type="button" onClick={alCancelar}>Cancelar</button>
        <button type="submit">Guardar</button>
      </div>
    </form>
  )
}
