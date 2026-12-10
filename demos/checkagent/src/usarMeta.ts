/** Datos propios de CheckAgent sobre chats y proyectos: fijados, no leídos, archivados, nombres y plegados. */
import type { Chat } from '@shared/tipos'
import { usarPreferencia } from './preferencia'

export interface Meta {
  fijados: string[]
  noLeidos: string[]
  archivados: string[]
  proyectosFijados: string[]
  plegados: string[]
  nombres: Record<string, string>
  nombresProyecto: Record<string, string>
  emojis: Record<string, string>
  /** Carpetas extra añadidas a cada chat (clave: idDe del chat). */
  carpetas: Record<string, string[]>
}
export type ListaMeta = 'fijados' | 'noLeidos' | 'archivados' | 'proyectosFijados' | 'plegados'

const inicial: Meta = { fijados: [], noLeidos: [], archivados: [], proyectosFijados: [], plegados: [], nombres: {}, nombresProyecto: {}, emojis: {}, carpetas: {} }

/** Identificador estable de un chat entre reinicios. */
export const idDe = (c: Pick<Chat, 'agente' | 'id'>) => `${c.agente}:${c.id}`

export function usarMeta() {
  const [guardada, setMeta] = usarPreferencia<Meta>('meta', inicial)
  const meta = { ...inicial, ...guardada }

  /** Añade (si = true) o quita (si = false) valores de una lista. */
  const marcar = (lista: ListaMeta, valores: string[], si: boolean) => setMeta((m) => {
    const actual = new Set({ ...inicial, ...m }[lista])
    for (const v of valores) si ? actual.add(v) : actual.delete(v)
    return { ...inicial, ...m, [lista]: [...actual] }
  })

  const nombrar = (campo: 'nombres' | 'nombresProyecto' | 'emojis', clave: string, nombre: string) => setMeta((m) => {
    const nombres = { ...{ ...inicial, ...m }[campo] }
    if (nombre.trim()) nombres[clave] = nombre.trim()
    else delete nombres[clave]
    return { ...inicial, ...m, [campo]: nombres }
  })

  /** Añade (si = true) o quita una carpeta extra de un chat. */
  const carpeta = (chat: string, ruta: string, si: boolean) => setMeta((m) => {
    const base = { ...inicial, ...m }
    const resto = (base.carpetas[chat] ?? []).filter((r) => r !== ruta)
    return { ...base, carpetas: { ...base.carpetas, [chat]: si ? [...resto, ruta] : resto } }
  })

  const tiene = (lista: ListaMeta, valor: string) => meta[lista].includes(valor)
  const alternar = (lista: ListaMeta, valor: string) => marcar(lista, [valor], !tiene(lista, valor))

  return { meta, marcar, nombrar, carpeta, tiene, alternar }
}
export type MetaApi = ReturnType<typeof usarMeta>
