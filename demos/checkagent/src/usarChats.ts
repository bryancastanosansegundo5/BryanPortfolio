/** Estado de la app: lista unificada de chats, conversaciones cargadas y turnos en curso. */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { AgenteId, Bloque, Chat, EstadoAgente, EventoTurno, ImagenAdjunta, Mensaje } from '@shared/tipos'

/** Chat en la interfaz: `clave` es estable aunque un chat nuevo reciba su id real más tarde. */
export type ChatUI = Chat & { clave: string }

export interface Conversacion {
  mensajes: Mensaje[]
  cargando: boolean
  enCurso: boolean
  error?: string
  /** Marca que responde el turno en curso. */
  agenteTurno?: AgenteId
  /** Permisos que Claude espera que respondas. */
  permisos?: { id: string; herramienta: string; detalle: string }[]
}

const claveDe = (c: Chat) => `${c.agente}:${c.id}`
const vacia: Conversacion = { mensajes: [], cargando: false, enCurso: false }

/**
 * Un chat puede alternar entre Claude y Codex: la otra marca trabaja en su propia sesión, enlazada al chat
 * (idDe del chat → { agente: id de sesión }), y recibe por delante lo que se perdió. Al abrir el chat se mezclan.
 */
type Enlaces = Record<string, Partial<Record<AgenteId, string>>>
const ENLACES = 'chats:enlaces'
const leerEnlaces = (): Enlaces => JSON.parse(localStorage.getItem(ENLACES) ?? '{}')
function enlazar(principal: string, agente: AgenteId, id: string) {
  const e = leerEnlaces()
  e[principal] = { ...e[principal], [agente]: id }
  localStorage.setItem(ENLACES, JSON.stringify(e))
}
const sesionesEnlazadas = (principal: string) => Object.entries(leerEnlaces()[principal] ?? {}).map(([a, id]) => `${a}:${id}`)
/** Sesiones de los chats secundarios: existen en disco pero no se listan. */
const LATERALES = 'chats:laterales'
const leerLaterales = (): string[] => JSON.parse(localStorage.getItem(LATERALES) ?? '[]')
export const ocultarSesion = (agente: AgenteId, id: string) => localStorage.setItem(LATERALES, JSON.stringify([...leerLaterales(), `${agente}:${id}`]))
const todasEnlazadas = () => new Set([...Object.keys(leerEnlaces()).flatMap(sesionesEnlazadas), ...leerLaterales()])

/** Separa el contexto que CheckAgent antepone al mensaje del usuario. */
const MARCA = 'Nuevo mensaje del usuario:\n'

/** Historial en texto para la otra marca (lo último, hasta ~40 000 caracteres). `perdidos`: solo lo que no vio. */
function historial(mensajes: Mensaje[], perdidos = false): string {
  const texto = mensajes.map((m) => `${m.rol === 'usuario' ? 'Usuario' : 'Asistente'}: ${m.bloques
    .map((b) => (b.tipo === 'texto' ? b.texto : b.tipo === 'imagen' ? '[imagen]' : b.tipo === 'pensamiento' ? '' : `[${b.nombre}] ${b.detalle}`)).join('\n')}`).join('\n\n')
  if (!texto) return ''
  return `${perdidos ? 'Mientras tanto, en esta misma conversación el usuario siguió con otro asistente. Lo que no viste:' : 'Continúa esta conversación, que empezó con otro asistente. Historial:'}
<historial>
${texto.slice(-40_000)}
</historial>`
}

/** Quita de los mensajes del usuario el historial que CheckAgent les antepuso. */
function limpiar(m: Mensaje): Mensaje {
  if (m.rol !== 'usuario') return m
  return {
    ...m, bloques: m.bloques.map((b) => {
      if (b.tipo !== 'texto' || !b.texto.includes('</historial>')) return b
      const i = b.texto.indexOf(MARCA, b.texto.indexOf('</historial>'))
      return i < 0 ? b : { ...b, texto: b.texto.slice(i + MARCA.length) }
    })
  }
}

/** Índice del último mensaje que respondió `agente` (-1 si nunca). */
function ultimaDe(mensajes: Mensaje[], agente: AgenteId, principal: AgenteId): number {
  for (let i = mensajes.length - 1; i >= 0; i--) if (mensajes[i].rol === 'agente' && (mensajes[i].agente ?? principal) === agente) return i
  return -1
}

