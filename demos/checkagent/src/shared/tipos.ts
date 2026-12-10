/** Tipos compartidos entre el proceso principal, el preload y la interfaz. */

export type AgenteId = 'claude' | 'codex'

/** Un chat existente de cualquier agente, tal como aparece en la lista. */
export interface Chat {
  id: string
  agente: AgenteId
  titulo: string
  cwd: string
  actualizado: number
  archivo: string
}

export type Bloque =
  | { tipo: 'texto'; texto: string }
  | { tipo: 'imagen'; src: string }
  | { tipo: 'pensamiento'; texto: string }
  | { tipo: 'herramienta'; ref: string; nombre: string; detalle: string; salida?: string; error?: boolean }

export interface Mensaje {
  id: string
  rol: 'usuario' | 'agente'
  bloques: Bloque[]
  /** Marca que respondió (un chat puede alternar entre Claude y Codex). */
  agente?: AgenteId
  /** Momento del mensaje (ms), para mezclar en orden las sesiones de un mismo chat. */
  fecha?: number
}

/** Modelo elegible; `id` vacío = el predeterminado de la CLI. */
export interface Modelo {
  id: string
  nombre: string
  agente: AgenteId
  /** Niveles de esfuerzo que admite (los da la propia CLI). */
  esfuerzos?: string[]
  esfuerzoDefecto?: string
}

export interface EstadoAgente {
  id: AgenteId
  nombre: string
  instalado: boolean
  vinculado: boolean
  detalle: string
}

/** Lo que la interfaz pide enviar. `clave` identifica el turno en curso en la interfaz. */
/** Imagen pegada en el compositor: tipo MIME y contenido en base64. */
export interface ImagenAdjunta {
  tipo: string
  datos: string
}

export interface Envio {
  clave: string
  agente: AgenteId
  chatId?: string
  cwd: string
  texto: string
  accesoTotal: boolean
  /** Modo Plan: el agente analiza y propone sin editar archivos ni ejecutar comandos (Claude: --permission-mode plan; Codex: sandbox read-only). */
  plan?: boolean
  modelo?: string
  /** Tokens de contexto a partir de los que el agente resume solo (Claude: CLAUDE_CODE_AUTO_COMPACT_WINDOW; Codex: model_auto_compact_token_limit). */
  autocompact?: number
  /** Esfuerzo de razonamiento (Claude: --effort; Codex: model_reasoning_effort). */
  esfuerzo?: string
  /** Imágenes del mensaje (Claude: bloques `image` por stream-json; Codex: `-i fichero`). */
  imagenes?: ImagenAdjunta[]
  /** Carpetas extra a las que el agente puede acceder además de `cwd` (Claude: --add-dir; Codex: writable_roots). */
  carpetas?: string[]
  /** Estilo de salida de Claude (--settings outputStyle). Vacío = el predeterminado. */
  estiloSalida?: string
  /** Modo ahorro: instrucción de respuesta breve añadida al agente (Claude: --append-system-prompt; Codex: developer_instructions). */
  ahorro?: 'conciso' | 'ultra'
}

/** Eventos de un turno en marcha, emitidos por el proceso principal. */
export type EventoTurno =
  | { tipo: 'sesion'; clave: string; id: string }
  | { tipo: 'texto'; clave: string; delta: string }
  | { tipo: 'bloque'; clave: string; bloque: Bloque }
  | { tipo: 'resultado'; clave: string; ref: string; salida: string; error: boolean }
  | { tipo: 'error'; clave: string; texto: string }
  /** Claude pide permiso para usar una herramienta; se responde con `Api.responderPermiso`. */
  | { tipo: 'permiso'; clave: string; id: string; herramienta: string; detalle: string }
  | { tipo: 'fin'; clave: string }

/** Skill de usuario (mismo SKILL.md para los dos agentes). `agentes`: quién la tiene instalada. */
export interface Skill {
  nombre: string
  descripcion: string
  carpeta: string
  agentes: AgenteId[]
}

/** Datos del panel derecho de un chat, unificados para los dos agentes. */
export interface PanelInfo {
  equipo: string
  cwd: string
  rama: string | null
  /** Archivos de instrucciones (CLAUDE.md / AGENTS.md); `existe` false = se puede añadir. */
  instrucciones: { ambito: 'global' | 'proyecto'; ruta: string; existe: boolean }[]
  /** Memoria persistente: Claude la guarda en .md por proyecto; Codex en una base de datos interna. */
  memoria: { carpeta: string | null; items: { nombre: string; descripcion: string; ruta: string }[] }
  contexto: { usado: number; ventana: number; compactaciones: number } | null
  conectores: { nombre: string; ambito: string; tipo: string }[]
  archivos: { ruta: string; op: 'crear' | 'editar' | 'borrar' }[]
  cambios: { anadidas: number; quitadas: number; archivos: number; lista: { ruta: string; anadidas: number; quitadas: number; nuevo: boolean }[] } | null
  subagentes: { tipo: string; descripcion: string }[]
  fuentes: { tipo: 'busqueda' | 'pagina'; texto: string }[]
}

