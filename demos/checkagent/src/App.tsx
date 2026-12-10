/** Composición de la app: barra lateral + chat abierto o pantalla de chat nuevo. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Ajustes, AgenteId, ComandoCLI, ImagenAdjunta, Mensaje, Skill } from '@shared/tipos'
import { Bienvenida } from './componentes/Bienvenida'
import { Compositor, type ColaItem } from './componentes/Compositor'
import { Conversacion } from './componentes/Conversacion'
import { usarConfirmar } from './componentes/Dialogo'
import { Separador } from './componentes/Separador'
import { Navegador, type AmbitoNav } from './componentes/Navegador'
import { Buscador } from './componentes/Buscador'
import { GestorAjustes, type Vista } from './componentes/GestorAjustes'
import { GestorAtajos } from './componentes/GestorAtajos'
import { GestorChatGPT } from './componentes/GestorChatGPT'
import { GestorExtensiones } from './componentes/GestorExtensiones'
import { GestorTareas } from './componentes/GestorTareas'
import { GestorComandos } from './componentes/GestorComandos'
import { GestorEliminar } from './componentes/GestorEliminar'
import { Lateral, proyectoDe } from './componentes/Lateral'
import { PanelDerecho } from './componentes/PanelDerecho'
import { Pestanas } from './componentes/Pestanas'
import { Icono } from './componentes/Icono'
import { BotonActualizar } from './componentes/BotonActualizar'
import { CitarSeleccion } from './componentes/CitarSeleccion'
import { PanelLateral, EVENTO_LATERAL } from './componentes/ChatLateral'
import { SelectorModelo, type Eleccion, type FavoritoModelo } from './componentes/SelectorModelo'
import { IndicadorUso } from './componentes/IndicadorUso'
import { accionDe, AUTOCOMPACT_MAX, AUTOCOMPACT_MIN, expandir, leerAutocompact, type AccionApp } from './comandos'
import { bonito, coincide, usarAtajos, type IdAtajo } from './atajos'
import { usarPreferencia } from './preferencia'
import { usarChats, type ChatUI, type Conversacion as Conv } from './usarChats'
import { resumirConversacion, usarLaterales } from './usarLaterales'
import { usarApagado } from './usarApagado'
import { idDe, usarMeta } from './usarMeta'
import { usarPestanas } from './usarPestanas'

/** Errores de CLI que significan «sin cuota/tokens» (Claude Code y Codex los redactan distinto). */
const LIMITE = /(usage|rate|session|weekly|5-hour|token)s?\s+limit|hit your limit|limit reached|quota|out of (credits|tokens)|insufficient (credits|quota)/i
const SONNET = { agente: 'claude' as const, modelo: 'claude-sonnet-5-5' }
const FAVORITOS_INICIALES: FavoritoModelo[] = [
  { ...SONNET, esfuerzo: 'medium' },
  { agente: 'codex', modelo: 'gpt-6-luna', esfuerzo: 'xhigh' }
]

type Gestor = 'eliminar' | 'chatgpt' | 'comandos' | 'buscador' | 'atajos' | 'ajustes' | 'tareas' | 'extensiones'
const AJUSTES_INICIALES: Ajustes = { iniciarConWindows: false, mantenerActivo: false, atajoGlobal: 'Ctrl+Alt+Space', avisarFin: true, avisarPermiso: true, avisarTareas: true }
const enCompositor = () => document.querySelector<HTMLTextAreaElement>('.compositor textarea')?.focus()

