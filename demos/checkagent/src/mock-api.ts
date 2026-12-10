/** Sustituye a window.api (preload/IPC de Electron) con datos ficticios y estado en memoria. */
import type { Ajustes, Api, Envio, EventoTurno, Tarea } from '@shared/tipos'
import { CHATS, COMANDOS, conversacion, DIFF, ESTADO, EXTENSIONES, MODELOS, panelDe, SKILLS, TAREAS, USO } from './mock/datos'

export const AVISO = 'demo-aviso'
const avisar = (texto: string): void => void window.dispatchEvent(new CustomEvent(AVISO, { detail: texto }))
const noDisponible = (que: string) => avisar(`${que}: solo disponible en la app de escritorio.`)
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

const oyentes = new Set<(e: EventoTurno) => void>()
const emitir = (e: EventoTurno) => oyentes.forEach((cb) => cb(e))
const turnos = new Map<string, { parado: boolean }>()

const chats = [...CHATS]
let tareas: Tarea[] = [...TAREAS]
let skills = [...SKILLS]
let extensiones = [...EXTENSIONES]

/** Respuesta simulada: una herramienta ficticia y texto que llega en trocitos. */
async function simular(envio: Envio) {
  const { clave } = envio
  const turno = { parado: false }
  turnos.set(clave, turno)
  const sesion = envio.chatId ?? `n${Date.now()}`
  if (!envio.chatId && !chats.some((c) => c.id === sesion)) {
    chats.unshift({ id: sesion, agente: envio.agente, titulo: envio.texto.slice(0, 80), cwd: envio.cwd, actualizado: Date.now(), archivo: '' })
  }
  emitir({ tipo: 'sesion', clave, id: sesion })
  await espera(500)
  const marca = envio.agente === 'claude' ? 'Claude Code' : 'Codex'
  const bloques: EventoTurno[] = [
    { tipo: 'bloque', clave, bloque: { tipo: 'herramienta', ref: 'sim1', nombre: envio.agente === 'claude' ? 'Read' : 'shell', detalle: 'src/index.ts' } }
  ]
  for (const b of bloques) { if (!turno.parado) emitir(b) }
  await espera(700)
  if (!turno.parado) emitir({ tipo: 'resultado', clave, ref: 'sim1', salida: '42 líneas leídas', error: false })
  const texto = `Esto es una **respuesta simulada** de ${marca}: en la demo no hay ningún agente real detrás.\n\nHabría revisado el código, propuesto un cambio pequeño y lo habría probado:\n\n- Leer los archivos relevantes\n- Aplicar el cambio\n- Ejecutar los tests\n\n\`\`\`ts\nexport const saludo = (nombre: string) => \`Hola, \${nombre}\`\n\`\`\`\n\nEn la app de escritorio, esto lo hace tu Claude Code o Codex de verdad.`
  for (const trozo of texto.match(/.{1,6}/gs) ?? []) {
    if (turno.parado) break
    emitir({ tipo: 'texto', clave, delta: trozo })
    await espera(18)
  }
  turnos.delete(clave)
  emitir({ tipo: 'fin', clave })
}

const ajustesNoop = async (_: Ajustes) => {}

export const mockApi: Api = {
  estado: async () => ESTADO,
  modelos: async () => MODELOS,
  comandos: async () => COMANDOS,
  acento: async () => null,
  uso: async () => USO,
  chats: async () => [...chats].sort((a, b) => b.actualizado - a.actualizado),
  mensajes: async (c) => conversacion(c),
  enviar: async (envio) => void simular(envio),
  parar: async (clave) => { const t = turnos.get(clave); if (t) t.parado = true },
  vincular: async () => noDisponible('Vincular cuenta'),
  elegirCarpeta: async () => (noDisponible('Elegir carpeta'), null),
  abrirEn: async () => noDisponible('Abrir en el sistema'),
  eliminar: async (lista) => { for (const c of lista) { const i = chats.findIndex((x) => x.id === c.id); if (i >= 0) chats.splice(i, 1) } return lista.length },
  skills: async () => skills,
  instalarSkill: async () => (noDisponible('Instalar skill'), null),
  crearSkill: async (nombre, descripcion) => { skills = [...skills, { nombre, descripcion, carpeta: `demo/skills/${nombre}`, agentes: ['claude', 'codex'] }] },
  eliminarSkill: async (nombre) => { skills = skills.filter((s) => s.nombre !== nombre) },
  panel: async (c) => panelDe(c),
  diffArchivo: async () => DIFF,
  git: async () => ({ salida: 'Demo: git no está disponible en la versión web.', codigo: 1 }),
  abrirArchivo: async () => noDisponible('Abrir archivo'),
  cortarDesde: async () => noDisponible('Reescribir desde un mensaje'),
  leerArchivo: async (ruta) => `# ${ruta.split(/[\\/]/).pop()}\n\nArchivo de ejemplo de la demo.\n`,
  guardarArchivo: async () => noDisponible('Guardar archivo'),
  responderPermiso: async () => {},
  tareas: {
    listar: async () => tareas,
    guardar: async (t) => { const id = t.id ?? crypto.randomUUID(); tareas = [...tareas.filter((x) => x.id !== id), { ...t, id }]; return tareas },
    eliminar: async (id) => (tareas = tareas.filter((t) => t.id !== id)),
    ejecutar: async () => noDisponible('Ejecutar tarea'),
    alCambiar: () => () => {}
  },
  ajustes: ajustesNoop,
  estilosSalida: async () => ['Predeterminado', 'Explicativo'],
  salir: async () => noDisponible('Salir'),
  comprobarActualizacion: async () => ({ pendientes: 0 }),
  versionCompilada: async () => undefined,
  reiniciarApp: async () => {},
  instalarActualizacion: async () => 'No disponible en la demo',
  apagar: async () => noDisponible('Apagar el equipo'),
  dictar: async () => noDisponible('Dictado'),
  alEntradaRapida: () => () => {},
  extensiones: {
    listar: async () => extensiones,
    anadirConector: async (c) => { extensiones = [...extensiones, { tipo: 'conector', nombre: c.nombre, descripcion: c.destino, origen: 'usuario', agentes: c.agentes }]; return 'Conector añadido (simulado).' },
    quitarConector: async (nombre) => { extensiones = extensiones.filter((x) => x.nombre !== nombre) }
  },
  capturarVista: async () => '',
  continuarEn: async () => { noDisponible('Continuar en otra app') },
  chatgpt: {
    estado: async () => ({ conectado: false, cuenta: '' }),
    iniciarSesion: async () => (noDisponible('ChatGPT web'), { conectado: false, cuenta: '' }),
    cerrarSesion: async () => {},
    listar: async () => ({ chats: [], total: 0 }),
    listarProyectos: async () => [],
    ver: async () => ({ titulo: '', mensajes: [] }),
    eliminar: async () => 0
  },
  alEvento: (cb) => (oyentes.add(cb), () => void oyentes.delete(cb))
}