/** Conversación de ChatGPT web (chatgpt.com). */
/** `proyecto`: nombre del Proyecto de ChatGPT al que pertenece (si está en uno). */
export interface ChatGPTChat { id: string; titulo: string; actualizado: number; proyecto?: string }
/** Una ventana de límite del plan: % usado y cuándo se reinicia (ms). */
export interface VentanaUso { nombre: string; usado: number; reinicio: number }
/** `reinicios`: reinicios gratis del límite que regala Codex, disponibles. */
export interface UsoPlan { agente: AgenteId; plan?: string; ventanas: VentanaUso[]; creditos?: string; reinicios?: number; fecha: number }

export interface EstadoChatGPT { conectado: boolean; cuenta: string }
export const POR_PAGINA_CHATGPT = 100
export interface PaginaChatGPT { chats: ChatGPTChat[]; total: number | null }
/** Contenido de una conversación de ChatGPT (solo lo visible: mensajes tuyos y de ChatGPT). */
export interface ConversacionChatGPT { titulo: string; mensajes: { rol: 'usuario' | 'chatgpt'; texto: string }[] }

/** Comando «/» que ofrece una CLI (leído de ella). `plantilla`: texto de un prompt propio de Codex. */
export interface ComandoCLI { nombre: string; descripcion: string; argumento: string; agente: AgenteId; integrado?: boolean; plantilla?: string }

/** Tarea programada: lanza `prompt` con `agente` en `cwd` a la hora indicada (solo con CheckAgent abierta/en la bandeja). */
export interface Tarea {
  id: string
  nombre: string
  prompt: string
  agente: AgenteId
  modelo?: string
  cwd: string
  accesoTotal: boolean
  frecuencia: 'una-vez' | 'diaria' | 'semanal' | 'intervalo'
  /** 'HH:MM' (diaria y semanal). */
  hora?: string
  /** 0 = domingo … 6 = sábado (semanal). */
  dias?: number[]
  /** Minutos entre ejecuciones (intervalo). */
  cadaMin?: number
  /** Fecha y hora local `AAAA-MM-DDTHH:MM` (una vez). */
  fecha?: string
  activa: boolean
  /** Última ejecución. */
  ultima?: { fecha: number; ok: boolean; resumen: string }
  /** Próxima ejecución (ms), calculada en el proceso principal. */
  proxima?: number
}
export type TareaNueva = Omit<Tarea, 'id' | 'ultima' | 'proxima'> & { id?: string }

/** Ajustes de la app que aplica el proceso principal (los guarda la interfaz y se los envía). */
export interface Ajustes {
  iniciarConWindows: boolean
  mantenerActivo: boolean
  /** Atajo global (acelerador de Electron, p. ej. `Ctrl+Alt+Space`); '' = desactivado. */
  atajoGlobal: string
  avisarFin: boolean
  avisarPermiso: boolean
  avisarTareas: boolean
}

/** Conector (MCP), plugin o skill de cualquiera de los dos agentes. */
export interface Extension {
  tipo: 'conector' | 'plugin' | 'skill'
  nombre: string
  descripcion: string
  /** De dónde viene (usuario, proyecto, plugin, marketplace…). */
  origen: string
  agentes: AgenteId[]
}
/** `destino`: URL (http/https) o comando completo del servidor MCP. */
export interface NuevoConector { nombre: string; destino: string; agentes: AgenteId[] }

export type DestinoAbrir = 'explorador' | 'terminal' | 'vscode'