/** Aplica un evento de un turno en marcha a la conversación. */
function aplicar(c: Conversacion, e: EventoTurno): Conversacion {
  if (e.tipo === 'fin') return { ...c, enCurso: false, permisos: undefined }
  if (e.tipo === 'permiso') return { ...c, permisos: [...(c.permisos ?? []), { id: e.id, herramienta: e.herramienta, detalle: e.detalle }] }
  if (e.tipo === 'error') return { ...c, error: e.texto }
  if (e.tipo === 'sesion') return c
  const mensajes = [...c.mensajes]
  let ultimo = mensajes.at(-1)
  if (ultimo?.rol !== 'agente') mensajes.push((ultimo = { id: crypto.randomUUID(), rol: 'agente', agente: c.agenteTurno, fecha: Date.now(), bloques: [] }))
  const bloques = [...ultimo.bloques]
  if (e.tipo === 'texto') {
    const b = bloques.at(-1)
    if (b?.tipo === 'texto') bloques[bloques.length - 1] = { ...b, texto: b.texto + e.delta }
    else bloques.push({ tipo: 'texto', texto: e.delta })
  }
  if (e.tipo === 'bloque') bloques.push(e.bloque)
  if (e.tipo === 'resultado') {
    const i = bloques.findIndex((b) => b.tipo === 'herramienta' && b.ref === e.ref)
    if (i >= 0) bloques[i] = { ...(bloques[i] as Extract<Bloque, { tipo: 'herramienta' }>), salida: e.salida, error: e.error }
  }
  mensajes[mensajes.length - 1] = { ...ultimo, bloques }
  return { ...c, mensajes }
}

