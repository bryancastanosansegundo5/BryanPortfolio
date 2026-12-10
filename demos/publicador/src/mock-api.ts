/** Sustituto de window.api para la demo web: datos ficticios y estado en memoria. */
import type { Api, Cuenta, Evento, NombrePlataforma, Plan, Programados, Video } from '@shared/tipos'
import { PLATAFORMAS } from '@shared/tipos'
import { APARIENCIA_INICIAL, type Apariencia } from '@shared/apariencia'
import { aIsoLocal, inicioPorDefecto } from '@shared/calendario'
import { portadaSvg } from './portadas'

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

const TITULARES = [
  'Cómo empezar', 'Tres trucos rápidos', 'Error común', 'Antes y después', 'Lo que nadie cuenta',
  'Mito desmontado', 'Guía en 30 segundos', 'Prueba esto hoy', 'Pregunta del día', 'Resumen semanal',
  'Hazlo más fácil', 'Un consejo útil', 'Paso a paso', 'Ideas para ti', 'Rutina básica', 'Novedades'
]
const GRUPOS: Record<number, string> = { 1: 'Grupo · 1 + 2', 2: 'Grupo · 1 + 2', 5: 'Grupo · 5 + 6', 6: 'Grupo · 5 + 6' }

const crearVideo = (i: number): Video => {
  const numero = String(i)
  return {
    numero,
    nombre: `${numero}. Ejemplo ${i}`,
    video: `C:\\Reels\\MiCuenta\\${numero}. Ejemplo ${i}.mp4`,
    portada: portadaSvg(TITULARES[(i - 1) % TITULARES.length], i - 1),
    // El reel 4 no tiene texto: sirve para ver el aviso y escribirlo a mano.
    descripcion: i === 4 ? null : `Ejemplo ${i}: ${TITULARES[(i - 1) % TITULARES.length]}.\n\nTexto de muestra para la descripción del reel. #ejemplo #demo`,
    tituloYoutube: `Ejemplo ${i}`,
    grupo: GRUPOS[i], notaGrupo: GRUPOS[i] ? 'Se publican el mismo día' : undefined
  }
}

const cuenta: Cuenta = {
  nombre: 'mi_cuenta',
  archivo_md: 'C:/Reels/MiCuenta/mi_cuenta.md',
  carpeta_origen: 'C:\\Reels\\MiCuenta',
  carpeta_subidos: 'C:\\Reels\\MiCuenta\\subidos',
  horas: ['13:00', '16:00', '20:00'],
  plataformas: {
    instagram: { activa: true, portada: true, tambien_facebook: false },
    tiktok: { activa: true, portada: true },
    youtube: { activa: true, portada: true, para_ninos: false }
  }
}

let pendientesDeSubir = Array.from({ length: 14 }, (_, i) => crearVideo(i + 1))
// Dos reels ya programados (mañana), para ver el calendario con huecos ocupados.
const manana = new Date(Date.now() + 86_400_000)
const yaHechos = [crearVideo(15), crearVideo(16)]
const programados: Programados = Object.fromEntries(['13:00', '16:00'].map((h, i) => {
  const [hh, mm] = h.split(':').map(Number)
  const f = new Date(manana.getFullYear(), manana.getMonth(), manana.getDate(), hh, mm)
  return [aIsoLocal(f), { numero: yaHechos[i].numero, redes: PLATAFORMAS.map((p) => p.id) }]
}))
let plan: Plan = {}
let apariencia: Apariencia = APARIENCIA_INICIAL
const oyentes = new Set<(e: Evento) => void>()
const emitir = (e: Evento) => oyentes.forEach((o) => o(e))
const aviso = (texto: string) => emitir({ tipo: 'log', texto: `Demo: ${texto}`, nivel: 'info' })
let parada = false

export const mockApi: Api = {
  cuentas: async () => [cuenta],
  videos: async () => pendientesDeSubir,
  inicioPorDefecto: async () => aIsoLocal(inicioPorDefecto(null)),
  programados: async () => programados,
  publicados: async () => yaHechos,
  guardarCuenta: async () => {},
  apariencia: async () => apariencia,
  guardarApariencia: async (a) => { apariencia = a },
  iniciarSesion: async () => {
    aviso('iniciar sesión no está disponible en la versión web.')
    await espera(1200)
    emitir({ tipo: 'fin' })
  },
  programar: async (_c, trabajos, prueba) => {
    parada = false
    const log = (texto: string, nivel: 'info' | 'ok' = 'info') => emitir({ tipo: 'log', texto, nivel })
    log(prueba ? 'Simulación en modo prueba (no se programa nada).' : 'Simulando la programación…')
    for (const t of trabajos) {
      const v = t.video.nombre
      const redes: NombrePlataforma[] = t.soloEn ? [t.soloEn] : t.plataformas ?? PLATAFORMAS.map((p) => p.id)
      for (const red of redes) {
        if (parada) break
        emitir({ tipo: 'plataforma', video: v, plataforma: red, estado: 'en_curso' })
        await espera(700 + Math.random() * 500)
        emitir({ tipo: 'plataforma', video: v, plataforma: red, estado: prueba ? 'prueba' : 'ok' })
        log(`${t.video.numero} programado en ${red} para ${t.fecha.replace('T', ' ')}`, 'ok')
      }
      if (parada) break
      emitir({ tipo: 'video', video: v, estado: 'ok' })
      if (!prueba) {
        programados[t.fecha] = { numero: t.video.numero, redes }
        yaHechos.push(t.video)
        pendientesDeSubir = pendientesDeSubir.filter((p) => p.nombre !== v)
      }
    }
    log(parada ? 'Parado.' : 'Listo (simulado).', 'ok')
    emitir({ tipo: 'fin' })
  },
  parar: async () => { parada = true; return true },
  marcarHecha: async (_c, t, plataforma) => {
    emitir({ tipo: 'plataforma', video: t.video.nombre, plataforma, estado: 'ok' })
    emitir({ tipo: 'fin' })
  },
  pendientes: async () => ({}),
  plan: async () => plan,
  guardarPlan: async (_c, p) => { plan = p },
  elegirImagen: async () => portadaSvg('Nueva portada', Math.floor(Math.random() * 8)),
  elegirArchivoCuenta: async () => { aviso('elegir archivos no está disponible en la versión web.'); return null },
  guardarPlantilla: async () => { aviso('la descarga de la plantilla no está disponible en la versión web.'); return false },
  navegadores: async () => ({
    actual: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    detectados: [
      { nombre: 'Google Chrome', ruta: 'C:/Program Files/Google/Chrome/Application/chrome.exe' },
      { nombre: 'Microsoft Edge', ruta: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' }
    ]
  }),
  elegirNavegador: async (ruta) => ruta ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  alEvento: (cb) => { oyentes.add(cb); return () => { oyentes.delete(cb) } }
}