export interface Api {
  estado: () => Promise<EstadoAgente[]>
  modelos: () => Promise<Modelo[]>
  /** Comandos de las dos CLIs (Claude: todos los que admite sin terminal; Codex: sus prompts propios). */
  comandos: () => Promise<ComandoCLI[]>
  /** Color de acento configurado en Codex (para el deslizador de esfuerzo). */
  acento: () => Promise<string | null>
  /** Uso del plan de cada agente (último dato conocido). */
  uso: () => Promise<UsoPlan[]>
  chats: () => Promise<Chat[]>
  mensajes: (chat: Chat) => Promise<Mensaje[]>
  enviar: (envio: Envio) => Promise<void>
  parar: (clave: string) => Promise<void>
  vincular: (agente: AgenteId) => Promise<void>
  elegirCarpeta: () => Promise<string | null>
  abrirEn: (destino: DestinoAbrir, ruta: string) => Promise<void>
  /** Mueve a la papelera los ficheros de sesión (sin confirmar: lo hace la interfaz). Devuelve cuántos. */
  eliminar: (chats: Chat[]) => Promise<number>
  skills: () => Promise<Skill[]>
  /** Elige una carpeta con SKILL.md y la instala en los dos agentes. Devuelve el nombre, o null si se cancela. */
  instalarSkill: () => Promise<string | null>
  crearSkill: (nombre: string, descripcion: string, instrucciones: string) => Promise<void>
  eliminarSkill: (nombre: string) => Promise<void>
  panel: (chat: Chat) => Promise<PanelInfo>
  /** Diff (formato unificado de git) de un archivo sin commitear; `ruta` relativa a `cwd`. */
  diffArchivo: (cwd: string, ruta: string) => Promise<string>
  /** Ejecuta un comando git en `cwd` (con o sin el prefijo `git`); devuelve lo que imprime y su código de salida. */
  git: (cwd: string, linea: string) => Promise<{ salida: string; codigo: number }>
  /** Abre un archivo con su programa (lo crea vacío si no existe). */
  abrirArchivo: (ruta: string) => Promise<void>
  /** Recorta la sesión de Claude Code justo antes del mensaje `id` (copia .bak); para reescribir desde ahí. */
  cortarDesde: (chat: Chat, id: string) => Promise<void>
  /** Texto de un archivo para el editor ('' si no existe). Falla si es demasiado grande o binario. */
  leerArchivo: (ruta: string) => Promise<string>
  /** Guarda el texto del editor (crea las carpetas que falten). */
  guardarArchivo: (ruta: string, texto: string) => Promise<void>
  chatgpt: {
    estado: () => Promise<EstadoChatGPT>
    /** Abre chatgpt.com para que el usuario inicie sesión él mismo. */
    iniciarSesion: () => Promise<EstadoChatGPT>
    cerrarSesion: () => Promise<void>
    /** Una página de `POR_PAGINA_CHATGPT` chats desde `offset`. */
    listar: (offset: number) => Promise<PaginaChatGPT>
    /** Chats dentro de Proyectos (la lista normal no los incluye). */
    listarProyectos: () => Promise<ChatGPTChat[]>
    /** Lee una conversación para la vista previa. */
    ver: (id: string) => Promise<ConversacionChatGPT>
    /** Elimina en ChatGPT (sin confirmar: lo hace la interfaz). */
    eliminar: (ids: string[]) => Promise<number>
  }
  /** Responde a un evento `permiso` de Claude. */
  responderPermiso: (clave: string, id: string, permitir: boolean) => Promise<void>
  tareas: {
    listar: () => Promise<Tarea[]>
    guardar: (t: TareaNueva) => Promise<Tarea[]>
    eliminar: (id: string) => Promise<Tarea[]>
    /** Ejecuta ya una tarea (sin esperar a su hora). */
    ejecutar: (id: string) => Promise<void>
    /** Se avisa cuando cambia la lista o termina una ejecución. */
    alCambiar: (cb: () => void) => () => void
  }
  /** La interfaz envía sus ajustes al proceso principal (al arrancar y al cambiarlos). */
  ajustes: (a: Ajustes) => Promise<void>
  /** Estilos de salida de Claude: los integrados y los de ~/.claude/output-styles. */
  estilosSalida: () => Promise<string[]>
  /** Cierra CheckAgent del todo (la X de la ventana solo la manda a la bandeja). */
  salir: () => Promise<void>
  /** Busca commits nuevos en el remoto (el repositorio desde el que se ejecuta la app). */
  comprobarActualizacion: () => Promise<Actualizacion>
  /** Versión ya compilada en disco que aún no se está ejecutando (undefined si estás al día). */
  versionCompilada: () => Promise<string | undefined>
  /** Reinicia la app para cargar la versión compilada. */
  reiniciarApp: () => Promise<void>
  /** Descarga, recompila y reinicia; devuelve el error si falla (si va bien la app se reinicia). */
  instalarActualizacion: () => Promise<string>
  /** true: programa el apagado del PC en 60 s; false: lo cancela. */
  apagar: (si: boolean) => Promise<void>
  /** Abre el dictado de Windows (Win+H) sobre el cuadro de texto. */
  dictar: () => Promise<void>
  /** Se avisa cuando se pulsa el atajo global. */
  alEntradaRapida: (cb: () => void) => () => void
  extensiones: {
    listar: () => Promise<Extension[]>
    anadirConector: (c: NuevoConector) => Promise<string>
    quitarConector: (nombre: string, agentes: AgenteId[]) => Promise<void>
  }
  /** Captura (JPEG en base64) de la vista del navegador integrado con ese `webContentsId`. */
  capturarVista: (id: number) => Promise<string>
  /** Sigue este chat en la app de Claude o de Codex (si no es su agente, copia un texto de relevo), o en un terminal con Remote Control (solo Claude). */
  continuarEn: (chat: Chat, destino: AgenteId | 'terminal') => Promise<void>
  alEvento: (cb: (evento: EventoTurno) => void) => () => void
}

/** Resultado de buscar actualizaciones: `pendientes` = commits nuevos en el remoto. */
export interface Actualizacion { pendientes: number; version?: string }
