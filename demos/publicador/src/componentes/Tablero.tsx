import { useState, type ReactNode } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { PLATAFORMAS, type NombrePlataforma, type Plan, type Programados, type Video } from '@shared/tipos'
import type { Progreso } from '../App'
import { avisos, claveDia, horasDe, huecosDelDia, inicioDelDia, MARGEN_MS, portadaDe, redesDe, tituloDe, type HorasDia } from '../plan'
import { Arrastrable } from './Arrastrable'
import { type AccionPiloto, Pilotos } from './Pilotos'
import { NumeroReel, Portada } from './Portada'

interface Props {
  videos: Map<string, Video>
  plan: Plan
  desde: Date
  dias: number
  horas: string[]
  horasDia: HorasDia
  /** Ya programados de verdad en las webs (memoria de estado.json). */
  programados: Programados
  /** Esos reels por número (de la carpeta de subidos), para enseñar su portada. */
  publicados: Map<string, Video>
  vista: 'lista' | 'calendario'
  activas: NombrePlataforma[]
  progreso: Progreso
  ocupado: boolean
  elegido: string | null
  onElegir: (nombre: string) => void
  onMasDias: () => void
  onHora: (iso: string, nueva: string) => void
  onQuitar: (nombre: string) => void
  /** Reintentar una web de un reel o darla por publicada a mano. */
  onPiloto: (video: Video, plataforma: NombrePlataforma, accion: AccionPiloto) => void
  /** Saltarse un día (sin publicar) o volver a publicar en él. */
  onDescanso: (dia: Date, descanso: boolean) => void
  /** Botones de la cabecera (vista y paneles). */
  herramientas: ReactNode
  /** Botón de programar, junto al título (cuando el panel de ajustes está oculto). */
  accion?: ReactNode
}

const formatoDia = new Intl.DateTimeFormat('es-ES', { weekday: 'long' })
const formatoFecha = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })
const DIA_MS = 86_400_000
const SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

/** Los días con sus horas, en lista o en calendario; cada hora es un hueco donde soltar un reel. */
export function Tablero(p: Props) {
  // Por fecha ISO, el reel que la ocupa.
  const porFecha = new Map(Object.entries(p.plan).map(([nombre, e]) => [e.fecha, nombre]))
  const fechas = [...porFecha.keys()].map((f) => inicioDelDia(new Date(f)).getTime())
  const primero = Math.min(inicioDelDia(p.desde).getTime(), ...fechas)
  const ultimo = Math.max(primero + (p.dias - 1) * DIA_MS, ...fechas)
  const dias: Date[] = []
  for (let t = primero; t <= ultimo + 3_600_000; t += DIA_MS) dias.push(inicioDelDia(new Date(t)))
  const hoy = inicioDelDia(new Date()).getTime()
  const total = porFecha.size
  const calendario = p.vista === 'calendario'
  // En calendario, el primer día cae en su columna de la semana.
  const blancos = calendario ? (dias[0].getDay() + 6) % 7 : 0

  return (
    <section className="tablero" aria-label="Días de publicación">
      <header className="seccion-cabecera">
        {p.accion}
        {!total && <p>Arrastra reels de la galería a la hora que quieras</p>}
        <div className="herramientas">{p.herramientas}</div>
      </header>
      <div className={`dias ${calendario ? 'dias-calendario' : ''}`}>
        {calendario && SEMANA.map((d) => <span key={d} className="semana">{d}</span>)}
        {Array.from({ length: blancos }, (_, i) => <span key={`b${i}`} aria-hidden />)}
        {dias.map((dia) => {
          const clave = dia.toDateString()
          // Horas fijas del día más las que se hayan puesto a mano.
          const propias = [...porFecha.keys(), ...Object.keys(p.programados)].filter((f) => new Date(f).toDateString() === clave)
          const isos = [...new Set([...huecosDelDia(dia, horasDe(dia, p.horas, p.horasDia)), ...propias])].sort()
          const llenos = isos.filter((i) => porFecha.has(i)).length
          const hechos = isos.filter((i) => p.programados[i]).length
          const descanso = p.horasDia[claveDia(dia)]?.length === 0
          return (
            <div className={`dia ${dia.getTime() === hoy ? 'dia-hoy' : ''} ${llenos ? 'dia-con-reels' : ''} ${descanso ? 'dia-descanso' : ''} ${hechos ? 'dia-programado' : ''}`}
              key={clave}>
              <h2>
                <span className="dia-semana">{dia.getTime() === hoy ? 'Hoy' : formatoDia.format(dia)}</span>
                <span className="dia-fecha">{formatoFecha.format(dia)}</span>
                {hechos > 0 && (
                  <span className="dia-hechos" title={`${hechos} ya ${hechos === 1 ? 'programado' : 'programados'} en las webs`}>
                    ✓ {hechos}
                  </span>
                )}
                {!descanso && (
                  <button className="quitar-dia" onClick={() => p.onDescanso(dia, true)} disabled={p.ocupado}
                    title="No publicar este día (sus reels vuelven a la galería)" aria-label={`No publicar el ${formatoFecha.format(dia)}`}>
                    ×
                  </button>
                )}
              </h2>
              {descanso && (
                <button className="boton-texto dia-volver" onClick={() => p.onDescanso(dia, false)} disabled={p.ocupado}>
                  Día sin publicar: volver a usarlo
                </button>
              )}
              {isos.map((iso) => {
                const nombre = porFecha.get(iso)
                const video = nombre ? p.videos.get(nombre) : undefined
                const hecho = p.programados[iso]
                if (hecho && !video) {
                  const publicado = p.publicados.get(hecho.numero)
                  const redes = hecho.redes.length ? hecho.redes : null
                  const webs = redes ? PLATAFORMAS.filter((w) => redes.includes(w.id)).map((w) => w.etiqueta).join(', ') : ''
                  return (
                    <div key={iso} className="hueco hueco-programado"
                      title={`Reel ${hecho.numero} ya programado${webs ? ` en ${webs}` : ' en las webs'}`}>
                      <span className="hueco-hora">{iso.slice(11)}</span>
                      <div className="colocado">
                        {publicado?.portada ? (
                          <div className="tarjeta tarjeta-colocada tarjeta-publicada">
                            <NumeroReel numero={hecho.numero} />
                            <Portada video={publicado} />
                            <span className="tarjeta-texto">{publicado.nombre.replace(/^\d+\.\s*/, '')}</span>
                          </div>
                        ) : <span className="hueco-libre">✓ Reel {hecho.numero} programado</span>}
                        {redes
                          ? <Pilotos activas={redes} estados={Object.fromEntries(redes.map((r) => [r, 'ok']))} />
                          : publicado?.portada && <span className="hueco-libre">✓ Programado</span>}
                      </div>
                    </div>
                  )
                }
                return (
                  <Hueco key={iso} iso={iso} desactivado={p.ocupado} onHora={(h) => p.onHora(iso, h)}>
                    {video && nombre && (
                      <Colocado
                        video={video}
                        plan={p.plan}
                        activas={p.activas}
                        progreso={p.progreso}
                        ocupado={p.ocupado}
                        elegido={p.elegido === nombre}
                        onElegir={() => p.onElegir(nombre)}
                        onQuitar={() => p.onQuitar(nombre)}
                        onPiloto={(plataforma, accion) => p.onPiloto(video, plataforma, accion)}
                      />
                    )}
                  </Hueco>
                )
              })}
            </div>
          )
        })}
        <button className="mas-dias" onClick={p.onMasDias}>+ 7 días</button>
      </div>
    </section>
  )
}

