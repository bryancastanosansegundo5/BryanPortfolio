/** Tipos compartidos entre el proceso principal y la interfaz. */
import type { Apariencia } from './apariencia'

export type NombrePlataforma = 'instagram' | 'tiktok' | 'youtube'

export interface OpcionesPlataforma {
  activa: boolean
  portada: boolean
  tambien_facebook?: boolean
  para_ninos?: boolean
}

export interface Cuenta {
  nombre: string
  /** Archivo .md de la cuenta: rutas de las dos carpetas y textos de cada vídeo (ver plantilla). */
  archivo_md?: string
  /** Se leen del archivo .md si lo hay. */
  carpeta_origen: string
  carpeta_subidos: string
  /** Carpeta de datos del navegador a usar. Vacío: perfil propio de la app (recomendado). */
  perfil_opera?: string
  horas: string[]
  plataformas: Record<NombrePlataforma, OpcionesPlataforma>
}

export interface Video {
  numero: string
  nombre: string
  video: string
  portada: string | null
  descripcion: string | null
  tituloYoutube: string
  /** Grupo «## …» del .md al que pertenece (p. ej. «Grupo · 81 + 80») y su nota «> …», si la tiene. */
  grupo?: string
  notaGrupo?: string
}

export interface Trabajo {
  video: Video
  /** Fecha local en formato ISO sin zona (AAAA-MM-DDTHH:MM). */
  fecha: string
  /** Cambios hechos en la app sobre el texto o la portada de la carpeta. */
  descripcion?: string
  portada?: string
  /** Webs de este reel (por defecto, todas las activas de la cuenta). */
  plataformas?: NombrePlataforma[]
  /** Solo esta web (para reintentar una concreta); el reel se da por terminado cuando estén todas las suyas. */
  soloEn?: NombrePlataforma
}

/** Plan guardado de una cuenta: por nombre de vídeo, su hueco y sus cambios. */
export type Plan = Record<string, Omit<Trabajo, 'video'>>

/** Un reel ya programado de verdad: su número y las webs donde quedó. */
export interface ReelProgramado {
  numero: string
  /** Vacío en lo anotado antes de guardar las webs. */
  redes: NombrePlataforma[]
}

/** Lo ya programado de verdad, por hora ('AAAA-MM-DDTHH:MM'). Ocupa unos bytes por reel. */
export type Programados = Record<string, ReelProgramado>

export type EstadoPaso = 'pendiente' | 'en_curso' | 'ok' | 'error' | 'prueba'

export type Evento =
  | { tipo: 'log'; texto: string; nivel: 'info' | 'ok' | 'error' }
  | { tipo: 'plataforma'; video: string; plataforma: NombrePlataforma; estado: EstadoPaso; motivo?: string }
  | { tipo: 'video'; video: string; estado: 'ok' | 'error' | 'saltado' }
  | { tipo: 'fin' }

export interface Api {
  cuentas(): Promise<Cuenta[]>
  videos(cuenta: string): Promise<Video[]>
  inicioPorDefecto(cuenta: string): Promise<string>
  programados(cuenta: string): Promise<Programados>
  /** Reels ya programados que siguen en la memoria, leídos de la carpeta de subidos (para verlos en el calendario). */
  publicados(cuenta: string): Promise<Video[]>
  guardarCuenta(cuenta: Cuenta): Promise<void>
  apariencia(): Promise<Apariencia>
  guardarApariencia(apariencia: Apariencia): Promise<void>
  iniciarSesion(cuenta: string): Promise<void>
  programar(cuenta: string, trabajos: Trabajo[], prueba: boolean): Promise<void>
  /** Para la publicación en curso (lo ya hecho queda guardado). */
  parar(): Promise<boolean>
  /** Da un reel por publicado en una web (lo hizo el usuario a mano). */
  marcarHecha(cuenta: string, trabajo: Trabajo, plataforma: NombrePlataforma): Promise<void>
  /** Webs ya hechas de los reels a medias, por nombre del vídeo. */
  pendientes(cuenta: string): Promise<Record<string, NombrePlataforma[]>>
  plan(cuenta: string): Promise<Plan>
  guardarPlan(cuenta: string, plan: Plan): Promise<void>
  /** Abre el selector de imágenes; null si se cancela. */
  elegirImagen(): Promise<string | null>
  /** Elige el .md de la cuenta y la devuelve con las carpetas leídas de él. */
  elegirArchivoCuenta(cuenta: string): Promise<Cuenta | null>
  guardarPlantilla(): Promise<boolean>
  navegadores(): Promise<ConfigNavegador>
  /** Ruta de un navegador detectado, o null para elegir el .exe a mano. Devuelve la ruta guardada. */
  elegirNavegador(ruta: string | null): Promise<string | null>
  alEvento(cb: (evento: Evento) => void): () => void
}

export interface Navegador {
  nombre: string
  ruta: string
}

export interface ConfigNavegador {
  actual: string
  detectados: Navegador[]
}

export const PLATAFORMAS: { id: NombrePlataforma; etiqueta: string; corta: string }[] = [
  { id: 'instagram', etiqueta: 'Instagram', corta: 'IG' },
  { id: 'tiktok', etiqueta: 'TikTok', corta: 'TT' },
  { id: 'youtube', etiqueta: 'YouTube', corta: 'YT' }
]
