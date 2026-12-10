/** Apartado de ChatGPT (web): lista las conversaciones de la cuenta y las elimina con la papelera. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { POR_PAGINA_CHATGPT, type ChatGPTChat, type ConversacionChatGPT, type EstadoChatGPT } from '@shared/tipos'
import { aHtml } from '../markdown'
import { Modal, type Pregunta } from './Dialogo'
import { Icono } from './Icono'
import { usarPreferencia } from '../preferencia'

interface Props {
  confirmar: (p: Pregunta) => Promise<boolean>
  alCerrar: () => void
}

/** Última lista leída, por cuenta: se enseña al momento mientras se refresca. */
const CACHE = 'chatgpt:lista'
const leerCache = (cuenta: string): ChatGPTChat[] | null => {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE) ?? 'null')
    return c?.cuenta === cuenta ? c.chats : null
  } catch {
    return null
  }
}
const ordenar = (lista: ChatGPTChat[]) => lista.sort((a, b) => b.actualizado - a.actualizado)
/** Añade o actualiza chats sin duplicar. */
const fusionar = (base: ChatGPTChat[], nuevos: ChatGPTChat[]) => ordenar([...new Map([...base, ...nuevos].map((c) => [c.id, c])).values()])

/**
 * Vista previa como un chat: se abre con los últimos `TANDA` mensajes abajo y, al subir con el scroll, carga los
 * anteriores manteniendo la posición. Los mensajes muy largos salen recortados con «Ver entero».
 */
const TANDA = 15
function Mensajes({ mensajes }: { mensajes: ConversacionChatGPT['mensajes'] }) {
  const [desde, setDesde] = useState(Math.max(0, mensajes.length - TANDA))
  const [enteros, setEnteros] = useState<Set<number>>(new Set())
  const ancla = useRef<HTMLSpanElement>(null)
  const altoPrevio = useRef<number | null>(null)
  const zona = () => ancla.current?.parentElement ?? null

  // Al abrir, al final; al cargar más arriba, se compensa la altura nueva para no saltar.
  useLayoutEffect(() => {
    const z = zona()
    if (!z) return
    z.scrollTop = altoPrevio.current === null ? z.scrollHeight : z.scrollTop + z.scrollHeight - altoPrevio.current
    altoPrevio.current = null
  }, [desde])
  useEffect(() => {
    const z = zona()
    if (!z) return
    const alScroll = () => {
      if (z.scrollTop > 150 || altoPrevio.current !== null) return
      setDesde((d) => {
        if (d === 0) return d
        altoPrevio.current = z.scrollHeight
        return Math.max(0, d - TANDA)
      })
    }
    z.addEventListener('scroll', alScroll)
    return () => z.removeEventListener('scroll', alScroll)
  }, [])

  return (
    <>
      <span ref={ancla} className="nota vista-inicio">{desde > 0 ? `Sube para ver los ${desde} mensajes anteriores…` : `Inicio del chat · ${mensajes.length} mensajes`}</span>
      {mensajes.slice(desde).map((m, k) => {
        const i = desde + k
        const largo = m.texto.length > 1500 && !enteros.has(i)
        const texto = largo ? m.texto.slice(0, 1500) : m.texto
        return (
          <div key={i} className={`vista-mensaje ${m.rol} ${largo ? 'recortado' : ''}`}>
            {m.rol === 'usuario' ? <p>{texto}</p> : <div className="md" dangerouslySetInnerHTML={{ __html: aHtml(texto) }} />}
            {largo && <button className="ver-entero" onClick={() => setEnteros((s) => new Set(s).add(i))}>Ver entero</button>}
          </div>
        )
      })}
    </>
  )
}

const AVISO = 'Se elimina de tu cuenta de ChatGPT (web, apps y Codex). No se puede deshacer desde CheckAgent.'

