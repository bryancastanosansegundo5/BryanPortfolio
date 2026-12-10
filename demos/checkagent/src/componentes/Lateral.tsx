/** Barra lateral: cuentas, buscador, filtros y chats agrupados por fecha o por proyecto, con menú del botón derecho. */
import { useRef, useState, type MouseEvent } from 'react'
import type { AgenteId, EstadoAgente } from '@shared/tipos'
import type { ChatUI, Conversacion } from '../usarChats'
import logo from '../recursos/icono.svg'
import { usarPreferencia } from '../preferencia'
import { idDe, type MetaApi } from '../usarMeta'
import { Separador } from './Separador'
import { Icono, Marca, LogoChatGPT } from './Icono'
import { MenuContextual, type EstadoMenu } from './MenuContextual'
import { menuChat, menuProyecto, type Contexto } from './menusLateral'
import { PanelUso, usarUso } from './IndicadorUso'

type Filtro = 'todos' | AgenteId

const DIA = 86_400_000
function grupoDe(fecha: number): string {
  const hoy = new Date().setHours(0, 0, 0, 0)
  if (fecha >= hoy) return 'Hoy'
  if (fecha >= hoy - DIA) return 'Ayer'
  if (fecha >= hoy - 7 * DIA) return 'Esta semana'
  if (fecha >= hoy - 30 * DIA) return 'Este mes'
  return 'Anteriores'
}

export const proyectoDe = (cwd: string) => cwd.split(/[\\/]/).filter(Boolean).pop() ?? ''
/** Carpetas que crean Codex (Documents\Codex\fecha\…) y Claude (scratch-workspaces) para chats sin proyecto, y las temporales. */
export const sinProyecto = (cwd: string) => !cwd || /[\\/](Documents[\\/]CheckAgent|Documents[\\/]Codex[\\/]\d{4}-\d{2}-\d{2}|scratch-workspaces|AppData[\\/]Local[\\/]Temp)([\\/]|$)/i.test(cwd)

function hora(fecha: number): string {
  const d = new Date(fecha)
  return Date.now() - fecha < DIA ? d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })
}

interface Props {
  chats: ChatUI[]
  estado: EstadoAgente[]
  conversaciones: Record<string, Conversacion>
  activo: string | null
  cargando: boolean
  meta: MetaApi
  alAbrir: (c: ChatUI) => void
  alAbrirEnNueva: (c: ChatUI) => void
  alNuevo: () => void
  alNuevoEn: (cwd: string) => void
  alEliminar: (c: ChatUI) => void
  /** Pide confirmación y elimina varios. */
  alEliminarVarios: (chats: ChatUI[], que: string) => void
  alRecargar: () => void
  alNavegador: () => void
  alGestor: (cual: 'eliminar' | 'chatgpt' | 'comandos' | 'buscador' | 'tareas' | 'extensiones' | 'ajustes') => void
}

interface Grupo { clave: string; titulo: string; cwd?: string; chats: ChatUI[] }

/** Campo de texto para renombrar en el sitio: Enter o perder el foco guarda, Escape cancela. */
function Renombre({ valor, alTerminar }: { valor: string; alTerminar: (nombre: string | null) => void }) {
  const hecho = useRef(false)
  const terminar = (nombre: string | null) => !hecho.current && ((hecho.current = true), alTerminar(nombre))
  return (
    <input className="renombre" autoFocus defaultValue={valor} onFocus={(e) => e.target.select()}
      onBlur={(e) => terminar(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') terminar(e.currentTarget.value)
        if (e.key === 'Escape') terminar(null)
      }} />
  )
}

