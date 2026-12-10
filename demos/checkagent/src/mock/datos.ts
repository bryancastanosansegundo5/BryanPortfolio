/** Datos 100 % ficticios de la demo. */
import type { Chat, ComandoCLI, EstadoAgente, Extension, Mensaje, Modelo, PanelInfo, Skill, Tarea, UsoPlan } from '@shared/tipos'

const h = 3_600_000
const ahora = Date.now()
const P = { tienda: 'C:\\Proyectos\\MiTienda', blog: 'C:\\Proyectos\\BlogPersonal', api: 'C:\\Proyectos\\ApiPedidos' }
export const PROYECTOS = Object.values(P)

const chat = (id: string, agente: Chat['agente'], titulo: string, cwd: string, hace: number): Chat => ({ id, agente, titulo, cwd, actualizado: ahora - hace * h, archivo: `demo/${id}.jsonl` })

export const CHATS: Chat[] = [
  chat('c1', 'claude', 'Añadir carrito de compra con persistencia', P.tienda, 0.3),
  chat('c2', 'codex', 'Corregir cálculo de IVA en el checkout', P.tienda, 2),
  chat('c3', 'claude', 'Paginación en el listado de productos', P.tienda, 9),
  chat('c4', 'codex', 'Migrar posts de Markdown a MDX', P.blog, 5),
  chat('c5', 'claude', 'Modo oscuro y selector de tema', P.blog, 27),
  chat('c6', 'claude', 'Endpoint para crear pedidos con validación', P.api, 1),
  chat('c7', 'codex', 'Tests de integración para /pedidos', P.api, 30),
  chat('c8', 'codex', 'Optimizar consultas N+1 en el listado', P.api, 52),
  chat('c9', 'claude', 'Revisar la caché de imágenes', P.tienda, 75),
  chat('c10', 'claude', 'RSS y sitemap automáticos', P.blog, 120)
]

const u = (texto: string): Mensaje => ({ id: crypto.randomUUID(), rol: 'usuario', bloques: [{ tipo: 'texto', texto }] })
const a = (agente: Chat['agente'], ...bloques: Mensaje['bloques']): Mensaje => ({ id: crypto.randomUUID(), rol: 'agente', agente, bloques })

/** Conversación de ejemplo de cada chat (si no hay una propia, se genera una genérica). */
export function conversacion(c: Chat): Mensaje[] {
  if (c.id === 'c1') return [
    u('Quiero un carrito de compra que sobreviva a recargar la página.'),
    a('claude',
      { tipo: 'pensamiento', texto: 'Lo más simple: un contexto de React y localStorage como respaldo.' },
      { tipo: 'herramienta', ref: 't1', nombre: 'Read', detalle: 'src/estado/carrito.ts', salida: 'export const carrito = []' },
      { tipo: 'texto', texto: 'He revisado el estado actual. Propongo:\n\n1. Un `CarritoProvider` con `useReducer`.\n2. Persistir en `localStorage` en cada cambio.\n3. Un hook `usarCarrito()` para los componentes.\n\n```ts\nexport function usarCarrito() {\n  const ctx = useContext(CarritoContexto)\n  if (!ctx) throw new Error("Falta CarritoProvider")\n  return ctx\n}\n```' },
      { tipo: 'herramienta', ref: 't2', nombre: 'Edit', detalle: 'src/estado/carrito.ts', salida: 'Archivo actualizado (+34 -2)' },
      { tipo: 'texto', texto: 'Listo. El carrito se restaura al recargar y se sincroniza entre pestañas.' }),
    u('¿Y si el producto ya no existe cuando se restaura?'),
    a('claude', { tipo: 'texto', texto: 'Buena pregunta: al restaurar, filtro las líneas cuyo `productoId` ya no exista en el catálogo y muestro un aviso discreto.' })
  ]
  if (c.id === 'c2') return [
    u('El IVA sale mal cuando hay descuento.'),
    a('codex',
      { tipo: 'herramienta', ref: 't1', nombre: 'shell', detalle: 'grep -rn "iva" src/checkout', salida: 'src/checkout/totales.ts:12: const iva = subtotal * 0.21' },
      { tipo: 'texto', texto: 'El IVA se calcula sobre el subtotal **antes** del descuento. Lo cambio para aplicarlo sobre la base ya descontada y añado un test.' })
  ]
  return [
    u(c.titulo),
    a(c.agente,
      { tipo: 'herramienta', ref: 't1', nombre: c.agente === 'claude' ? 'Grep' : 'shell', detalle: 'buscando archivos relevantes', salida: '3 coincidencias' },
      { tipo: 'texto', texto: `Entendido. Para **${c.titulo.toLowerCase()}** empezaría revisando el código actual, haría un cambio pequeño y añadiría una prueba que lo cubra.` })
  ]
}