export function GestorChatGPT({ confirmar, alCerrar }: Props) {
  const [estado, setEstado] = useState<EstadoChatGPT | null>(null)
  const [chats, setChats] = useState<ChatGPTChat[] | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [verProyectos, setVerProyectos] = usarPreferencia('chatgpt:verProyectos', false)
  const [error, setError] = useState('')
  const [pendientes, setPendientes] = useState(0)
  const [abierto, setAbierto] = useState<ChatGPTChat | null>(null)
  const [conversacion, setConversacion] = useState<ConversacionChatGPT | null | 'error'>(null)

  const ver = (c: ChatGPTChat) => {
    setAbierto(c)
    setConversacion(null)
    window.api.chatgpt.ver(c.id).then(setConversacion, () => setConversacion('error'))
  }

  const [cargando, setCargando] = useState(false)
  const borrados = useRef(new Set<string>())

  /**
   * Primera página → se ve ya; el resto de páginas en paralelo (de 6 en 6), añadiéndose según llegan.
   * Al acabar, la lista exacta (quita lo borrado desde otro sitio) y se guarda como caché.
   */
  const cargar = async (cuenta = estado?.cuenta ?? '') => {
    setError('')
    setCargando(true)
    const añadir = (nuevos: ChatGPTChat[]) => setChats((cs) => fusionar(cs ?? [], nuevos.filter((c) => !borrados.current.has(c.id))))
    // Los chats de Proyectos van aparte y en paralelo; si fallan, la lista normal sigue.
    const proyectos = window.api.chatgpt.listarProyectos().then((cs) => (añadir(cs), cs), () => [] as ChatGPTChat[])
    try {
      const todos: ChatGPTChat[] = []
      const primera = await window.api.chatgpt.listar(0)
      todos.push(...primera.chats)
      añadir(primera.chats)
      if (primera.total !== null) {
        const offsets = []
        for (let o = POR_PAGINA_CHATGPT; o < primera.total; o += POR_PAGINA_CHATGPT) offsets.push(o)
        for (let i = 0; i < offsets.length; i += 6) {
          await Promise.all(offsets.slice(i, i + 6).map((o) => window.api.chatgpt.listar(o).then((p) => (todos.push(...p.chats), añadir(p.chats)))))
        }
      } else {
        // Sin total: página a página hasta una incompleta.
        for (let o = POR_PAGINA_CHATGPT, ultima = primera.chats.length; ultima === POR_PAGINA_CHATGPT && o < 10_000; o += POR_PAGINA_CHATGPT) {
          const p = await window.api.chatgpt.listar(o)
          ultima = p.chats.length
          todos.push(...p.chats)
          añadir(p.chats)
        }
      }
      todos.push(...(await proyectos))
      const final = fusionar([], todos.filter((c) => !borrados.current.has(c.id)))
      setChats(final)
      localStorage.setItem(CACHE, JSON.stringify({ cuenta, chats: final }))
    } catch (e) {
      setError(String((e as Error).message).includes('SIN_SESION') ? '' : 'No se pudo leer ChatGPT: ' + (e as Error).message)
      setEstado({ conectado: false, cuenta: '' })
    }
    setCargando(false)
  }
  useEffect(() => {
    window.api.chatgpt.estado().then((e) => {
      setEstado(e)
      if (!e.conectado) return
      setChats(leerCache(e.cuenta))
      cargar(e.cuenta)
    })
  }, [])

  const entrar = async () => {
    const e = await window.api.chatgpt.iniciarSesion()
    setEstado(e)
    if (e.conectado) cargar()
  }

  /**
   * Borrado en segundo plano: el chat sale de la lista al momento y la petición a ChatGPT sigue sola, así se puede
   * seguir revisando y borrando otros sin esperar. Si falla, el chat vuelve a la lista. Solo se confirma en bloque.
   */
  const eliminar = async (lista: ChatGPTChat[], que?: string) => {
    if (que && !(await confirmar({ mensaje: `¿Eliminar ${que} de ChatGPT?`, detalle: AVISO }))) return
    const ids = new Set(lista.map((c) => c.id))
    ids.forEach((id) => borrados.current.add(id))
    setChats((cs) => cs?.filter((c) => !ids.has(c.id)) ?? null)
    setPendientes((n) => n + lista.length)
    window.api.chatgpt
      .eliminar([...ids])
      .catch((e) => {
        setError('No se pudo eliminar: ' + (e as Error).message)
        ids.forEach((id) => borrados.current.delete(id))
        setChats((cs) => fusionar(cs ?? [], lista))
      })
      .finally(() => setPendientes((n) => n - lista.length))
  }

  const q = busqueda.toLowerCase()
  // Como en la web («Mostrar ▸ Chats de proyectos»): por defecto solo los chats sueltos.
  const visibles = chats?.filter((c) => (verProyectos || !c.proyecto) && (!q || c.titulo.toLowerCase().includes(q) || c.proyecto?.toLowerCase().includes(q))) ?? []

  return (
    <Modal titulo="Chats de ChatGPT" clase="gestor" alCerrar={alCerrar}>
      {estado === null && <p className="vacio">Comprobando sesión…</p>}
      {estado && !estado.conectado && (
        <div className="chatgpt-login">
          <p className="nota">Inicia sesión en ChatGPT en la ventana que se abrirá (tú escribes tus datos; CheckAgent no los ve). La sesión queda guardada solo en esta app.</p>
          <button className="boton-primario" onClick={entrar}><Icono nombre="enlace" tam={14} /> Iniciar sesión en ChatGPT</button>
        </div>
      )}
      {estado?.conectado && (
        <>
          <div className="gestor-acciones">
            <span className="nota" title={estado.cuenta}>{estado.cuenta}{chats && ` · ${visibles.length} chats`}{cargando && chats && ' · actualizando…'}{pendientes > 0 && ` · eliminando ${pendientes}…`}</span>
            <span className="hueco" />
            <label className={`interruptor ${verProyectos ? 'on' : ''}`} title="Mostrar también los chats que están dentro de Proyectos">
              <input type="checkbox" checked={verProyectos} onChange={(e) => setVerProyectos(e.target.checked)} /> Chats de proyectos
            </label>
            <button onClick={() => cargar()} disabled={cargando} title="Recargar"><Icono nombre="recargar" tam={14} /></button>
            <button onClick={async () => (await window.api.chatgpt.cerrarSesion(), localStorage.removeItem(CACHE), setEstado({ conectado: false, cuenta: '' }), setChats(null))}>Cerrar sesión</button>
          </div>
          <label className="buscador">
            <Icono nombre="buscar" />
            <input autoFocus placeholder="Filtrar por título…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </label>
          {q && visibles.length > 0 && (
            <button className="eliminar-filtrados" onClick={() => eliminar(visibles, `los ${visibles.length} chats filtrados`)}>
              <Icono nombre="papelera" tam={14} /> Eliminar los {visibles.length} filtrados
            </button>
          )}
          <ul className="gestor-lista">
            {chats === null && <p className="vacio">Cargando chats de ChatGPT…</p>}
            {chats && !visibles.length && <p className="vacio">Nada que mostrar.</p>}
            {visibles.map((c) => (
              <li key={c.id} className="gestor-fila chat-fila sin-sangria clicable" title="Ver la conversación" onClick={() => ver(c)}>
                <span className="gestor-titulo">{c.titulo}</span>
                {c.proyecto && <span className="chatgpt-proyecto" title="Chat dentro de un Proyecto de ChatGPT">{c.proyecto}</span>}
                <small>{c.actualizado ? new Date(c.actualizado).toLocaleDateString() : ''}</small>
                <button className="papelera" title="Eliminar de ChatGPT" onClick={(e) => (e.stopPropagation(), eliminar([c]))}>
                  <Icono nombre="papelera" tam={14} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {error && <p className="error-gestor">{error}</p>}
      {abierto && (
        <Modal titulo={abierto.titulo} clase="vista-chatgpt" alCerrar={() => setAbierto(null)}>
          <div className="vista-mensajes">
            {conversacion === null && <p className="vacio">Cargando conversación…</p>}
            {conversacion === 'error' && <p className="error-gestor">No se pudo leer la conversación.</p>}
            {conversacion && conversacion !== 'error' && !conversacion.mensajes.length && <p className="vacio">Sin mensajes de texto.</p>}
            {conversacion && conversacion !== 'error' && <Mensajes mensajes={conversacion.mensajes} />}
          </div>
          <div className="vista-acciones">
            <small className="nota">{abierto.actualizado ? new Date(abierto.actualizado).toLocaleString() : ''}</small>
            <span className="hueco" />
            <button onClick={() => setAbierto(null)}>Conservar</button>
            <button className="boton-peligro" onClick={() => (eliminar([abierto]), setAbierto(null))}>
              <Icono nombre="papelera" tam={14} /> Eliminar
            </button>
          </div>
        </Modal>
      )}
    </Modal>
  )
}
