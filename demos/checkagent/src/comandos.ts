/**
 * Comandos «/» unificados. La lista sale de las CLIs (window.api.comandos):
 * - Claude: todos los comandos que su CLI admite sin terminal (integrados, skills, plugins, propios).
 * - Codex: `codex exec` no interpreta «/», así que se ofrecen equivalentes en forma de prompt, sus prompts propios
 *   (~/.codex/prompts, `/prompts:nombre`, se expanden aquí igual que hace Codex) y sus skills (`$nombre`).
 * Unos pocos los resuelve la propia app (chat nuevo, skills, autocompact).
 */
import type { AgenteId, ComandoCLI, Skill } from '@shared/tipos'

export type AccionApp = 'nuevo' | 'skills' | 'comandos'

export interface Sugerencia {
  nombre: string
  descripcion: string
  /** Texto que se envía (o se inserta si lleva argumento). */
  texto: string
  app?: AccionApp
  /** Pista del argumento; si existe, se inserta «/nombre » para completarlo. */
  argumento?: string
  origen: 'app' | 'cli' | 'skill'
}

const APP: Sugerencia[] = [
  { nombre: 'nuevo', descripcion: 'Empezar un chat nuevo', texto: '', app: 'nuevo', origen: 'app' },
  { nombre: 'autocompact', descripcion: 'Resumir solo al llegar a N tokens en los dos agentes (300 = 300k; «auto» lo quita)', texto: '/autocompact ', argumento: '[auto|tokens]', origen: 'app' },
  { nombre: 'skills', descripcion: 'Gestionar skills (añadir, crear, quitar)', texto: '', app: 'skills', origen: 'app' },
  { nombre: 'comandos', descripcion: 'Ver todos los comandos y qué hace cada uno', texto: '', app: 'comandos', origen: 'app' }
]
/** Comandos de Claude que hace la app (no se duplican). */
const DE_LA_APP = new Set(['clear', 'reset', 'new', 'autocompact'])

/** Equivalentes para Codex de los comandos más útiles de Claude. */
const CODEX: Sugerencia[] = [
  ['init', 'Crear AGENTS.md con la estructura y convenciones del proyecto', 'Analiza este repositorio y crea un AGENTS.md en la raíz con estructura, comandos de build/test y convenciones.'],
  ['review', 'Revisar los cambios sin commitear', 'Revisa los cambios sin commitear de este repositorio (git diff): señala bugs, riesgos y mejoras con archivo y línea.'],
  ['security-review', 'Revisión de seguridad de los cambios', 'Haz una revisión de seguridad de los cambios sin commitear (git diff): vulnerabilidades, secretos expuestos y validación de entradas.'],
  ['explain', 'Explicar el proyecto: arquitectura y cómo encaja todo', 'Explícame este proyecto: propósito, arquitectura, módulos principales y cómo se relacionan.'],
  ['tests', 'Ejecutar los tests y arreglar los fallos', 'Ejecuta los tests del proyecto y corrige los que fallen, explicando cada causa.']
].map(([nombre, descripcion, texto]) => ({ nombre, descripcion, texto, origen: 'cli' as const }))

const deCli = (c: ComandoCLI): Sugerencia => ({
  nombre: c.nombre, descripcion: c.descripcion, argumento: c.argumento || undefined, origen: 'cli',
  texto: c.argumento ? `/${c.nombre} ` : `/${c.nombre}`
})

/** Todos los comandos disponibles para un agente (los de la app primero). */
export function listaComandos(agente: AgenteId, skills: Skill[], cli: ComandoCLI[]): Sugerencia[] {
  const propios = cli.filter((c) => c.agente === agente && !DE_LA_APP.has(c.nombre))
  const lista = agente === 'claude'
    // La CLI de Claude ya incluye sus skills; primero los integrados.
    ? [...propios.filter((c) => c.integrado), ...propios.filter((c) => !c.integrado)].map(deCli)
    : [...CODEX, ...propios.map(deCli), ...skills.filter((s) => s.agentes.includes('codex')).map((s) => ({
        nombre: s.nombre, descripcion: s.descripcion, texto: `$${s.nombre} `, argumento: '…', origen: 'skill' as const
      }))]
  return [...APP, ...lista]
}

/** Sugerencias para lo escrito (`/algo`) según el agente que va a recibirlo. */
export function sugerir(escrito: string, agente: AgenteId, skills: Skill[], cli: ComandoCLI[]): Sugerencia[] {
  const m = /^\/(\S*)$/.exec(escrito)
  if (!m) return []
  const q = m[1].toLowerCase()
  const todas = listaComandos(agente, skills, cli).filter((s) => s.nombre.toLowerCase().includes(q))
  // Los que empiezan por lo escrito, antes.
  return [...todas.filter((s) => s.nombre.toLowerCase().startsWith(q)), ...todas.filter((s) => !s.nombre.toLowerCase().startsWith(q))].slice(0, 80)
}

/** Acción de la app si el texto es uno de sus comandos (`/nuevo`, `/skills`, `/comandos`). */
export function accionDe(texto: string): AccionApp | null {
  const m = /^\/(\S+)\s*$/.exec(texto.trim())
  return (APP.find((a) => a.app && a.nombre === m?.[1])?.app) ?? null
}

/**
 * Traduce lo escrito para Codex: `/review` y demás equivalentes → su prompt, y `/prompts:nombre args` → su plantilla
 * ($ARGUMENTS, $1…$9), como hace Codex. Claude recibe el texto tal cual.
 */
export function expandir(texto: string, agente: AgenteId, cli: ComandoCLI[]): string {
  if (agente !== 'codex') return texto
  const eq = /^\/(\S+)\s*$/.exec(texto.trim())
  const equivalente = eq && CODEX.find((c) => c.nombre === eq[1])
  if (equivalente) return equivalente.texto
  const m = /^\/(prompts:\S+)\s*([\s\S]*)$/.exec(texto)
  const p = m && agente === 'codex' ? cli.find((c) => c.agente === 'codex' && c.nombre === m[1]) : null
  if (!p?.plantilla) return texto
  const args = m![2].trim()
  const pos = args.split(/\s+/)
  return p.plantilla.replace(/\$ARGUMENTS/g, args).replace(/\$([1-9])/g, (_x, i) => pos[Number(i) - 1] ?? '').trim()
}

export const AUTOCOMPACT_MIN = 20_000
export const AUTOCOMPACT_MAX = 1_000_000

/**
 * `/autocompact <valor>` como en Claude Code: «auto» → 0 (lo decide el agente); «300k», «1m», «300000» o
 * «300» (entre 100 y 1000 se entiende en miles). Devuelve null si el texto no es este comando y NaN si el valor no vale.
 */
export function leerAutocompact(texto: string): number | null {
  const m = /^\/autocompact\s+(\S+)\s*$/i.exec(texto.trim())
  if (!m) return null
  const v = m[1].toLowerCase()
  if (v === 'auto') return 0
  const sufijo = v.slice(-1) === 'm' ? 1e6 : v.slice(-1) === 'k' ? 1e3 : 0
  let n = parseFloat(sufijo ? v.slice(0, -1) : v) * (sufijo || 1)
  if (!sufijo && n >= 100 && n <= 1000) n *= 1000
  return n >= AUTOCOMPACT_MIN && n <= AUTOCOMPACT_MAX ? Math.round(n) : NaN
}
