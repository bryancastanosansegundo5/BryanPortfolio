import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import {
  DndContext, DragOverlay, PointerSensor, useSensor, useSensors, type DragEndEvent, type DragStartEvent
} from '@dnd-kit/core'
import type { ConfigNavegador, Cuenta, EstadoPaso, Evento, NombrePlataforma, Plan, Programados, Video } from '@shared/tipos'
import { PanelLateral } from './componentes/PanelLateral'
import { Tablero } from './componentes/Tablero'
import { BotonProgramar } from './componentes/BotonProgramar'
import type { AccionPiloto } from './componentes/Pilotos'
import { Bandeja } from './componentes/Bandeja'
import { Editor } from './componentes/Editor'
import { Portada } from './componentes/Portada'
import { Registro, type LineaRegistro } from './componentes/Registro'
import { PanelApariencia } from './componentes/PanelApariencia'
import { Divisor } from './componentes/Divisor'
import { usarFlip } from './usarFlip'
import { usarGuardado } from './usarGuardado'
import { aplicarApariencia } from './tema'
import {
  agrupar, avisos, cambiarHoraDia, claveDia, colocar, horasDe, huecosLibres, inicioDelDia, portadaDe, quitar,
  repartirPorGrupos, type Entrada,
  type HorasDia
} from './plan'
import type { Apariencia } from '@shared/apariencia'

export type Progreso = Record<string, Partial<Record<NombrePlataforma, EstadoPaso>> & { final?: string }>

const DIAS_INICIALES = 14
const DIA_MS = 86_400_000

/** Cómo se ve la app: vista de los días, paneles visibles y sus anchos. Se recuerda entre aperturas. */
const INTERFAZ = {
  vista: 'lista' as 'lista' | 'calendario',
  lateral: true,
  galeria: true,
  galeriaAbajo: false,
  registro: true,
  anchoLateral: 300,
  anchoGaleria: 420,
  altoGaleria: 300,
  dias: DIAS_INICIALES,
  /** Galería y reparto por los grupos «## …» del .md. */
  agrupar: true
}
const limitar = (valor: number, min: number, max: number) => Math.min(max, Math.max(min, valor))