export function usarChats() {
  const [chats, setChats] = useState<ChatUI[]>([])
  const [estado, setEstado] = useState<EstadoAgente[]>([])
  const [conversaciones, setConversaciones] = useState<Record<string, Conversacion>>({})
  const [activo, setActivo] = useState<string | null>(null)
  const [cargandoLista, setCargandoLista] = useState(true)
  const locales = useRef<ChatUI[]>([]) // chats creados aquí (mantienen su clave)
  const todos = useRef<Chat[]>([]) // incluidas las sesiones enlazadas (no salen en la lista)
  const porEnlazar = useRef<Record<string, { principal: string; agente: AgenteId }>>({}) // clave → sesión nueva de la otra marca

  const recargar = useCallback(async () => {
    const todas = await window.api.chats()
    todos.current = todas
    const ocultas = todasEnlazadas()
    const lista = todas.filter((c) => !ocultas.has(claveDe(c)))
    setChats(() => {
      const propios = new Map(locales.current.filter((c) => c.id).map((c) => [claveDe(c), c]))
      const delServidor = lista.map((c) => {
        const propio = propios.get(claveDe(c))
        return propio ? { ...c, clave: propio.clave } : { ...c, clave: claveDe(c) }
      })
      const sinId = locales.current.filter((c) => !c.id)
      return [...sinId, ...delServidor]
    })
    setCargandoLista(false)
  }, [])

  const comprobar = useCallback(async () => setEstado(await window.api.estado()), [])

  useEffect(() => {
    recargar()
    comprobar()
    const alVolver = () => comprobar()
    window.addEventListener('focus', alVolver)
    return () => window.removeEventListener('focus', alVolver)
  }, [recargar, comprobar])

  const actualizar = (clave: string, f: (c: Conversacion) => Conversacion) =>
    setConversaciones((todas) => ({ ...todas, [clave]: f(todas[clave] ?? vacia) }))

  // Eventos de los turnos en marcha.
  // El texto en streaming se agrupa por fotograma: un render por frame en vez de uno por token. Antes de cualquier otro evento se vuelca, para no cambiar el orden.
  const deltas = useRef<Record<string, string>>({})
  const fotograma = useRef(0)
  const volcar = useCallback(() => {
    cancelAnimationFrame(fotograma.current)
    fotograma.current = 0
    const pendientes = Object.entries(deltas.current)
    deltas.current = {}
    for (const [clave, delta] of pendientes) setConversaciones((todas) => ({ ...todas, [clave]: aplicar(todas[clave] ?? vacia, { tipo: 'texto', clave, delta }) }))
  }, [])
  useEffect(() => window.api.alEvento((e) => {
    if (e.tipo === 'texto') {
      deltas.current[e.clave] = (deltas.current[e.clave] ?? '') + e.delta
      fotograma.current ||= requestAnimationFrame(volcar)
      return
    }
    volcar()
    if (e.tipo === 'sesion' && porEnlazar.current[e.clave]) {
      const { principal, agente } = porEnlazar.current[e.clave]
      enlazar(principal, agente, e.id)
      delete porEnlazar.current[e.clave]
    } else if (e.tipo === 'sesion') {
      const local = locales.current.find((c) => c.clave === e.clave)
      if (local && !local.id) {
        local.id = e.id
        setChats((lista) => lista.map((c) => (c.clave === e.clave ? { ...c, id: e.id } : c)))
      }
    }
    actualizar(e.clave, (c) => aplicar(c, e))
    if (e.tipo === 'fin') recargar()
  }), [recargar, volcar])

  const abrir = useCallback(async (chat: ChatUI) => {
    setActivo(chat.clave)
    if (conversaciones[chat.clave] || !chat.id) return
    actualizar(chat.clave, () => ({ ...vacia, cargando: true }))
    try {
      const enlazadas = sesionesEnlazadas(claveDe(chat)).map((k) => todos.current.find((c) => claveDe(c) === k)).filter((c): c is Chat => !!c)
      const listas = await Promise.all([chat, ...enlazadas].map((c) => window.api.mensajes(c)))
      // Con sesiones enlazadas se mezclan por fecha (a igual fecha, en el orden leído).
      const mensajes = listas.flat().map(limpiar).map((m, i) => ({ m, i }))
        .sort((a, b) => (enlazadas.length ? (a.m.fecha ?? 0) - (b.m.fecha ?? 0) : 0) || a.i - b.i).map((x) => x.m)
      actualizar(chat.clave, (c) => ({ ...c, mensajes, cargando: false }))
    } catch (error) {
      actualizar(chat.clave, (c) => ({ ...c, cargando: false, error: String(error) }))
    }
  }, [conversaciones])

  /**
   * Envía un mensaje al chat activo o crea uno nuevo con el agente, modelo y carpeta dados.
   * Si en un chat abierto se elige la otra marca, sigue en el mismo chat: esa marca usa su sesión enlazada (o una
   * nueva) y recibe antes lo que no vio.
   * Devuelve la clave del chat que recibe el mensaje.
   */
  const enviar = useCallback(async (texto: string, opciones: { agente: AgenteId; modelo: string; cwd: string; accesoTotal: boolean; plan?: boolean; autocompact?: number; esfuerzo?: string; carpetas?: string[]; estiloSalida?: string; ahorro?: 'conciso' | 'ultra' }, imagenes: ImagenAdjunta[] = []) => {
    let chat = chats.find((c) => c.clave === activo)
    const agente = opciones.agente
    let chatId = chat?.id
    let contexto = ''
    if (chat && chat.agente !== agente && !chat.id) chat = undefined // aún sin sesión propia: no se puede enlazar
    if (chat) {
      const mensajes = conversaciones[chat.clave]?.mensajes ?? []
      if (chat.agente !== agente) chatId = leerEnlaces()[claveDe(chat)]?.[agente]
      const perdidos = mensajes.slice(ultimaDe(mensajes, agente, chat.agente) + 1)
      if (!chatId) contexto = historial(mensajes)
      else if (perdidos.some((m) => m.rol === 'agente' && (m.agente ?? chat!.agente) !== agente)) contexto = historial(perdidos, true)
      if (!chatId && chat.agente !== agente) porEnlazar.current[chat.clave] = { principal: claveDe(chat), agente }
    }
    if (!chat) {
      chat = {
        id: '', agente: opciones.agente, cwd: opciones.cwd, archivo: '', actualizado: Date.now(),
        titulo: texto.replace(/\s+/g, ' ').slice(0, 80) || 'Imagen', clave: `nuevo:${crypto.randomUUID()}`
      }
      locales.current.push(chat)
      setChats((lista) => [chat!, ...lista])
      setActivo(chat.clave)
    }
    const clave = chat.clave
    actualizar(clave, (c) => ({
      ...c, enCurso: true, error: undefined, agenteTurno: agente,
      mensajes: [...c.mensajes, {
        id: crypto.randomUUID(), rol: 'usuario', fecha: Date.now(),
        bloques: [...imagenes.map((i): Bloque => ({ tipo: 'imagen', src: `data:${i.tipo};base64,${i.datos}` })), ...(texto ? [{ tipo: 'texto', texto } as Bloque] : [])]
      }]
    }))
    await window.api.enviar({
      clave, agente, chatId: chatId || undefined, cwd: chat.cwd, accesoTotal: opciones.accesoTotal, plan: opciones.plan || undefined,
      modelo: opciones.modelo || undefined, autocompact: opciones.autocompact, esfuerzo: opciones.esfuerzo || undefined, carpetas: opciones.carpetas?.length ? opciones.carpetas : undefined, estiloSalida: opciones.estiloSalida || undefined, ahorro: opciones.ahorro,
      imagenes: imagenes.length ? imagenes : undefined,
      texto: contexto ? `${contexto}\n\n${MARCA}${texto}` : texto
    })
    return clave
  }, [chats, activo, conversaciones])

  return {
    chats, estado, conversaciones, activo, cargandoLista,
    chatActivo: chats.find((c) => c.clave === activo) ?? null,
    abrir, enviar, recargar, comprobar,
    /** Quita de la vista el mensaje `id` y todo lo posterior. */
    recortar: (clave: string, id: string) => actualizar(clave, (c) => ({ ...c, mensajes: c.mensajes.slice(0, Math.max(0, c.mensajes.findIndex((m) => m.id === id))) })),
    nuevo: () => setActivo(null),
    eliminar: async (lista: ChatUI[]) => {
      // También las sesiones de la otra marca enlazadas a esos chats.
      const enlazadas = lista.flatMap((c) => sesionesEnlazadas(claveDe(c))).map((k) => todos.current.find((c) => claveDe(c) === k)).filter((c): c is Chat => !!c)
      await window.api.eliminar([...lista, ...enlazadas.map((c) => ({ ...c, clave: claveDe(c) }))])
      setActivo((a) => (lista.some((c) => c.clave === a) ? null : a))
      await recargar()
    },
    parar: (clave: string) => window.api.parar(clave),
    /** Responde a un permiso pedido por Claude y lo quita de la vista. */
    responderPermiso: (clave: string, id: string, permitir: boolean) => {
      actualizar(clave, (c) => ({ ...c, permisos: c.permisos?.filter((p) => p.id !== id) }))
      return window.api.responderPermiso(clave, id, permitir)
    }
  }
}
