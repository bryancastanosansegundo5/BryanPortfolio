/** Reglas del tablero: huecos, colocación de reels y avisos antes de programar. */
import type { NombrePlataforma, Plan, Video } from '@shared/tipos'
import { aIsoLocal } from '@shared/calendario'
import { tituloYoutube } from '@shared/texto'

export type Entrada = Plan[string]

export const MARGEN_MS = 30 * 60 * 1000 // las webs exigen programar con antelación
const MAX_DIAS_TIKTOK = 10
const DIA_MS = 86_400_000

export const textoDe = (v: Video, e?: Entrada): string => e?.descripcion ?? v.descripcion ?? ''
export const portadaDe = (v: Video, e?: Entrada): string | null => e?.portada ?? v.portada
export const tituloDe = (v: Video, e?: Entrada): string => {
  const texto = textoDe(v, e)
  return texto.trim() ? tituloYoutube(texto) : v.nombre.replace(/^\d+\.\s*/, '')
}

export const inicioDelDia = (f: Date) => new Date(f.getFullYear(), f.getMonth(), f.getDate())

/** Horas cambiadas a mano para un día concreto ({'AAAA-MM-DD': ['13:00', …]}). */
export type HorasDia = Record<string, string[]>
export const claveDia = (dia: Date) => aIsoLocal(inicioDelDia(dia)).slice(0, 10)
export const horasDe = (dia: Date, horas: string[], propias: HorasDia): string[] => propias[claveDia(dia)] ?? horas

/** Webs de un reel: las suyas (si se han tocado) dentro de las activas de la cuenta. */
export const redesDe = (e: Entrada | undefined, activas: NombrePlataforma[]): NombrePlataforma[] =>
  e?.plataformas ? activas.filter((n) => e.plataformas!.includes(n)) : activas

/** Fechas ISO de las horas fijas de un día. */
export const huecosDelDia = (dia: Date, horas: string[]): string[] =>
  [...horas].sort().map((h) => {
    const [hh, mm] = h.split(':').map(Number)
    return aIsoLocal(new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), hh, mm))
  })

export function avisos(v: Video, e: Entrada, activas: NombrePlataforma[]): string[] {
  const lista: string[] = []
  const cuando = new Date(e.fecha)
  const redes = redesDe(e, activas)
  if (!redes.length) lista.push('No tiene ninguna web')
  if (!textoDe(v, e).trim()) lista.push('Falta el texto')
  if (cuando.getTime() < Date.now() + MARGEN_MS) lista.push('La hora ya pasó o está a menos de 30 min')
  if (redes.includes('tiktok')) {
    if (cuando.getTime() > Date.now() + MAX_DIAS_TIKTOK * DIA_MS) lista.push('TikTok solo programa hasta 10 días vista')
    if (cuando.getMinutes() % 5) lista.push('TikTok solo acepta minutos de 5 en 5')
  }
  return lista
}

/** Los primeros huecos libres a partir de `desde`. */
export function huecosLibres(
  plan: Plan, desde: Date, horas: (dia: Date) => string[], cantidad: number, yaProgramados: string[] = []
): string[] {
  const ocupados = new Set([...Object.values(plan).map((e) => e.fecha), ...yaProgramados])
  const minimo = aIsoLocal(new Date(Math.max(desde.getTime(), Date.now() + MARGEN_MS)))
  const libres: string[] = []
  const dia = inicioDelDia(desde)
  for (let i = 0; i < 366 && libres.length < cantidad; i++) {
    for (const iso of huecosDelDia(dia, horas(dia))) {
      if (iso >= minimo && !ocupados.has(iso) && libres.length < cantidad) libres.push(iso)
    }
    dia.setDate(dia.getDate() + 1)
  }
  return libres
}

/** Coloca un reel en un hueco. Si estaba ocupado, intercambian sitio (o el otro vuelve a la bandeja). */
export function colocar(plan: Plan, nombre: string, fecha: string): Plan {
  const nuevo = { ...plan }
  const previa = nuevo[nombre]?.fecha
  const ocupante = Object.keys(nuevo).find((n) => n !== nombre && nuevo[n].fecha === fecha)
  if (ocupante) {
    if (previa) nuevo[ocupante] = { ...nuevo[ocupante], fecha: previa }
    else delete nuevo[ocupante]
  }
  nuevo[nombre] = { ...nuevo[nombre], fecha }
  return nuevo
}

/** Cambia una hora de un solo día (y mueve el reel que la ocupe). */
export function cambiarHoraDia(plan: Plan, propias: HorasDia, horas: string[], iso: string, nueva: string): [Plan, HorasDia] {
  const dia = new Date(iso)
  const lista = horasDe(dia, horas, propias).filter((h) => h !== iso.slice(11))
  const ocupante = Object.keys(plan).find((n) => plan[n].fecha === iso)
  const nuevoPlan = ocupante ? colocar(plan, ocupante, `${iso.slice(0, 11)}${nueva}`) : plan
  return [nuevoPlan, { ...propias, [claveDia(dia)]: [...new Set([...lista, nueva])].sort() }]
}

export function quitar(plan: Plan, nombre: string): Plan {
  const nuevo = { ...plan }
  delete nuevo[nombre]
  return nuevo
}

/** Vídeos agrupados como en el .md («## Grupo …»), en orden; los que no tienen grupo van cada uno solo. */
export function agrupar(videos: Video[]): { grupo?: string; nota?: string; videos: Video[] }[] {
  const grupos: { grupo?: string; nota?: string; videos: Video[] }[] = []
  for (const v of videos) {
    const ultimo = grupos.at(-1)
    if (v.grupo && ultimo?.grupo === v.grupo) ultimo.videos.push(v)
    else grupos.push({ grupo: v.grupo, nota: v.notaGrupo, videos: [v] })
  }
  return grupos
}

/**
 * Coloca grupos de reels en orden: cada grupo en el primer día (de `dias`) con sitio para el grupo entero.
 * Si un grupo no cabe en ningún día, ocupa los huecos libres que haya, seguidos.
 */
export function repartirPorGrupos(
  plan: Plan, grupos: string[][], dias: Date[], horas: (dia: Date) => string[], yaProgramados: string[]
): Plan {
  const minimo = aIsoLocal(new Date(Date.now() + MARGEN_MS))
  let nuevo = plan
  for (const grupo of grupos) {
    const ocupados = new Set([...Object.values(nuevo).map((e) => e.fecha), ...yaProgramados])
    const libresDe = (dia: Date) => huecosDelDia(dia, horas(dia)).filter((iso) => iso >= minimo && !ocupados.has(iso))
    const dia = dias.find((d) => libresDe(d).length >= grupo.length)
    const huecos = dia ? libresDe(dia) : dias.flatMap(libresDe)
    grupo.slice(0, huecos.length).forEach((nombre, i) => { nuevo = colocar(nuevo, nombre, huecos[i]) })
  }
  return nuevo
}