export function Lateral({ chats, estado, conversaciones, activo, meta, cargando, alAbrir, alAbrirEnNueva, alNuevo, alNuevoEn, alEliminar, alEliminarVarios, alRecargar, alGestor, alNavegador }: Props) {
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  // Uso del plan de cada cuenta vinculada (al pulsar su pastilla, solo el de ese agente).
  const { usos, leer: leerUso } = usarUso()
  const [usoDe, setUsoDe] = useState<{ agente: AgenteId; rect: DOMRect } | null>(null)
  const abrirUso = (agente: AgenteId, el: HTMLElement) =>
    usoDe?.agente === agente ? setUsoDe(null) : (leerUso(), setUsoDe({ agente, rect: el.getBoundingClientRect() }))
  const [agrupar, setAgrupar] = usarPreferencia<'fecha' | 'proyecto'>('agrupar', 'proyecto')
  const [verArchivados, setVerArchivados] = useState(false)
  const [menu, setMenu] = useState<EstadoMenu | null>(null)
  const [renombrando, setRenombrando] = useState<string | null>(null)
  const { tiene } = meta

  const nombreDe = (c: ChatUI) => meta.meta.nombres[idDe(c)] ?? c.titulo
  const nombreProyecto = (cwd: string) => meta.meta.nombresProyecto[cwd] ?? proyectoDe(cwd)
  const archivado = (c: ChatUI) => !!c.id && tiene('archivados', idDe(c))

  const q = busqueda.toLowerCase()
  const visibles = chats.filter((c) => archivado(c) === verArchivados && (filtro === 'todos' || c.agente === filtro)
    && (!q || [nombreDe(c), c.cwd, nombreProyecto(c.cwd)].some((t) => t.toLowerCase().includes(q))))

  const fijados = verArchivados ? [] : visibles.filter((c) => c.id && tiene('fijados', idDe(c)))
  const mapa = new Map<string, ChatUI[]>()
  for (const c of visibles) {
    if (fijados.includes(c)) continue
    const k = agrupar === 'fecha' ? grupoDe(c.actualizado) : sinProyecto(c.cwd) ? '' : c.cwd
    mapa.set(k, [...(mapa.get(k) ?? []), c])
  }
  const entradas = [...mapa]
  // Proyectos fijados arriba; el apartado «Chats» (sin proyecto) al final.
  if (agrupar === 'proyecto') entradas.sort(([a], [b]) => Number(!a) - Number(!b) || Number(tiene('proyectosFijados', b)) - Number(tiene('proyectosFijados', a)))
  const grupos: Grupo[] = [
    ...(fijados.length ? [{ clave: '·fijados', titulo: 'Fijados', chats: fijados }] : []),
    ...entradas.map(([k, lista]) => agrupar === 'fecha' || !k
      ? { clave: k || '·chats', titulo: k || 'Chats', chats: lista }
      : { clave: k, titulo: nombreProyecto(k), cwd: k, chats: lista })
  ]

  const cuenta = (a: AgenteId) => chats.filter((c) => c.agente === a && !archivado(c)).length
  const totalArchivados = chats.filter(archivado).length

  const contexto: Contexto = {
    meta, verArchivados, alNuevoEn, alEliminar, alAbrirEnNueva,
    renombrar: setRenombrando,
    proyectos: grupos.flatMap((g) => (g.cwd ? [g.cwd] : [])),
    chatsDe: (cwd) => visibles.filter((c) => c.id && c.cwd === cwd),
    alEliminarProyecto: (cwd) => {
      const lista = chats.filter((c) => c.id && c.cwd === cwd)
      alEliminarVarios(lista, `el proyecto «${nombreProyecto(cwd)}» (${lista.length} chat${lista.length === 1 ? '' : 's'})`)
    }
  }
  const abrirMenu = (e: MouseEvent, opciones: EstadoMenu['opciones']) => (e.preventDefault(), setMenu({ x: e.clientX, y: e.clientY, opciones }))

  const abrir = (c: ChatUI, nueva = false) => {
    if (nueva) alAbrirEnNueva(c)
    else alAbrir(c)
    if (c.id) meta.marcar('noLeidos', [idDe(c)], false)
  }

  const item = (c: ChatUI, i: number, conProyecto: boolean) => {
    const id = idDe(c)
    if (renombrando === c.clave) {
      return (
        <div key={c.clave} className="item activo">
          <Marca agente={c.agente} tam={14} />
          <Renombre valor={nombreDe(c)} alTerminar={(n) => (setRenombrando(null), n !== null && meta.nombrar('nombres', id, n === c.titulo ? '' : n))} />
        </div>
      )
    }
    const noLeido = !!c.id && tiene('noLeidos', id)
    return (
      <button key={c.clave} className={`item ${c.clave === activo ? 'activo' : ''} ${noLeido ? 'no-leido' : ''}`}
        style={{ animationDelay: `${Math.min(i, 12) * 25}ms` }}
        onClick={(e) => abrir(c, e.ctrlKey)} onMouseDown={(e) => e.button === 1 && (e.preventDefault(), abrir(c, true))} onContextMenu={(e) => c.id && abrirMenu(e, menuChat(c, contexto))}>
        <Marca agente={c.agente} tam={14} />
        <span className="titulo">{nombreDe(c)}</span>
        <span className="meta">
          {conversaciones[c.clave]?.enCurso ? <i className="pulso" /> : noLeido ? <i className="punto-nuevo" /> : hora(c.actualizado)}
        </span>
        {conProyecto && c.cwd && <span className="proyecto">{meta.meta.emojis[c.cwd] ?? <Icono nombre="carpeta" tam={11} />} {nombreProyecto(c.cwd)}</span>}
      </button>
    )
  }

  const cabecera = (g: Grupo) => {
    if (!g.cwd) return <h4>{g.titulo}</h4>
    const cwd = g.cwd
    if (renombrando === cwd) {
      return (
        <div className="grupo-proyecto">
          <Icono nombre="carpeta" tam={13} />
          <Renombre valor={g.titulo} alTerminar={(n) => (setRenombrando(null), n !== null && meta.nombrar('nombresProyecto', cwd, n === proyectoDe(cwd) ? '' : n))} />
        </div>
      )
    }
    return (
      <button className={`grupo-proyecto ${tiene('plegados', cwd) ? 'plegado' : ''}`} title={cwd}
        onClick={() => meta.alternar('plegados', cwd)} onContextMenu={(e) => abrirMenu(e, menuProyecto(cwd, contexto))}>
        <Icono nombre="plegar" tam={12} />
        {meta.meta.emojis[cwd] ? <span className="emoji-proyecto">{meta.meta.emojis[cwd]}</span> : <Icono nombre="carpeta" tam={13} />}
        <span>{g.titulo}</span>
        {tiene('proyectosFijados', cwd) && <Icono nombre="fijar" tam={11} />}
        <small>{g.chats.length}</small>
      </button>
    )
  }

  return (
    <aside className="lateral">
      <Separador variable="--w-lateral" lado="izq" min={220} max={520} />
      <div className="marca-app">
        <img className="logo" src={logo} alt="" />
        <div>
          <strong>CheckAgent</strong>
          <small>Todos tus agentes</small>
        </div>
        <span className="acciones-app">
          <button className="recargar" title="Chats de ChatGPT" onClick={() => alGestor('chatgpt')}><LogoChatGPT tam={14} /></button>
          <button className="recargar" title="Comandos (qué hace cada uno)" onClick={() => alGestor('comandos')}><Icono nombre="terminal" tam={14} /></button>
          <button className="recargar" title="Eliminar proyectos y chats" onClick={() => alGestor('eliminar')}><Icono nombre="papelera" tam={14} /></button>
        </span>
      </div>

      <button className="boton-nuevo" onClick={alNuevo}><Icono nombre="mas" /> Nuevo chat <kbd>Ctrl N</kbd></button>
      <div className="fila-herramientas">
        <button title="Buscar en todo (Ctrl+K)" onClick={() => alGestor('buscador')}><Icono nombre="buscar" tam={15} /></button>
        <button title="Tareas programadas" onClick={() => alGestor('tareas')}><Icono nombre="reloj" tam={15} /></button>
        <button title="Plugins, conectores y skills" onClick={() => alGestor('extensiones')}><Icono nombre="herramienta" tam={15} /></button>
        <button title="Navegador global" onClick={alNavegador}><Icono nombre="globo" tam={15} /></button>
        <button title="Ajustes" onClick={() => alGestor('ajustes')}><Icono nombre="ajustes" tam={15} /></button>
      </div>

      <div className="cuentas">
        {estado.map((e) => (
          <button key={e.id} className={`cuenta ${e.vinculado ? 'ok' : 'off'}`} title={e.detalle}
            onClick={(ev) => e.vinculado ? abrirUso(e.id, ev.currentTarget) : window.api.vincular(e.id)}>
            <Marca agente={e.id} tam={16} />
            <span>{e.nombre}</span>
            <i className="punto" />
            {!e.vinculado && <em>Vincular</em>}
          </button>
        ))}
      </div>
      {usoDe && <PanelUso usos={usos.filter((u) => u.agente === usoDe.agente)} disparador=".cuenta" alCerrar={() => setUsoDe(null)}
        estilo={{ left: usoDe.rect.left, top: usoDe.rect.bottom + 6 }} />}

      <label className="buscador">
        <Icono nombre="buscar" />
        <input placeholder="Buscar chats o proyectos…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      </label>

      <div className="filtros">
        {(['todos', 'claude', 'codex'] as Filtro[]).map((f) => (
          <button key={f} className={filtro === f ? 'activo' : ''} onClick={() => setFiltro(f)}>
            {f === 'todos' ? 'Todos' : f === 'claude' ? 'Claude' : 'Codex'}
            <span>{f === 'todos' ? chats.length - totalArchivados : cuenta(f)}</span>
          </button>
        ))}
        <button className="recargar" title={agrupar === 'fecha' ? 'Agrupar por proyecto' : 'Agrupar por fecha'}
          onClick={() => setAgrupar(agrupar === 'fecha' ? 'proyecto' : 'fecha')}>
          <Icono nombre={agrupar === 'fecha' ? 'carpeta' : 'reloj'} tam={14} />
        </button>
        <button className="recargar" title="Recargar" onClick={alRecargar}><Icono nombre="recargar" tam={14} /></button>
      </div>

      {verArchivados && <div className="aviso-archivados">Chats archivados</div>}

      <nav className="lista">
        {cargando && Array.from({ length: 8 }, (_, i) => <div key={i} className="esqueleto" style={{ animationDelay: `${i * 60}ms` }} />)}
        {!cargando && !grupos.length && <p className="vacio">{verArchivados ? 'No hay chats archivados.' : 'Sin chats que coincidan.'}</p>}
        {grupos.map((g) => (
          <section key={g.clave}>
            {cabecera(g)}
            {!(g.cwd && tiene('plegados', g.cwd)) && g.chats.map((c, i) => item(c, i, !g.cwd && g.clave !== '·chats'))}
          </section>
        ))}
      </nav>

      {(totalArchivados > 0 || verArchivados) && (
        <button className="ver-archivados" onClick={() => setVerArchivados(!verArchivados)}>
          <Icono nombre="archivar" tam={14} />
          {verArchivados ? 'Volver a los chats' : `Archivados (${totalArchivados})`}
        </button>
      )}

      {menu && <MenuContextual menu={menu} alCerrar={() => setMenu(null)} />}
    </aside>
  )
}