function Hueco({ iso, desactivado, onHora, children }: {
  iso: string
  desactivado: boolean
  onHora: (hora: string) => void
  children: ReactNode
}) {
  const [editando, setEditando] = useState(false)
  const pasado = !children && new Date(iso).getTime() < Date.now() + MARGEN_MS
  const { setNodeRef, isOver } = useDroppable({ id: `hueco:${iso}`, disabled: desactivado || pasado })
  const hora = iso.slice(11)
  const terminar = (valor: string) => {
    setEditando(false)
    if (valor && valor !== hora) onHora(valor)
  }
  return (
    <div ref={setNodeRef}
      className={`hueco ${children ? 'hueco-lleno' : ''} ${pasado ? 'hueco-pasado' : ''} ${isOver ? 'hueco-encima' : ''}`}>
      {editando
        ? <input className="hueco-hora hueco-hora-campo" type="time" step={300} defaultValue={hora} autoFocus
            aria-label="Hora de este día" onBlur={(e) => terminar(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') terminar(e.currentTarget.value)
              if (e.key === 'Escape') setEditando(false)
            }} />
        : <button className="hueco-hora" onClick={() => setEditando(true)} disabled={desactivado || pasado}
            title="Cambiar esta hora solo en este día">{hora}</button>}
      {children || <span className="hueco-libre">{pasado ? 'Ya pasó' : 'Suelta aquí'}</span>}
    </div>
  )
}

function Colocado({ video, plan, activas, progreso, ocupado, elegido, onElegir, onQuitar, onPiloto }: {
  video: Video
  plan: Plan
  activas: NombrePlataforma[]
  progreso: Progreso
  ocupado: boolean
  elegido: boolean
  onElegir: () => void
  onQuitar: () => void
  onPiloto: (plataforma: NombrePlataforma, accion: AccionPiloto) => void
}) {
  const entrada = plan[video.nombre]
  const problemas = avisos(video, entrada, activas)
  const estado = progreso[video.nombre] ?? {}
  return (
    <div className={`colocado ${estado.final ? `colocado-${estado.final}` : ''}`}>
      <Arrastrable
        id={video.nombre}
        className={`tarjeta tarjeta-colocada ${elegido ? 'tarjeta-elegida' : ''}`}
        titulo="Pulsa para editar el texto y la portada; arrástralo para cambiarlo de hora"
        desactivado={ocupado}
        onClick={onElegir}
      >
        <NumeroReel numero={video.numero} />
        <Portada video={video} ruta={portadaDe(video, entrada)} />
        <span className="tarjeta-texto">{tituloDe(video, entrada)}</span>
      </Arrastrable>
      <button className="quitar-reel" onClick={onQuitar} disabled={ocupado} title="Devolver a la galería"
        aria-label={`Quitar ${video.nombre} de este día`}>×</button>
      {problemas.length > 0
        ? <span className="aviso-chip" title={problemas.join('\n')}>{problemas[0]}</span>
        : <Pilotos activas={redesDe(entrada, activas)} estados={estado} onAccion={ocupado ? undefined : onPiloto} />}
    </div>
  )
}
