/**
 * Chats secundarios («laterales»): hilos aparte sobre un fragmento de un chat. Se guardan en `localStorage` para poder
 * retomarlos o borrarlos desde el panel derecho. Cada uno es una sesión del agente (en modo Plan, solo lee) que no sale en la lista de chats.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { AgenteId, Mensaje } from '@shared/tipos'
import { ocultarSesion } from './usarChats'

export interface Turno { rol: 'usuario' | 'agente'; texto: string; cita?: string }
export interface Lateral {
  id: string
  /** Clave del chat desde el que se abrió. */
  padre: string
  titulo: string
  agente: AgenteId
  modelo: string
  cwd: string
  /** Sesión del agente (para retomar el hilo). */
  sesion?: string
  /** Conversación del chat en el momento de abrirlo: se envía con la primera pregunta. */
  contexto: string
  /** Fragmento que se citó al abrirlo y aún no se ha enviado. */
  cita?: string
  turnos: Turno[]
  fecha: number
}

const GUARDADO = 'chats:laterales-historial'
const PREFIJO = 'lateral:'
const leer = (): Lateral[] => { try { return JSON.parse(localStorage.getItem(GUARDADO) ?? '[]') } catch { return [] } }

/** Últimos mensajes de la conversación en texto plano (con tope de tamaño) para dar contexto al chat secundario. */
export function resumirConversacion(mensajes: Mensaje[], tope = 12_000): string {
  const lineas = mensajes.map((m) => `${m.rol === 'usuario' ? 'Usuario' : 'Asistente'}: ${m.bloques.flatMap((b) => (b.tipo === 'texto' ? [b.texto] : [])).join('\n')}`.trim())
  let total = 0
  const ultimas: string[] = []
  for (const l of lineas.reverse()) {
    if (total + l.length > tope) break
    ultimas.unshift(l)
    total += l.length
  }
  return ultimas.join('\n\n')
}

const citar = (t: string) => t.split('\n').map((l) => `> ${l}`).join('\n')

export function usarLaterales(padre: string | null) {
  const [todas, setTodas] = useState<Lateral[]>(leer)
  const [abiertas, setAbiertas] = useState<string[]>([])
  const [activa, setActiva] = useState<string | null>(null)
  const [trabajando, setTrabajando] = useState<Record<string, number>>({}) // id → ms de inicio
  const [errores, setErrores] = useState<Record<string, string>>({})
  const guardadas = useRef(todas)

  useEffect(() => { guardadas.current = todas; localStorage.setItem(GUARDADO, JSON.stringify(todas)) }, [todas])

  const cambiar = useCallback((id: string, f: (l: Lateral) => Lateral) => setTodas((ls) => ls.map((l) => (l.id === id ? f(l) : l))), [])

  // Eventos de los turnos de los chats secundarios (siguen llegando aunque el panel esté cerrado).
  useEffect(() => window.api.alEvento((e) => {
    if (!e.clave.startsWith(PREFIJO)) return
    const id = e.clave.slice(PREFIJO.length)
    if (e.tipo === 'sesion') {
      const l = guardadas.current.find((x) => x.id === id)
      if (l) ocultarSesion(l.agente, e.id)
      cambiar(id, (x) => ({ ...x, sesion: e.id }))
    } else if (e.tipo === 'texto') {
      cambiar(id, (x) => {
        const u = x.turnos.at(-1)
        return { ...x, turnos: u?.rol === 'agente' ? [...x.turnos.slice(0, -1), { ...u, texto: u.texto + e.delta }] : [...x.turnos, { rol: 'agente', texto: e.delta }] }
      })
    } else if (e.tipo === 'error') setErrores((m) => ({ ...m, [id]: e.texto }))
    else if (e.tipo === 'fin') setTrabajando(({ [id]: _, ...resto }) => resto)
  }), [cambiar])

  const delPadre = todas.filter((l) => l.padre === padre).sort((a, b) => b.fecha - a.fecha)
  const pestanas = abiertas.map((id) => todas.find((l) => l.id === id)).filter((l): l is Lateral => !!l)

  const abrir = useCallback((id: string) => { setAbiertas((a) => (a.includes(id) ? a : [...a, id])); setActiva(id) }, [])

  const crear = useCallback((datos: Pick<Lateral, 'padre' | 'agente' | 'modelo' | 'cwd' | 'contexto'> & { cita?: string }) => {
    const n = guardadas.current.filter((l) => l.padre === datos.padre).length + 1
    const l: Lateral = { id: crypto.randomUUID(), titulo: `Chat lateral ${n}`, turnos: [], fecha: Date.now(), ...datos }
    setTodas((ls) => [...ls, l])
    abrir(l.id)
  }, [abrir])

  const cerrar = useCallback((id: string) => {
    setAbiertas((a) => {
      const resto = a.filter((x) => x !== id)
      setActiva((act) => (act === id ? resto.at(-1) ?? null : act))
      return resto
    })
  }, [])

  const parar = useCallback((id: string) => void window.api.parar(PREFIJO + id), [])

  const eliminar = useCallback((id: string) => {
    parar(id)
    cerrar(id)
    setTodas((ls) => ls.filter((l) => l.id !== id))
  }, [cerrar, parar])

  const quitarCita = useCallback((id: string) => cambiar(id, (l) => ({ ...l, cita: undefined })), [cambiar])

  const enviar = useCallback((id: string, pregunta: string) => {
    const l = guardadas.current.find((x) => x.id === id)
    if (!l || !pregunta.trim()) return
    const primero = !l.sesion
    const texto = primero
      ? `${l.contexto ? `Conversación hasta ahora (para que tengas contexto):\n\n${l.contexto}\n\n---\n\n` : ''}${l.cita ? `El usuario te pregunta sobre este fragmento de la conversación:\n\n${citar(l.cita)}\n\nPregunta: ${pregunta}` : pregunta}`
      : l.cita ? `${citar(l.cita)}\n\n${pregunta}` : pregunta
    cambiar(id, (x) => ({
      ...x, cita: undefined, fecha: Date.now(),
      titulo: /^Chat lateral \d+$/.test(x.titulo) ? pregunta.trim().slice(0, 32) : x.titulo,
      turnos: [...x.turnos, { rol: 'usuario', texto: pregunta.trim(), cita: x.cita }]
    }))
    setErrores(({ [id]: _, ...resto }) => resto)
    setTrabajando((t) => ({ ...t, [id]: Date.now() }))
    void window.api.enviar({ clave: PREFIJO + id, agente: l.agente, cwd: l.cwd, accesoTotal: false, plan: true, modelo: l.modelo || undefined, chatId: l.sesion, texto })
  }, [cambiar])

  return { historial: delPadre, pestanas, activa: activa ?? pestanas.at(-1)?.id ?? null, trabajando, errores, abrir, crear, cerrar, eliminar, enviar, parar, quitarCita, seleccionar: setActiva }
}
