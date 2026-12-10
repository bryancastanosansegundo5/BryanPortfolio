/**
 * Panel derecho de un chat: une las secciones del panel de Claude Code (Entorno, Instrucciones, Memoria,
 * Contexto, Conectores, Resultados, Cambios) y del de Codex (Cambios, Subagentes, Fuentes).
 * Las secciones vacías no se muestran.
 */
import { useEffect, useState } from 'react'
import type { PanelInfo } from '@shared/tipos'
import type { ChatUI } from '../usarChats'
import type { Lateral } from '../usarLaterales'
import { ConsolaGit } from './ConsolaGit'
import { CommitRapido } from './CommitRapido'
import { EditorTexto } from './EditorTexto'
import { VisorDiff } from './VisorDiff'
import { Icono } from './Icono'

const k = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n))
const nombreArchivo = (ruta: string) => ruta.split(/[\\/]/).pop() ?? ruta

/** Sección plegable (el estado se recuerda); la explicación sale al pasar el ratón por el título. */
function Seccion({ titulo, desc, extra, children }: { titulo: string; desc: string; extra?: React.ReactNode; children: React.ReactNode }) {
  const clave = `panel-cerrada:${titulo}`
  const [abierta, setAbierta] = useState(() => localStorage.getItem(clave) !== '1')
  const alternar = () => setAbierta((a) => (localStorage.setItem(clave, a ? '1' : '0'), !a))
  return (
    <section className="panel-seccion">
      <h4 title={desc} onClick={alternar}>
        <span className="tit"><span className={`chevron ${abierta ? 'abierto' : ''}`}><Icono nombre="flecha" tam={10} /></span>{titulo}</span>
        {extra && <span className="extra" onClick={(e) => e.stopPropagation()}>{extra}</span>}
      </h4>
      {abierta && children}
    </section>
  )
}

/** Chats laterales del chat abierto: se retoman o se borran desde el panel. */
export interface LateralesPanel { lista: Lateral[]; abiertos: string[]; abrir: (id: string) => void; eliminar: (id: string) => void }