export const ESTADO: EstadoAgente[] = [
  { id: 'claude', nombre: 'Claude Code', instalado: true, vinculado: true, detalle: 'Demo' },
  { id: 'codex', nombre: 'Codex', instalado: true, vinculado: true, detalle: 'Demo' }
]

export const MODELOS: Modelo[] = [
  { id: '', nombre: 'Predeterminado', agente: 'claude', esfuerzos: ['low', 'medium', 'high'], esfuerzoDefecto: 'medium' },
  { id: 'demo-grande', nombre: 'Modelo grande · demo', agente: 'claude', esfuerzos: ['low', 'medium', 'high'], esfuerzoDefecto: 'medium' },
  { id: 'demo-rapido', nombre: 'Modelo rápido · demo', agente: 'claude', esfuerzos: ['low', 'medium'], esfuerzoDefecto: 'low' },
  { id: '', nombre: 'Predeterminado', agente: 'codex', esfuerzos: ['low', 'medium', 'high'], esfuerzoDefecto: 'medium' },
  { id: 'demo-codex', nombre: 'Modelo Codex · demo', agente: 'codex', esfuerzos: ['low', 'medium', 'high'], esfuerzoDefecto: 'medium' }
]

export const COMANDOS: ComandoCLI[] = [
  { nombre: 'compact', descripcion: 'Resume la conversación para liberar contexto', argumento: '', agente: 'claude', integrado: true },
  { nombre: 'review', descripcion: 'Revisa los cambios sin commitear', argumento: '', agente: 'claude', integrado: true },
  { nombre: 'resumen', descripcion: 'Resume el estado del proyecto', argumento: '', agente: 'codex', plantilla: 'Resume el estado del proyecto.' }
]

export const USO: UsoPlan[] = [
  { agente: 'claude', plan: 'Demo', ventanas: [{ nombre: '5 horas', usado: 38, reinicio: ahora + 2 * h }, { nombre: 'Semana', usado: 21, reinicio: ahora + 70 * h }], fecha: ahora },
  { agente: 'codex', plan: 'Demo', ventanas: [{ nombre: '5 horas', usado: 12, reinicio: ahora + 3 * h }, { nombre: 'Semana', usado: 44, reinicio: ahora + 90 * h }], fecha: ahora }
]

export const SKILLS: Skill[] = [
  { nombre: 'revisar-codigo', descripcion: 'Revisa un diff y señala problemas', carpeta: 'demo/skills/revisar-codigo', agentes: ['claude', 'codex'] },
  { nombre: 'escribir-tests', descripcion: 'Propone tests para el código modificado', carpeta: 'demo/skills/escribir-tests', agentes: ['claude'] }
]

export const EXTENSIONES: Extension[] = [
  { tipo: 'conector', nombre: 'base-de-datos-demo', descripcion: 'Conector MCP de ejemplo', origen: 'usuario', agentes: ['claude', 'codex'] },
  ...SKILLS.map((s): Extension => ({ tipo: 'skill', nombre: s.nombre, descripcion: s.descripcion, origen: 'usuario', agentes: s.agentes }))
]

export const TAREAS: Tarea[] = [
  { id: 'tarea1', nombre: 'Resumen diario de MiTienda', prompt: 'Resume los cambios de ayer.', agente: 'claude', cwd: P.tienda, accesoTotal: false, frecuencia: 'diaria', hora: '09:00', activa: true, proxima: ahora + 14 * h }
]

export const panelDe = (c: Chat): PanelInfo => ({
  equipo: 'demo', cwd: c.cwd, rama: 'main',
  instrucciones: [{ ambito: 'proyecto', ruta: `${c.cwd}\\${c.agente === 'claude' ? 'CLAUDE.md' : 'AGENTS.md'}`, existe: true }],
  memoria: { carpeta: null, items: [{ nombre: 'Convenciones', descripcion: 'Estilo de código del proyecto', ruta: `${c.cwd}\\memoria\\convenciones.md` }] },
  contexto: { usado: 42_000, ventana: 200_000, compactaciones: 0 },
  conectores: [{ nombre: 'base-de-datos-demo', ambito: 'usuario', tipo: 'stdio' }],
  archivos: [{ ruta: 'src/estado/carrito.ts', op: 'editar' }, { ruta: 'src/estado/carrito.test.ts', op: 'crear' }],
  cambios: { anadidas: 34, quitadas: 2, archivos: 1, lista: [{ ruta: 'src/estado/carrito.ts', anadidas: 34, quitadas: 2, nuevo: false }] },
  subagentes: [], fuentes: []
})

export const DIFF = `diff --git a/src/estado/carrito.ts b/src/estado/carrito.ts
--- a/src/estado/carrito.ts
+++ b/src/estado/carrito.ts
@@ -1,3 +1,6 @@
-export const carrito = []
+const CLAVE = 'carrito'
+export const leer = () => JSON.parse(localStorage.getItem(CLAVE) ?? '[]')
+export const guardar = (l: unknown[]) => localStorage.setItem(CLAVE, JSON.stringify(l))
`