export function App() {
  const [cuentas, setCuentas] = useState<Cuenta[]>([])
  const [cuenta, setCuenta] = useState<Cuenta | null>(null)
  const [videos, setVideos] = useState<Video[]>([])
  const [plan, setPlan] = useState<Plan>({})
  const [programados, setProgramados] = useState<Programados>({})
  const [publicados, setPublicados] = useState<Map<string, Video>>(new Map())
  const [inicio, setInicio] = useState('')
  const [elegido, setElegido] = useState<string | null>(null)
  const [arrastrado, setArrastrado] = useState<string | null>(null)
  const [prueba, setPrueba] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [progreso, setProgreso] = useState<Progreso>({})
  const [registro, setRegistro] = useState<LineaRegistro[]>([])
  const [apariencia, setApariencia] = useState<Apariencia | null>(null)
  const [verApariencia, setVerApariencia] = useState(false)
  const [navegador, setNavegador] = useState<ConfigNavegador | null>(null)
  const [ui, setUi] = usarGuardado('interfaz', INTERFAZ)
  const dias = ui.dias
  const setDias = (cambio: (d: number) => number) =>
    setUi((u) => (cambio(u.dias) === u.dias ? u : { ...u, dias: cambio(u.dias) }))
  const [horasDia, setHorasDia] = usarGuardado<HorasDia>(`horasDia:${cuenta?.nombre ?? ''}`, {})
  const guardado = useRef<ReturnType<typeof setTimeout>>(undefined)
  const raiz = useRef<HTMLDivElement>(null)
  const capturarFlip = usarFlip(plan)
  // Distancia mínima para que un clic no se tome como arrastre.
  const sensores = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const recargar = useCallback(async (c: Cuenta) => {
    const [lista, guardadoPlan, hechos] = await Promise.all([
      window.api.videos(c.nombre), window.api.plan(c.nombre), window.api.programados(c.nombre)
    ])
    setProgramados(hechos)
    window.api.publicados(c.nombre).then((l) => setPublicados(new Map(l.map((v) => [v.numero, v]))))
    // Webs ya hechas de los reels a medias (de otra sesión): se pintan en verde.
    const medias = await window.api.pendientes(c.nombre)
    setProgreso((p) => ({
      ...p,
      ...Object.fromEntries(Object.entries(medias).map(([v, hechas]) =>
        [v, { ...p[v], ...Object.fromEntries(hechas.map((h) => [h, 'ok' as const])) }]))
    }))
    // Lo ya programado sale de la carpeta: se quita también del plan.
    const nombres = new Set(lista.map((v) => v.nombre))
    const limpio = Object.fromEntries(Object.entries(guardadoPlan).filter(([n]) => nombres.has(n)))
    if (Object.keys(limpio).length !== Object.keys(guardadoPlan).length) window.api.guardarPlan(c.nombre, limpio)
    setVideos(lista)
    setPlan(limpio)
    setInicio(await window.api.inicioPorDefecto(c.nombre))
    setElegido(null)
  }, [])

  useEffect(() => {
    window.api.cuentas().then((lista) => {
      setCuentas(lista)
      setCuenta(lista[0] ?? null)
      if (lista[0]) recargar(lista[0])
    })
  }, [recargar])

  useEffect(() => {
    window.api.navegadores().then(setNavegador)
  }, [])

  useEffect(() => {
    window.api.apariencia().then((a) => {
      aplicarApariencia(a)
      setApariencia(a)
    })
  }, [])

  // Vista previa inmediata; se guarda en config.json tras una breve pausa.
  const cambiarApariencia = (a: Apariencia) => {
    aplicarApariencia(a)
    setApariencia(a)
    clearTimeout(guardado.current)
    guardado.current = setTimeout(() => window.api.guardarApariencia(a), 300)
  }

  useEffect(() => window.api.alEvento((evento: Evento) => {
    if (evento.tipo === 'log') setRegistro((r) => [...r, { ...evento, hora: new Date() }])
    if (evento.tipo === 'plataforma') {
      setProgreso((p) => ({ ...p, [evento.video]: { ...p[evento.video], [evento.plataforma]: evento.estado } }))
    }
    if (evento.tipo === 'video') {
      setProgreso((p) => ({ ...p, [evento.video]: { ...p[evento.video], final: evento.estado } }))
    }
    if (evento.tipo === 'fin') setOcupado(false)
  }), [])

  // Única secuencia de entrada: el panel se asienta y los días caen en cascada.
  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!videos.length) return
    gsap.timeline({ defaults: { ease: 'power3.out', clearProps: 'all' } })
      .from('.panel-lateral > *', { x: -24, opacity: 0, stagger: 0.04, duration: 0.6 })
      .from('.dia', { y: 32, opacity: 0, stagger: 0.04, duration: 0.6 }, '-=0.45')
      .from('.bandeja-tira > *', { y: 24, opacity: 0, stagger: 0.015, duration: 0.45 }, '-=0.4')
  }, { scope: raiz, dependencies: [cuenta?.nombre, videos.length > 0] })

  const porNombre = useMemo(() => new Map(videos.map((v) => [v.nombre, v])), [videos])
  const activas = cuenta
    ? (Object.keys(cuenta.plataformas) as NombrePlataforma[]).filter((n) => cuenta.plataformas[n].activa)
    : []
  const desde = useMemo(() => new Date(inicio || Date.now()), [inicio])
  const horasDeDia = (dia: Date) => horasDe(dia, cuenta?.horas ?? [], horasDia)

  // El calendario crece hasta el último reel colocado, pero no encoge al quitar uno (no salta el scroll).
  useEffect(() => {
    const ultimo = Math.max(0, ...Object.values(plan).map((e) => inicioDelDia(new Date(e.fecha)).getTime()))
    const necesarios = Math.round((ultimo - inicioDelDia(desde).getTime()) / DIA_MS) + 1
    setDias((d) => Math.max(d, necesarios))
  }, [plan, desde])

  // Reels colocados, en orden de fecha, separados en listos y con avisos.
  const colocados = Object.entries(plan)
    .map(([nombre, entrada]) => ({ video: porNombre.get(nombre), entrada }))
    .filter((c): c is { video: Video; entrada: Entrada } => !!c.video)
    .sort((a, b) => a.entrada.fecha.localeCompare(b.entrada.fecha))
  const listos = colocados.filter((c) => !avisos(c.video, c.entrada, activas).length)

  /** Todo cambio del plan pasa por aquí: anima lo que se mueve y lo guarda (con una breve pausa al escribir). */
  const guardadoPlan = useRef<ReturnType<typeof setTimeout>>(undefined)
  const cambiarPlan = (nuevo: Plan, animar = true) => {
    if (!cuenta) return
    if (animar) capturarFlip()
    setPlan(nuevo)
    clearTimeout(guardadoPlan.current)
    guardadoPlan.current = setTimeout(() => window.api.guardarPlan(cuenta.nombre, nuevo), 300)
  }

  // Huecos libres dentro de los días a publicar (los días quitados no tienen horas).
  const listaDias = Array.from({ length: dias }, (_, i) => new Date(desde.getFullYear(), desde.getMonth(), desde.getDate() + i))
  // Agrupados: cada grupo del .md va entero al mismo día. Sin agrupar: uno tras otro.
  const repartir = (lista: Video[]) => repartirPorGrupos(plan,
    ui.agrupar ? agrupar(lista).map((g) => g.videos.map((v) => v.nombre)) : lista.map((v) => [v.nombre]),
    listaDias, horasDeDia, Object.keys(programados))
  const conTexto = videos.filter((v) => v.descripcion && !plan[v.nombre])
  const repartido = repartir(conTexto)
  const repartibles = Object.keys(repartido).length - Object.keys(plan).length

  const descansar = (dia: Date, descanso: boolean) => {
    const clave = claveDia(dia)
    if (descanso) {
      setHorasDia({ ...horasDia, [clave]: [] })
      const fuera = Object.keys(plan).filter((n) => plan[n].fecha.startsWith(clave))
      if (fuera.length) cambiarPlan(fuera.reduce(quitar, plan))
      if (elegido && fuera.includes(elegido)) setElegido(null)
    } else {
      const { [clave]: _, ...resto } = horasDia
      setHorasDia(resto)
    }
  }

  const anadir = (video: Video) => {
    const [hueco] = huecosLibres(plan, desde, horasDeDia, 1, Object.keys(programados))
    if (!hueco) return
    cambiarPlan(colocar(plan, video.nombre, hueco))
    if (!video.descripcion) setElegido(video.nombre) // para escribirle el texto
  }

  const rellenar = () => cambiarPlan(repartido)
  const ponerGrupo = (lista: Video[]) => cambiarPlan(repartir(lista.filter((v) => v.descripcion)))

  const quitarUno = (nombre: string) => {
    cambiarPlan(quitar(plan, nombre))
    if (elegido === nombre) setElegido(null)
  }

  const vaciar = () => {
    cambiarPlan({})
    setElegido(null)
  }

  const cambiarHora = (iso: string, nueva: string) => {
    if (!cuenta) return
    const [nuevoPlan, nuevasHoras] = cambiarHoraDia(plan, horasDia, cuenta.horas, iso, nueva)
    setHorasDia(nuevasHoras)
    if (nuevoPlan !== plan) cambiarPlan(nuevoPlan)
  }

  const alSoltar = ({ active, over }: DragEndEvent) => {
    setArrastrado(null)
    const nombre = String(active.id)
    const destino = over ? String(over.id) : null
    if (destino === 'bandeja' && plan[nombre]) quitarUno(nombre)
    if (destino?.startsWith('hueco:')) cambiarPlan(colocar(plan, nombre, destino.slice(6)))
  }

  const actualizarCuenta = (cambios: Partial<Cuenta>) => {
    if (!cuenta) return
    const nueva = { ...cuenta, ...cambios }
    setCuenta(nueva)
    setCuentas((cs) => cs.map((c) => (c.nombre === nueva.nombre ? nueva : c)))
    window.api.guardarCuenta(nueva)
  }

  const cambiarCuenta = (nombre: string) => {
    const nueva = cuentas.find((c) => c.nombre === nombre)
    if (nueva) {
      setCuenta(nueva)
      recargar(nueva)
    }
  }

  const iniciarSesion = async () => {
    if (!cuenta) return
    setOcupado(true)
    setRegistro((r) => [...r, { tipo: 'log', nivel: 'info', hora: new Date(),
      texto: 'Inicia sesión en las tres pestañas del navegador y cierra la ventana al terminar' }])
    await window.api.iniciarSesion(cuenta.nombre)
  }

  const elegirArchivo = async () => {
    if (!cuenta) return
    const nueva = await window.api.elegirArchivoCuenta(cuenta.nombre)
    if (!nueva) return
    setCuenta(nueva)
    setCuentas((cs) => cs.map((c) => (c.nombre === nueva.nombre ? nueva : c)))
    await recargar(nueva)
  }

  const descargarPlantilla = async () => {
    if (await window.api.guardarPlantilla()) {
      setRegistro((r) => [...r, { tipo: 'log', nivel: 'ok', hora: new Date(),
        texto: 'Plantilla guardada: rellena las dos rutas y los textos, y elígela como archivo de la cuenta' }])
    }
  }

  const elegirNavegador = async (ruta: string | null) => {
    const elegida = await window.api.elegirNavegador(ruta)
    if (elegida) setNavegador((n) => n && { ...n, actual: elegida })
  }

  const programar = async () => {
    if (!cuenta || !listos.length) return
    setOcupado(true)
    setElegido(null)
    // Se conserva lo ya publicado (en verde): esas webs no se vuelven a subir.
    setProgreso((p) => Object.fromEntries(Object.entries(p).map(([v, e]) =>
      [v, Object.fromEntries(Object.entries(e).filter(([, estado]) => estado === 'ok'))])))
    const trabajos = listos.map(({ video, entrada }) => ({ video, ...entrada }))
    await window.api.programar(cuenta.nombre, trabajos, prueba)
    if (!prueba) await recargar(cuenta)
  }

  // Un piloto sin terminar: reintentar solo esa web, o darla por publicada (el usuario lo hizo a mano).
  const accionPiloto = async (video: Video, plataforma: NombrePlataforma, accion: AccionPiloto) => {
    if (!cuenta) return
    const trabajo = { video, ...plan[video.nombre] }
    setOcupado(true)
    if (accion === 'marcar') await window.api.marcarHecha(cuenta.nombre, trabajo, plataforma)
    else await window.api.programar(cuenta.nombre, [{ ...trabajo, soloEn: plataforma }], prueba)
    if (!prueba) await recargar(cuenta)
  }

  const videoElegido = elegido ? porNombre.get(elegido) : undefined
  const videoArrastrado = arrastrado ? porNombre.get(arrastrado) : undefined

  const alternar = (clave: 'lateral' | 'galeria' | 'registro') => setUi((u) => ({ ...u, [clave]: !u[clave] }))
  const herramientas = (
    <>
      <div className="segmentado" role="group" aria-label="Vista de los días">
        {(['lista', 'calendario'] as const).map((v) => (
          <button key={v} aria-pressed={ui.vista === v} onClick={() => setUi((u) => ({ ...u, vista: v }))}>
            {v === 'lista' ? 'Lista' : 'Calendario'}
          </button>
        ))}
      </div>
      <div className="segmentado" role="group" aria-label="Paneles visibles">
        <button aria-pressed={ui.lateral} onClick={() => alternar('lateral')}>Ajustes</button>
        <button aria-pressed={ui.galeria} onClick={() => alternar('galeria')}>Galería</button>
        <button aria-pressed={ui.registro} onClick={() => alternar('registro')}>Registro</button>
      </div>
      {ui.galeria && (
        <div className="segmentado" role="group" aria-label="Dónde va la galería">
          <button aria-pressed={!ui.galeriaAbajo} onClick={() => setUi((u) => ({ ...u, galeriaAbajo: false }))}>Derecha</button>
          <button aria-pressed={ui.galeriaAbajo} onClick={() => setUi((u) => ({ ...u, galeriaAbajo: true }))}>Abajo</button>
        </div>
      )}
    </>
  )

  return (
    <div className="app" ref={raiz}
      style={{ gridTemplateColumns: ui.lateral ? `${ui.anchoLateral}px minmax(0, 1fr)` : 'minmax(0, 1fr)' }}>
      <div className="barra-titulo" />
      <span className="version-app">{__VERSION__}</span>
      {ui.lateral && <PanelLateral
        cuentas={cuentas}
        cuenta={cuenta}
        inicio={inicio}
        dias={dias}
        onDias={(d) => setDias(() => d)}
        prueba={prueba}
        ocupado={ocupado}
        onCuenta={cambiarCuenta}
        onInicio={setInicio}
        onPrueba={setPrueba}
        onActualizar={actualizarCuenta}
        onIniciarSesion={iniciarSesion}
        navegador={navegador}
        onNavegador={elegirNavegador}
        onArchivo={elegirArchivo}
        onPlantilla={descargarPlantilla}
        onApariencia={() => setVerApariencia(true)}
      />}
      {ui.lateral && (
        <Divisor etiqueta="Ancho del panel de ajustes" posicion={{ top: 40, bottom: 0, left: ui.anchoLateral - 3 }}
          onMover={(dx) => setUi((u) => ({ ...u, anchoLateral: limitar(u.anchoLateral + dx, 240, 480) }))}
          onReiniciar={() => setUi((u) => ({ ...u, anchoLateral: INTERFAZ.anchoLateral }))} />
      )}
      <DndContext sensors={sensores} onDragStart={({ active }: DragStartEvent) => setArrastrado(String(active.id))}
        onDragEnd={alSoltar} onDragCancel={() => setArrastrado(null)}>
        <main className="principal"
          style={!ui.galeria ? { gridTemplateColumns: 'minmax(0, 1fr)' }
            : ui.galeriaAbajo
              ? { gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: `minmax(0, 1fr) ${ui.altoGaleria}px auto` }
              : { gridTemplateColumns: `minmax(0, 1fr) ${ui.anchoGaleria}px` }}>
          <Tablero
            videos={porNombre}
            plan={plan}
            desde={desde}
            dias={dias}
            horas={cuenta?.horas ?? []}
            horasDia={horasDia}
            programados={programados}
            publicados={publicados}
            vista={ui.vista}
            activas={activas}
            progreso={progreso}
            ocupado={ocupado}
            elegido={elegido}
            onElegir={(n) => setElegido(n === elegido ? null : n)}
            onMasDias={() => setDias((d) => d + 7)}
            onHora={cambiarHora}
            onQuitar={quitarUno}
            onPiloto={accionPiloto}
            accion={<>
              <BotonProgramar ocupado={ocupado} prueba={prueba} cantidad={listos.length}
                onProgramar={programar} onParar={() => window.api.parar()} />
              {colocados.length > listos.length && !ocupado && (
                <p className="nota-avisos">{colocados.length - listos.length} con avisos no se incluirán</p>
              )}
            </>}
            onDescanso={descansar}
            herramientas={herramientas}
          />
          {ui.galeria && <Bandeja videos={videos.filter((v) => !plan[v.nombre])} ocupado={ocupado} onAnadir={anadir}
            onRellenar={rellenar} cantidad={repartibles} agrupado={ui.agrupar} onGrupo={ponerGrupo}
            onAgrupar={(agrupar) => setUi((u) => ({ ...u, agrupar }))} colocados={colocados.length} onVaciar={vaciar} abajo={ui.galeriaAbajo}
            divisor={ui.galeriaAbajo
              ? <Divisor horizontal etiqueta="Alto de la galería" posicion={{ top: -4, left: 0, right: 0 }}
                  onMover={(d) => setUi((u) => ({ ...u, altoGaleria: limitar(u.altoGaleria - d, 160, 800) }))}
                  onReiniciar={() => setUi((u) => ({ ...u, altoGaleria: INTERFAZ.altoGaleria }))} />
              : <Divisor etiqueta="Ancho de la galería" posicion={{ top: 0, bottom: 0, left: -4 }}
                  onMover={(d) => setUi((u) => ({ ...u, anchoGaleria: limitar(u.anchoGaleria - d, 240, 900) }))}
                  onReiniciar={() => setUi((u) => ({ ...u, anchoGaleria: INTERFAZ.anchoGaleria }))} />}
            vacia={!cuenta?.carpeta_origen
              ? 'Elige el archivo .md de tu cuenta en el panel lateral (o descarga la plantilla)'
              : videos.length ? 'Todos los reels de la carpeta tienen día' : 'No hay vídeos .mp4 en la carpeta del archivo'} />}
          {ui.registro && <Registro lineas={registro} />}
        </main>
        <DragOverlay dropAnimation={null}>
          {videoArrastrado && (
            <div className="fantasma">
              <Portada video={videoArrastrado} ruta={portadaDe(videoArrastrado, plan[videoArrastrado.nombre])} />
            </div>
          )}
        </DragOverlay>
      </DndContext>
      {videoElegido && plan[videoElegido.nombre] && (
        <Editor
          key={videoElegido.nombre}
          video={videoElegido}
          entrada={plan[videoElegido.nombre]}
          activas={activas}
          ocupado={ocupado}
          onCambiar={(cambios) => cambiarPlan({ ...plan, [videoElegido.nombre]: { ...plan[videoElegido.nombre], ...cambios } }, false)}
          onHora={(hora) => cambiarPlan(colocar(plan, videoElegido.nombre, `${plan[videoElegido.nombre].fecha.slice(0, 11)}${hora}`))}
          onQuitar={() => quitarUno(videoElegido.nombre)}
          onCerrar={() => setElegido(null)}
        />
      )}
      {verApariencia && apariencia && (
        <PanelApariencia apariencia={apariencia} onCambiar={cambiarApariencia} onCerrar={() => setVerApariencia(false)} />
      )}
    </div>
  )
}