export function App() {
  const app = usarChats()
  const meta = usarMeta()
  const nombreDe = (c: ChatUI) => (c.id && meta.meta.nombres[idDe(c)]) || c.titulo
  const mostrar = (clave: string | null) => {
    const c = app.chats.find((x) => x.clave === clave)
    const cambiar = () => (c ? app.abrir(c) : app.nuevo())
    cambiar()
  }
  const actualRef = useRef<Eleccion>({ agente: 'claude', modelo: '' })
  const chatRef = useRef<ChatUI | null>(null)
  const convRef = useRef<Conv | undefined>(undefined)
  const laterales = usarLaterales(app.activo)
  const [lateralVisible, setLateralVisible] = useState(false)
  const lateralesRef = useRef(laterales)
  const activoRef = useRef(app.activo)
  lateralesRef.current = laterales
  activoRef.current = app.activo
  useEffect(() => {
    const abrir = (e: Event) => {
      const padre = activoRef.current
      if (!padre) return
      lateralesRef.current.crear({ padre, cita: String((e as CustomEvent).detail), agente: actualRef.current.agente, modelo: actualRef.current.modelo, cwd: chatRef.current?.cwd ?? '', contexto: resumirConversacion(convRef.current?.mensajes ?? []) })
      setLateralVisible(true)
    }
    window.addEventListener(EVENTO_LATERAL, abrir)
    return () => window.removeEventListener(EVENTO_LATERAL, abrir)
  }, [])
  const tabs = usarPestanas(app.activo, mostrar, !app.cargandoLista)
  const abrirEnNueva = (c: ChatUI) => (tabs.abrirEnNueva(c.clave), app.abrir(c))
  const [eleccion, setEleccion] = usarPreferencia<Eleccion>('eleccion', { agente: 'claude', modelo: '' })
  const [predeterminado, setPredeterminado] = usarPreferencia<Eleccion | null>('predeterminado', SONNET) // agente y modelo de los chats nuevos
  const [esfuerzos, setEsfuerzos] = usarPreferencia<Record<string, string>>('esfuerzos', { 'claude:claude-sonnet-5-5': 'medium', 'codex:gpt-6-luna': 'xhigh' })
  const [favoritos, setFavoritos] = usarPreferencia<FavoritoModelo[]>('favoritos-modelo', FAVORITOS_INICIALES)
  const [preferenciasModeloMigradas, setPreferenciasModeloMigradas] = usarPreferencia('preferencias-modelo-iniciales', false)
  const [porChat, setPorChat] = useState<Record<string, Eleccion>>({}) // modelo elegido en cada chat abierto
  const [cwd, setCwd] = usarPreferencia('cwd', '')
  const [accesoTotal, setAccesoTotal] = usarPreferencia('accesoTotal', true)
  const [plan, setPlan] = useState(false) // modo Plan: solo analiza y propone

  const [autocompact, setAutocompact] = usarPreferencia('autocompact', 0) // 0 = lo decide el agente
  const [aviso, setAviso] = useState('')
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 5000)
    return () => clearTimeout(t)
  }, [aviso])
  const [panelAbierto, setPanelAbierto] = usarPreferencia('panel', true)
  const confirmar = usarConfirmar()
  const [gestor, setGestor] = useState<Gestor | null>(null)
  const [pestanaExt, setPestanaExt] = useState<'todo' | 'skills'>('todo')
  const atajos = usarAtajos()
  const [ajustes, setAjustes] = usarPreferencia<Ajustes>('ajustes', AJUSTES_INICIALES)
  const [introSalto, setIntroSalto] = usarPreferencia('introSalto', false)
  const [vista, setVista] = usarPreferencia<Vista>('vista', 'normal')
  const [estilo, setEstilo] = usarPreferencia('estiloSalida', 'Predeterminado')
  useEffect(() => void window.api.ajustes(ajustes), [ajustes])
  // Atajo global: trae la app y deja el cursor en un chat nuevo.
  useEffect(() => window.api.tareas.alCambiar(() => void app.recargar()), []) // una tarea programada crea chats nuevos
  useEffect(() => window.api.alEntradaRapida(() => (app.nuevo(), setTimeout(enCompositor, 80))), [])
  const [insertar, setInsertar] = useState<{ texto: string; n: number; imagen?: ImagenAdjunta }>()
  const [lateralOculto, setLateralOculto] = usarPreferencia('lateralOculto', false)
  const [navegador, setNavegador] = useState<AmbitoNav | null>(null)
  const [ahorros, setAhorros] = usarPreferencia<Record<string, boolean>>('ahorroProyecto', {})
  const [skills, setSkills] = useState<Skill[]>([])
  const cargarSkills = () => void window.api.skills().then(setSkills)
  useEffect(cargarSkills, [])
  const [comandos, setComandos] = useState<ComandoCLI[]>([])
  useEffect(() => void window.api.comandos().then(setComandos), [])
  const eliminar = async (lista: ChatUI[], que: string) => {
    const si = await confirmar.pedir({ mensaje: `¿Eliminar ${que}?`, detalle: 'Los ficheros de sesión van a la papelera (recuperables). Desaparecen también de Claude Code / Codex.' })
    if (si) await app.eliminar(lista)
  }

  const recientes = useMemo(() => [...new Set(app.chats.map((c) => c.cwd).filter(Boolean))], [app.chats])

  // Ctrl+1…8 salta a esa pestaña y Ctrl+9 a la última (como los navegadores).
  useEffect(() => {
    const numero = (e: KeyboardEvent) => {
      if (!e.ctrlKey || e.shiftKey || e.altKey || !/^[1-9]$/.test(e.key) || document.querySelector('.velo')) return
      const p = e.key === '9' ? tabs.pestanas.at(-1) : tabs.pestanas[+e.key - 1]
      if (p) (e.preventDefault(), tabs.ir(p))
    }
    window.addEventListener('keydown', numero)
    return () => window.removeEventListener('keydown', numero)
  })
  useEffect(() => {
    const atajo = (e: KeyboardEvent) => {
      const id = (Object.keys(atajos.combos) as IdAtajo[]).find((k) => coincide(e, atajos.combos[k]))
      if (!id) return
      // Detener la respuesta (Esc) solo si no hay ventana abierta ni el Esc ya lo usó otro control.
      if (id === 'parar') return void (!e.defaultPrevented && !document.querySelector('.velo') && chat && conv?.enCurso && app.parar(chat.clave))
      e.preventDefault()
      if (id === 'nuevoChat') app.nuevo()
      if (id === 'nuevaPestana') tabs.abrirEnNueva()
      if (id === 'cerrarPestana') tabs.cerrar(tabs.actual)
      if (id === 'panel') setPanelAbierto(!panelAbierto)
      if (id === 'siguientePestana') tabs.rotar(1)
      if (id === 'anteriorPestana') tabs.rotar(-1)
      if (id === 'buscador') setGestor('buscador')
      if (id === 'ajustes') setGestor('ajustes')
      if (id === 'tareas') setGestor('tareas')
      if (id === 'extensiones') abrirExtensiones('todo')
      if (id === 'dictar') (enCompositor(), void window.api.dictar())
    }
    window.addEventListener('keydown', atajo)
    return () => window.removeEventListener('keydown', atajo)
  })

  const chat = app.chatActivo
  useEffect(() => {
    if (preferenciasModeloMigradas) return
    setPredeterminado(SONNET)
    setEsfuerzos((p) => ({ ...p, 'claude:claude-sonnet-5-5': 'medium', 'codex:gpt-6-luna': 'xhigh' }))
    setFavoritos(FAVORITOS_INICIALES)
    setPreferenciasModeloMigradas(true)
  }, [preferenciasModeloMigradas])
  // Cada chat nuevo (y el arranque) empieza con el agente predeterminado, si hay uno.
  useEffect(() => { if (!chat && predeterminado) setEleccion(predeterminado) }, [chat?.clave, predeterminado])
  const conv = chat ? app.conversaciones[chat.clave] : undefined
  const vinculado = (a: AgenteId) => app.estado.find((e) => e.id === a)?.vinculado !== false
  // Sin elección propia se usa el predeterminado del agente (p. ej. Sonnet 5.5), no «Predeterminado» a secas.
  const base = (agente: AgenteId): Eleccion => (predeterminado?.agente === agente ? predeterminado : { agente, modelo: '' })
  const actual = chat ? porChat[chat.clave] ?? base(chat.agente) : eleccion
  actualRef.current = actual
  chatRef.current = chat
  convRef.current = conv
  const elegir = (e: Eleccion) => (chat ? setPorChat((p) => ({ ...p, [chat.clave]: e })) : setEleccion(e))
  const elegirFavorito = (f: FavoritoModelo) => {
    elegir(f)
    setEsfuerzos((p) => ({ ...p, [`${f.agente}:${f.modelo}`]: f.esfuerzo }))
  }
  const alternarFavorito = (e: Eleccion, esfuerzo: string) => {
    const existe = favoritos.some((f) => f.agente === e.agente && f.modelo === e.modelo)
    setFavoritos((p) => existe ? p.filter((f) => f.agente !== e.agente || f.modelo !== e.modelo) : [...p, { ...e, esfuerzo }])
    if (!existe && esfuerzo) setEsfuerzos((p) => ({ ...p, [`${e.agente}:${e.modelo}`]: esfuerzo }))
  }
  const cambiarEsfuerzo = (e: string) => {
    const clave = `${actual.agente}:${actual.modelo}`
    setEsfuerzos((p) => ({ ...p, [clave]: e }))
    setFavoritos((p) => p.map((f) => `${f.agente}:${f.modelo}` === clave ? { ...f, esfuerzo: e } : f))
  }
  const nombre = (a: AgenteId) => (a === 'claude' ? 'Claude Code' : 'Codex')
  // Modo ahorro del proyecto del chat abierto (o de la carpeta elegida en un chat nuevo).
  const proyecto = chat?.cwd ?? cwd
  const ahorro = !!ahorros[proyecto]
  const nombreProyecto = (c: string) => (c ? meta.meta.nombresProyecto[c] ?? proyectoDe(c) : '')

  const abrirExtensiones = (pestana: 'todo' | 'skills') => (setPestanaExt(pestana), setGestor('extensiones'))
  const alApp = (a: AccionApp) => (a === 'nuevo' ? app.nuevo() : a === 'skills' ? abrirExtensiones('skills') : setGestor(a))
  const acciones = [
    { id: 'nuevoChat', nombre: 'Nuevo chat', ejecutar: () => app.nuevo() },
    { id: 'nuevaPestana', nombre: 'Nueva pestaña', ejecutar: () => tabs.abrirEnNueva() },
    { id: 'panel', nombre: 'Mostrar u ocultar el panel lateral', ejecutar: () => setPanelAbierto(!panelAbierto) },
    { id: 'tareas', nombre: 'Tareas programadas', ejecutar: () => setGestor('tareas') },
    { id: 'extensiones', nombre: 'Plugins, conectores y skills', ejecutar: () => abrirExtensiones('todo') },
    { id: 'ajustes', nombre: 'Ajustes', ejecutar: () => setGestor('ajustes') },
    { id: 'atajos', nombre: 'Atajos de teclado', ejecutar: () => setGestor('atajos') },
    { id: 'comandos', nombre: 'Comandos de Claude y Codex', ejecutar: () => setGestor('comandos') },
    { id: 'chatgpt', nombre: 'Chats de ChatGPT', ejecutar: () => setGestor('chatgpt') },
    { id: 'eliminar', nombre: 'Eliminar proyectos y chats', ejecutar: () => setGestor('eliminar') }
  ].map((a) => ({ ...a, atajo: a.id in atajos.combos && atajos.combos[a.id as IdAtajo] ? bonito(atajos.combos[a.id as IdAtajo]) : undefined, ejecutar: () => (setGestor(null), a.ejecutar()) }))

  const mandar = async (texto: string, imagenes?: ImagenAdjunta[]) => {
    if (chat) delete relevos.current[chat.clave]
    const clave = await app.enviar(expandir(texto, actual.agente, comandos), { ...actual, cwd, accesoTotal, plan, autocompact: autocompact || undefined, ahorro: ahorro ? 'conciso' as const : undefined, esfuerzo: esfuerzos[`${actual.agente}:${actual.modelo}`], estiloSalida: estilo === 'Predeterminado' ? undefined : estilo, carpetas: chat?.id ? meta.meta.carpetas[idDe(chat)] : undefined }, imagenes)
    setPorChat((p) => ({ ...p, [clave]: actual }))
  }
  // Relevo automático: si un agente se queda sin tokens/cuota, el otro continúa en el mismo chat (recibe el historial).
  // `relevos` evita el bucle: si el agente que tomó el relevo también se agota, se avisa y se para.
  const relevos = useRef<Record<string, AgenteId>>({})
  useEffect(() => {
    const desde = conv?.agenteTurno
    if (!chat || !desde || !conv?.error || !LIMITE.test(conv.error)) return
    const hacia: AgenteId = desde === 'claude' ? 'codex' : 'claude'
    if (relevos.current[chat.clave] === desde || !vinculado(hacia)) return setAviso(`${nombre(desde)} llegó a su límite${vinculado(hacia) ? ' y ' + nombre(hacia) + ' también' : ''}. Reintenta cuando se renueve.`)
    relevos.current[chat.clave] = hacia
    setAviso(`${nombre(desde)} llegó a su límite: ${nombre(hacia)} continúa el trabajo.`)
    setPorChat((p) => ({ ...p, [chat.clave]: { agente: hacia, modelo: '' } }))
    void app.enviar(`${nombre(desde)} se quedó sin tokens a mitad de tarea. Retoma justo donde lo dejó: revisa el historial y el estado de la carpeta (git status/diff) y termina la última petición del usuario.`,
      { agente: hacia, modelo: '', cwd: chat.cwd, accesoTotal, autocompact: autocompact || undefined, ahorro: ahorro ? 'conciso' as const : undefined, esfuerzo: esfuerzos[`${hacia}:`], estiloSalida: estilo === 'Predeterminado' ? undefined : estilo, carpetas: chat.id ? meta.meta.carpetas[idDe(chat)] : undefined })
  }, [conv?.error])

  // Editar un mensaje del usuario. En un chat solo de Claude se reescribe la sesión desde ahí (con confirmación y
  // copia .bak); en los demás se deja el texto en el cuadro para enviarlo como mensaje nuevo (no se toca el historial).
  const editar = async (m: Mensaje, texto: string) => {
    if (!chat) return
    const soloClaude = chat.agente === 'claude' && !!chat.id && (conv?.mensajes ?? []).every((x) => (x.agente ?? chat.agente) === 'claude')
    if (!soloClaude) return (setInsertar({ texto, n: Date.now() }), setAviso('Aquí no se puede reescribir el historial: edita el texto y envíalo como mensaje nuevo.'))
    if (!await confirmar.pedir({ mensaje: '¿Reescribir desde este mensaje?', detalle: 'Se descartan los mensajes posteriores de la sesión (queda una copia .bak junto al archivo).', boton: 'Reescribir' })) return
    try {
      await window.api.cortarDesde(chat, m.id)
    } catch (e) { return setAviso((e as Error).message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')) }
    app.recortar(chat.clave, m.id)
    await mandar(texto)
  }
  const editarRef = useRef(editar)
  editarRef.current = editar
  const alEditar = useCallback((m: Mensaje, t: string) => editarRef.current(m, t), [])

  // Lo que ocurre al enviar: comandos de la app, /autocompact o mensaje al agente (también al sacar de la cola).
  const procesar = async (texto: string, imagenes?: ImagenAdjunta[]) => {
    const accion = accionDe(texto)
    if (accion) return alApp(accion)
    // `/autocompact` lo aplica CheckAgent a los dos agentes en cada turno (no se envía al chat).
    const ac = leerAutocompact(texto)
    if (ac !== null) {
      if (Number.isNaN(ac)) return setAviso(`/autocompact: usa «auto» o un valor entre ${AUTOCOMPACT_MIN / 1000}k y ${AUTOCOMPACT_MAX / 1e6}M (p. ej. 300 = 300k).`)
      setAutocompact(ac)
      return setAviso(ac ? `Autocompactado a partir de ${Math.round(ac / 1000)}k tokens en Claude y Codex.` : 'Autocompactado automático (lo decide cada agente).')
    }
    await mandar(texto, imagenes)
  }

  // Cola de mensajes por chat: mientras el agente trabaja, Enter / Ctrl+Enter los apila y salen uno a uno al acabar.
  // (Solo se vacía la del chat que tienes abierto.)
  const [colas, setColas] = useState<Record<string, ColaItem[]>>({})
  const cola = chat ? colas[chat.clave] ?? [] : []
  const encolar = (texto: string, imagenes: ImagenAdjunta[]) => chat && setColas((p) => ({ ...p, [chat.clave]: [...(p[chat.clave] ?? []), { id: crypto.randomUUID(), texto, imagenes }] }))
  const quitarDeCola = (id: string) => chat && setColas((p) => ({ ...p, [chat.clave]: (p[chat.clave] ?? []).filter((c) => c.id !== id) }))
  // «Enviar ahora»: pasa el mensaje al principio de la cola y detiene el turno; al acabar sale el primero.
  const enviarYa = (id: string) => {
    if (!chat) return
    setColas((p) => ({ ...p, [chat.clave]: [...(p[chat.clave] ?? []).filter((c) => c.id === id), ...(p[chat.clave] ?? []).filter((c) => c.id !== id)] }))
    app.parar(chat.clave)
  }
  useEffect(() => {
    if (!chat || conv?.enCurso || conv?.cargando || conv?.error || !cola.length) return
    const [primero, ...resto] = cola
    setColas((p) => ({ ...p, [chat.clave]: resto }))
    void procesar(primero.texto, primero.imagenes)
  }, [chat?.clave, conv?.enCurso, conv?.cargando, conv?.error, cola.length])

  const apagado = usarApagado(Object.entries(app.conversaciones).some(([k, c]) => c.enCurso || c.cargando || (!c.error && !!colas[k]?.length)))
  const pie = (<>
    {apagado.pendiente && <div className="aviso-comando" role="alert">El PC se apagará en 60 s. <button onClick={apagado.cancelar}>Cancelar apagado</button></div>}
    {aviso && <div className="aviso-comando" role="status">{aviso}</div>}
    <Compositor
      enCurso={!!conv?.enCurso}
      deshabilitado={!vinculado(actual.agente) ? 'Vincula tu cuenta para escribir a este agente' : undefined}
      accesoTotal={accesoTotal} plan={plan} alCambiarPlan={setPlan}
      alCambiarAcceso={setAccesoTotal}
      placeholder={chat && chat.agente !== actual.agente ? `Seguir con ${nombre(actual.agente)} en este chat…` : chat ? 'Responde…' : `Pide algo a ${nombre(actual.agente)}…`}
      alEnviar={procesar}
      cola={cola}
      opciones={[{ id: 'ahorro', icono: 'hoja', titulo: ahorro ? 'Ahorro: sí' : 'Ahorro', detalle: `Respuestas breves${nombreProyecto(proyecto) ? ` en ${nombreProyecto(proyecto)}` : ''}`, activo: ahorro, alPulsar: () => setAhorros((p) => ({ ...p, [proyecto]: !ahorro })) }]}
      apagar={{ activo: apagado.armado, alternar: apagado.alternar }}
      alEncolar={encolar}
      alQuitarDeCola={quitarDeCola}
      alEnviarYa={enviarYa}
      alParar={() => chat && app.parar(chat.clave)}
      agente={actual.agente}
      skills={skills}
      comandos={comandos}
      alApp={alApp}
      insertar={insertar}
      introSalto={introSalto}
    >
      <SelectorModelo valor={actual} alCambiar={elegir}
        esfuerzo={esfuerzos[`${actual.agente}:${actual.modelo}`]}
        alEsfuerzo={cambiarEsfuerzo}
        esfuerzos={esfuerzos} favoritos={favoritos} alAlternarFavorito={alternarFavorito} alElegirFavorito={elegirFavorito}
        predeterminado={predeterminado} alFijar={(e) => (setPredeterminado(e), setAviso('Agente predeterminado guardado: lo usarán los chats nuevos.'))}
        aviso={chat ? 'Otra marca: sigue en este chat con el contexto' : undefined} />
      <IndicadorUso agente={actual.agente} vinculados={app.estado.filter((e) => e.vinculado).map((e) => e.id)} />
    </Compositor>
  </>)

  const nav = navegador && <><Separador variable="--w-nav" lado="der" min={280} max={1100} /><Navegador key={navegador} inicial={navegador} proyecto={proyecto} nombreProyecto={nombreProyecto(proyecto)} alCerrar={() => setNavegador(null)}
    alAdjuntar={(texto, imagen) => setInsertar((p) => ({ texto, imagen, n: (p?.n ?? 0) + 1 }))} /></>

  const bienvenida = <Bienvenida estado={app.estado} agente={actual.agente} cwd={cwd} recientes={recientes} alAgente={(a) => setEleccion(base(a))} alCwd={setCwd} pie={pie} />

  return (
    <div className={`app ${lateralOculto ? 'sin-lateral' : ''}`}>
      <span className="version">v{__VERSION__}</span>
      <BotonActualizar />
      <CitarSeleccion />
      <div className="barra-titulo" />
      <Lateral chats={app.chats} estado={app.estado} conversaciones={app.conversaciones} activo={app.activo} meta={meta}
        cargando={app.cargandoLista} alAbrir={app.abrir} alAbrirEnNueva={abrirEnNueva} alNuevo={app.nuevo}
        alNuevoEn={(ruta) => (setCwd(ruta), app.nuevo())} alEliminar={(c) => eliminar([c], `«${nombreDe(c)}»`)} alEliminarVarios={eliminar} alRecargar={app.recargar} alGestor={setGestor} alNavegador={() => setNavegador('global')} />
      <div className="principal">
        <Pestanas pestanas={tabs.pestanas} actual={tabs.actual} chats={app.chats} conversaciones={app.conversaciones}
          nombreDe={nombreDe} alSalir={async () => (await confirmar.pedir({ mensaje: '¿Salir de CheckAgent?', detalle: 'Se cierra del todo: los turnos en marcha se detienen y las tareas programadas no se ejecutan hasta que la abras de nuevo.', boton: 'Salir' })) && void window.api.salir()} alIr={tabs.ir} alCerrar={tabs.cerrar} alNueva={() => tabs.abrirEnNueva()} alMover={tabs.mover} />
        {chat
          ? <div className="cuerpo">
              <Conversacion chat={chat} titulo={nombreDe(chat)} conv={conv} pie={pie} alEditar={alEditar} vista={vista}
                alPermiso={(id, si) => app.responderPermiso(chat.clave, id, si)}
                alNavegador={() => setNavegador(navegador ? null : 'proyecto')} alContinuar={(d) => window.api.continuarEn(chat, d).catch((e) => setAviso(String(e.message ?? e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '')))} />
              {navegador && nav}
              {lateralVisible && !navegador && <><Separador variable="--w-chatlat" lado="der" min={280} max={640} /><PanelLateral est={laterales} alCerrar={() => setLateralVisible(false)} /></>}
              {panelAbierto && !navegador && <><Separador variable="--w-derecho" lado="der" min={220} max={560} /><PanelDerecho laterales={{ lista: laterales.historial, abiertos: laterales.pestanas.map((p) => p.id), abrir: (id) => (laterales.abrir(id), setLateralVisible(true)), eliminar: laterales.eliminar }} chat={chat} autocompact={autocompact} enCurso={!!conv?.enCurso} carpetas={meta.meta.carpetas[idDe(chat)] ?? []} alCarpeta={(ruta, si) => meta.carpeta(idDe(chat), ruta, si)} /></>}
            </div>
          : navegador
            ? <div className="cuerpo"><div className="sin-chat">{bienvenida}</div>{nav}</div>
            : bienvenida}
      </div>
      {gestor === 'eliminar' && <GestorEliminar chats={app.chats} nombreDe={nombreDe} alEliminar={eliminar} alCerrar={() => setGestor(null)}
        nombreProyecto={(cwd) => meta.meta.nombresProyecto[cwd] ?? proyectoDe(cwd)} emojiDe={(cwd) => meta.meta.emojis[cwd]} />}
      {gestor === 'extensiones' && <GestorExtensiones confirmar={confirmar.pedir} alCambiarSkills={cargarSkills} pestanaInicial={pestanaExt} alCerrar={() => setGestor(null)} />}
      {gestor === 'tareas' && <GestorTareas confirmar={confirmar.pedir} alCerrar={() => setGestor(null)} />}
      {gestor === 'atajos' && <GestorAtajos combos={atajos.combos} alCambiar={atajos.cambiar} alRestablecer={atajos.restablecer} alCerrar={() => setGestor(null)} />}
      {gestor === 'ajustes' && <GestorAjustes ajustes={ajustes} alAjustes={setAjustes} introSalto={introSalto} alIntro={setIntroSalto} vista={vista} alVista={setVista}
        estilo={estilo} alEstilo={setEstilo} alAbrir={(g) => (g === 'extensiones' ? abrirExtensiones('todo') : setGestor(g))} alCerrar={() => setGestor(null)} />}
      {gestor === 'buscador' && <Buscador chats={app.chats} nombreDe={nombreDe} skills={skills} comandos={comandos} acciones={acciones}
        alAbrirChat={(c) => (setGestor(null), app.abrir(c))} alUsarTexto={(texto) => (setGestor(null), setInsertar((p) => ({ texto, n: (p?.n ?? 0) + 1 })))} alCerrar={() => setGestor(null)} />}
      {gestor === 'chatgpt' && <GestorChatGPT confirmar={confirmar.pedir} alCerrar={() => setGestor(null)} />}
      {gestor === 'comandos' && <GestorComandos agente={actual.agente} skills={skills} comandos={comandos} alCerrar={() => setGestor(null)}
        alUsar={(texto) => (setGestor(null), setInsertar((p) => ({ texto, n: (p?.n ?? 0) + 1 })))} />}
      {confirmar.dialogo}
      {/* Al final del DOM: la barra de pestañas es zona de arrastre y, si el botón va antes, su drag le pisa el no-drag y se come los clics. */}
      <button className="ver-lateral toggle-panel izq" onClick={() => setLateralOculto(!lateralOculto)} aria-pressed={!lateralOculto} title={lateralOculto ? 'Mostrar el panel izquierdo' : 'Ocultar el panel izquierdo'}><Icono nombre="lateral" tam={16} /></button>
      {chat && <button className="ver-lateral derecho toggle-panel der" onClick={() => setPanelAbierto(!panelAbierto)} aria-pressed={panelAbierto} title={panelAbierto ? 'Ocultar el panel derecho (Ctrl+B)' : 'Mostrar el panel derecho (Ctrl+B)'}><Icono nombre="lateral" tam={16} /></button>}
    </div>
  )
}