export function PanelDerecho({ chat, autocompact, enCurso, carpetas, alCarpeta, laterales }: { chat: ChatUI; autocompact: number; enCurso: boolean; carpetas: string[]; alCarpeta: (ruta: string, si: boolean) => void; laterales: LateralesPanel }) {
  const [editando, setEditando] = useState<string | null>(null)
  const [verDiff, setVerDiff] = useState<string | null>(null)
  const [consola, setConsola] = useState(false)
  const [recarga, setRecarga] = useState(0) // sube al ejecutar algo en la consola de git: vuelve a leer los cambios
  const [datos, setDatos] = useState<{ clave: string; info: PanelInfo } | null>(null)
  // Subagentes quitados de la lista (solo se ocultan de la vista; el historial del chat no se toca).
  const claveOcultos = `subagentes-ocultos:${chat.id}`
  const [ocultos, setOcultos] = useState<string[]>([])
  useEffect(() => setOcultos(JSON.parse(localStorage.getItem(claveOcultos) ?? '[]')), [claveOcultos])
  const ocultar = (ids: string[]) => {
    const nuevos = [...new Set([...ocultos, ...ids])]
    localStorage.setItem(claveOcultos, JSON.stringify(nuevos))
    setOcultos(nuevos)
  }
  // Se recarga al cambiar de chat y cuando termina un turno (con un turno en marcha solo si aún no hay datos de este chat).
  useEffect(() => {
    if (!chat.id || (enCurso && datos?.clave === chat.clave)) return
    let vivo = true
    window.api.panel(chat).then((info) => vivo && setDatos({ clave: chat.clave, info })).catch(() => vivo && setDatos(null))
    return () => void (vivo = false)
  }, [chat.clave, chat.id, chat.actualizado, enCurso, recarga])

  if (!chat.id) return <aside className="panel-derecho"><header className="panel-cab">Detalles</header><p className="vacio">El panel aparece cuando el chat tiene su primera respuesta.</p></aside>
  // No se muestran datos de otro chat mientras carga el nuevo.
  const info = datos?.clave === chat.clave ? datos.info : null
  if (!info) return <aside className="panel-derecho"><header className="panel-cab">Detalles</header><div className="esqueleto" /><div className="esqueleto" /></aside>

  const abrir = (ruta: string) => window.api.abrirArchivo(ruta)
  const idSub = (s: { tipo: string; descripcion: string }) => `${s.tipo}|${s.descripcion}`
  const visibles = info.subagentes.filter((s) => !ocultos.includes(idSub(s)))
  // Con /autocompact activo, la barra se mide contra ese umbral (0 = ventana del agente).
  const ventana = autocompact || info.contexto?.ventana || 0
  const pct = info.contexto && ventana ? Math.min(100, Math.round((info.contexto.usado / ventana) * 100)) : null

  return (
    <aside className="panel-derecho">
      <header className="panel-cab">Detalles</header>
      {editando && <EditorTexto ruta={editando} alCerrar={() => setEditando(null)} />}
      {consola && <ConsolaGit cwd={info.cwd} rama={info.rama} alCambio={() => setRecarga((n) => n + 1)} alCerrar={() => setConsola(false)} />}
      {verDiff && info.cambios && <VisorDiff cwd={info.cwd} archivos={info.cambios.lista} inicial={verDiff} alCerrar={() => setVerDiff(null)} />}
      <Seccion titulo="Entorno" desc="Dónde se ejecuta el chat: equipo, carpeta del proyecto, carpetas añadidas y rama de git.">
        <div className="panel-fila"><Icono nombre="terminal" tam={13} /> Este equipo <small>{info.equipo}</small></div>
        {info.cwd && <button className="panel-fila" onClick={() => window.api.abrirEn('explorador', info.cwd)} title={info.cwd}><Icono nombre="carpeta" tam={13} /> {nombreArchivo(info.cwd)}</button>}
        {carpetas.map((c) => (
          <div key={c} className="panel-fila" title={c}>
            <Icono nombre="carpeta" tam={13} />
            <button className="panel-abrir" onClick={() => window.api.abrirEn('explorador', c)}>{nombreArchivo(c)}</button>
            <button className="panel-quitar" title="Quitar carpeta" onClick={() => alCarpeta(c, false)}>×</button>
          </div>
        ))}
        <button className="panel-fila tenue" onClick={async () => { const c = await window.api.elegirCarpeta(); if (c) alCarpeta(c, true) }}>
          <Icono nombre="mas" tam={13} /> Añadir carpeta
        </button>
        {info.rama && <div className="panel-fila"><Icono nombre="enlace" tam={13} /> {info.rama}</div>}
      </Seccion>

      {pct !== null && info.contexto && (
        <Seccion titulo="Contexto" desc="Cuánta memoria de la conversación llevas gastada; al llenarse el agente compacta o pierde detalle." extra={`${pct}%`}>
          <div className="barra-contexto"><i style={{ width: `${pct}%` }} className={pct > 80 ? 'alto' : ''} /></div>
          <small className="panel-nota">{k(info.contexto.usado)} de {k(ventana)} tokens
            {info.contexto.compactaciones > 0 && ` · ${info.contexto.compactaciones} compactación${info.contexto.compactaciones > 1 ? 'es' : ''}`}
            {autocompact ? ' · autocompact' : chat.agente === 'claude' && ' · ventana estimada'}</small>
        </Seccion>
      )}

      {info.cambios && (
        <Seccion titulo="Cambios" desc="Archivos del proyecto modificados y sin commitear. Pulsa los números para ver el diff; el icono abre la consola de git." extra={<><button className="panel-num" title="Ver el diff de todos los archivos" onClick={() => (info.cambios!.lista[0] ? setVerDiff(info.cambios!.lista[0].ruta) : window.api.abrirEn('vscode', info.cwd))}><b className="mas">+{info.cambios.anadidas}</b><b className="menos">−{info.cambios.quitadas}</b></button><button className="panel-icono" title="Consola de git" onClick={() => setConsola(true)}><Icono nombre="terminal" tam={13} /></button></>}>
          <div className="panel-fila"><Icono nombre="editar" tam={13} /> {info.cambios.archivos ? `${info.cambios.archivos} archivo${info.cambios.archivos > 1 ? 's' : ''} sin commitear` : 'Sin cambios'}</div>
          {info.cambios.lista.slice(0, 15).map((f) => (
            <button key={f.ruta} className="panel-fila" onClick={() => setVerDiff(f.ruta)} title={`Ver diff de ${f.ruta}`}>
              <i className={`op op-${f.nuevo ? 'crear' : 'editar'}`}>{f.nuevo ? 'A' : 'M'}</i> {nombreArchivo(f.ruta)} <small>+{f.anadidas} −{f.quitadas}</small>
            </button>
          ))}
          {info.cambios.lista.length > 15 && <small className="panel-nota">y {info.cambios.lista.length - 15} más</small>}
          {info.cambios.archivos > 0 && <CommitRapido cwd={info.cwd} alTerminar={() => setRecarga((n) => n + 1)} />}
        </Seccion>
      )}

      <Seccion titulo="Instrucciones" desc="Archivos (CLAUDE.md, AGENTS.md…) con las reglas que el agente lee en cada chat.">
        {info.instrucciones.map((i) => (
          <button key={i.ruta} className={`panel-fila ${i.existe ? '' : 'tenue'}`} onClick={() => setEditando(i.ruta)} title={i.ruta}>
            <Icono nombre={i.existe ? 'editar' : 'mas'} tam={13} /> {i.existe ? nombreArchivo(i.ruta) : `Añadir ${nombreArchivo(i.ruta)}`} <small>{i.ambito}</small>
          </button>
        ))}
      </Seccion>

      <Seccion titulo="Chats laterales" desc="Hilos aparte sobre un fragmento de este chat (Preguntar en el chat secundario). Pulsa uno para retomarlo; la papelera lo borra." extra={laterales.lista.length || undefined}>
        {laterales.lista.map((l) => (
          <div key={l.id} className={`panel-fila fila-sub ${laterales.abiertos.includes(l.id) ? 'sel' : ''}`} title={l.cita ?? l.titulo}>
            <button className="lat-abrir" onClick={() => laterales.abrir(l.id)}><Icono nombre="burbuja" tam={13} /> {l.titulo} <small>{l.turnos.length} msj</small></button>
            <button className="quitar-sub" onClick={() => laterales.eliminar(l.id)} title="Eliminar este chat lateral" aria-label={`Eliminar ${l.titulo}`}><Icono nombre="papelera" tam={12} /></button>
          </div>
        ))}
        {!laterales.lista.length && <small className="panel-nota">Aún no hay chats laterales. Selecciona texto de un mensaje y pulsa «Preguntar en el chat secundario».</small>}
      </Seccion>

      <Seccion titulo="Memoria" desc="Notas que el agente guarda entre conversaciones sobre ti y el proyecto.">
        {info.memoria.items.map((m) => (
          <button key={m.ruta} className="panel-fila" onClick={() => setEditando(m.ruta)} title={m.descripcion}><Icono nombre="reloj" tam={13} /> {m.nombre}</button>
        ))}
        {!info.memoria.items.length && <small className="panel-nota">{chat.agente === 'codex' ? 'Codex guarda la memoria en su base de datos interna.' : 'Sin memorias en este proyecto.'}</small>}
      </Seccion>

      <Seccion titulo="Conectores" desc="Servidores MCP configurados en este proyecto: herramientas externas que el agente puede usar." extra={info.conectores.length || undefined}>
        {info.conectores.map((c) => <div key={c.ambito + c.nombre} className="panel-fila"><Icono nombre="enlace" tam={13} /> {c.nombre} <small>{c.ambito}</small></div>)}
        {!info.conectores.length && <small className="panel-nota">Sin servidores MCP en este proyecto.</small>}
      </Seccion>

      {info.archivos.length > 0 && (
        <Seccion titulo="Resultados" desc="Archivos que el agente ha creado o modificado en este chat." extra={info.archivos.length}>
          {info.archivos.map((a) => (
            <button key={a.ruta} className="panel-fila" onClick={() => abrir(a.ruta)} title={a.ruta}>
              <i className={`op op-${a.op}`}>{a.op === 'crear' ? 'A' : a.op === 'borrar' ? 'D' : 'M'}</i> {nombreArchivo(a.ruta)}
            </button>
          ))}
        </Seccion>
      )}

      {visibles.length > 0 && (
        <Seccion titulo="Subagentes" desc="Agentes auxiliares que lanzó este chat para tareas en paralelo. La × los quita de la lista (no borra nada del chat)." extra={<>{visibles.length}<button className="quitar-todos" onClick={() => ocultar(visibles.map(idSub))} title="Quitar todos de la lista">Quitar todos</button></>}>
          {visibles.map((s) => <div key={idSub(s)} className="panel-fila fila-sub" title={s.descripcion}><Icono nombre="herramienta" tam={13} /> {s.descripcion || s.tipo} <small>{s.tipo}</small><button className="quitar-sub" onClick={() => ocultar([idSub(s)])} title="Quitar de la lista">×</button></div>)}
        </Seccion>
      )}

      {info.fuentes.length > 0 && (
        <Seccion titulo="Fuentes" desc="Búsquedas y páginas web que el agente consultó." extra={info.fuentes.length}>
          {info.fuentes.map((f, i) => (
            <div key={i} className="panel-fila" title={f.texto}><Icono nombre={f.tipo === 'busqueda' ? 'buscar' : 'abrir'} tam={13} /> {f.texto}</div>
          ))}
        </Seccion>
      )}
    </aside>
  )
}
