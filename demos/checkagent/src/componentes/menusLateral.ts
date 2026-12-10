/** Opciones del botón derecho para chats y proyectos (mezcla de las de Claude Code y Codex, sin duplicados). */
import type { DestinoAbrir } from '@shared/tipos'
import { idDe, type MetaApi } from '../usarMeta'
import type { ChatUI } from '../usarChats'
import type { ElementoMenu, OpcionMenu } from './MenuContextual'

export interface Contexto {
  meta: MetaApi
  renombrar: (clave: string) => void
  verArchivados: boolean
  alNuevoEn: (cwd: string) => void
  alEliminar: (c: ChatUI) => void
  alAbrirEnNueva: (c: ChatUI) => void
  proyectos: string[]
  chatsDe: (cwd: string) => ChatUI[]
  alEliminarProyecto: (cwd: string) => void
}

const EMOJIS = ['🚀', '💡', '🔥', '⭐', '🎯', '🧪', '🛠️', '📦', '🎨', '🎮', '🤖', '📊', '🌐', '📱', '💰', '🎬', '📚', '🔒', '🐛', '❤️']

const copiar = (texto: string) => navigator.clipboard.writeText(texto)

const abrirEn = (ruta: string): OpcionMenu => ({
  etiqueta: 'Abrir en', icono: 'abrir',
  hijos: ([['Explorador', 'explorador', 'carpeta'], ['Terminal', 'terminal', 'terminal'], ['VS Code', 'vscode', 'editar']] as const)
    .map(([etiqueta, destino, icono]) => ({ etiqueta, icono, accion: () => window.api.abrirEn(destino as DestinoAbrir, ruta) }))
})

export function menuChat(c: ChatUI, x: Contexto): ElementoMenu[] {
  const id = idDe(c)
  const { tiene, alternar } = x.meta
  const reanudar = c.agente === 'claude' ? `claude --resume ${c.id}` : `codex resume ${c.id}`
  return [
    { etiqueta: 'Renombrar', icono: 'editar', tecla: 'R', accion: () => x.renombrar(c.clave) },
    { etiqueta: tiene('fijados', id) ? 'Desfijar' : 'Fijar', icono: 'fijar', tecla: 'P', accion: () => alternar('fijados', id) },
    { etiqueta: tiene('noLeidos', id) ? 'Marcar como leído' : 'Marcar como no leído', icono: 'ojo', tecla: 'U', accion: () => alternar('noLeidos', id) },
    { etiqueta: 'Abrir en nueva pestaña', icono: 'mas', tecla: 'W', accion: () => x.alAbrirEnNueva(c) },
    '-',
    ...(c.cwd ? [abrirEn(c.cwd)] : []),
    {
      etiqueta: 'Copiar', icono: 'copiar', hijos: [
        { etiqueta: 'ID de la sesión', accion: () => copiar(c.id) },
        ...(c.cwd ? [{ etiqueta: 'Ruta de la carpeta', accion: () => copiar(c.cwd) }] : []),
        { etiqueta: 'Comando para reanudar', accion: () => copiar(c.cwd ? `cd "${c.cwd}"; ${reanudar}` : reanudar) }
      ]
    },
    '-',
    { etiqueta: tiene('archivados', id) ? 'Desarchivar' : 'Archivar', icono: 'archivar', tecla: 'A', accion: () => alternar('archivados', id) },
    { etiqueta: 'Eliminar', icono: 'papelera', tecla: 'D', peligro: true, accion: () => x.alEliminar(c) }
  ]
}

export function menuProyecto(cwd: string, x: Contexto): ElementoMenu[] {
  const { tiene, alternar, marcar } = x.meta
  const ids = x.chatsDe(cwd).map(idDe)
  return [
    { etiqueta: 'Nuevo chat aquí', icono: 'mas', tecla: 'N', accion: () => x.alNuevoEn(cwd) },
    { etiqueta: tiene('proyectosFijados', cwd) ? 'Desfijar' : 'Fijar', icono: 'fijar', tecla: 'P', accion: () => alternar('proyectosFijados', cwd) },
    { etiqueta: 'Renombrar', icono: 'editar', tecla: 'R', accion: () => x.renombrar(cwd) },
    {
      etiqueta: 'Emoji', emoji: x.meta.meta.emojis[cwd] ?? '🙂', hijos: [
        ...EMOJIS.map((e) => ({ etiqueta: e, accion: () => x.meta.nombrar('emojis', cwd, e) })),
        { etiqueta: 'Sin emoji', icono: 'carpeta' as const, accion: () => x.meta.nombrar('emojis', cwd, '') }
      ]
    },
    '-',
    abrirEn(cwd),
    { etiqueta: 'Copiar ruta', icono: 'copiar', accion: () => copiar(cwd) },
    '-',
    { etiqueta: 'Contraer todo', icono: 'plegar', accion: () => marcar('plegados', x.proyectos, true) },
    { etiqueta: 'Expandir todo', icono: 'plegar', accion: () => marcar('plegados', x.proyectos, false) },
    '-',
    { etiqueta: x.verArchivados ? 'Desarchivar chats' : 'Archivar chats', icono: 'archivar', tecla: 'A', accion: () => marcar('archivados', ids, !x.verArchivados) },
    { etiqueta: 'Eliminar proyecto', icono: 'papelera', tecla: 'D', peligro: true, accion: () => x.alEliminarProyecto(cwd) }
  ]
}
