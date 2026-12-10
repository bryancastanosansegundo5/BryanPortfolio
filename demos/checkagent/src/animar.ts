/**
 * Animaciones de la interfaz con GSAP, en un solo sitio y de forma declarativa: cada efecto es un selector CSS.
 * Un MutationObserver detecta cuándo aparece o desaparece un elemento (o cambia su clase) y aplica:
 *  - ENTRADAS: al aparecer en el DOM (los que aparecen a la vez entran en cascada).
 *  - SALIDAS: al desaparecer; React ya lo ha quitado, así que se anima una copia que se retira al terminar.
 *  - BUCLES: animaciones infinitas (esqueletos, latidos, puntos de «pensando»…) que viven mientras el elemento exista.
 *  - GIROS: flechas que giran según una clase del elemento o de un ancestro (abierto/plegado).
 *  - POP: pequeño rebote cuando un interruptor/pestaña cambia de estado.
 *  - INTERACCIONES: elevar al pasar el ratón y hundir al pulsar (delegación de eventos, vale para elementos futuros).
 * Para animar algo nuevo basta con añadir una línea a la tabla que corresponda; los componentes no cambian.
 * Respeta «reducir movimiento» del sistema (sin animaciones).
 */
import gsap from 'gsap'

type Anim = gsap.core.Animation
type Entrada = (els: HTMLElement[]) => Anim
type Salida = (el: HTMLElement) => Anim
type Vars = gsap.TweenVars

const LIMPIAR = 'opacity,transform,scale,y,x'
/** Cuántos elementos de una lista entran animados: el resto aparece sin más (listas de cientos de chats). */
const MAX_ANIMADOS = 30

/** Fundido (con desplazamiento/escala opcional); `cascada` = segundos que tarda en entrar el conjunto entero. */
const aparecer = (duration: number, extra: Vars = {}, cascada = 0): Entrada => (els) =>
  gsap.from(els.slice(0, MAX_ANIMADOS), { opacity: 0, duration, ease: 'power1.out', clearProps: LIMPIAR, stagger: cascada ? { amount: cascada } : 0, ...extra })

/** Ventana modal: el velo se funde y la caja sube con un pequeño rebote. */
const entradaVelo: Entrada = (els) => els.reduce((tl, el) => tl
  .from(el, { opacity: 0, duration: 0.16, ease: 'power1.out', clearProps: 'opacity' }, 0)
  .from(el.firstElementChild!, { opacity: 0, scale: 0.94, y: 14, duration: 0.3, ease: 'back.out(1.6)', clearProps: LIMPIAR }, 0), gsap.timeline())

/** Despliegue en altura (carpetas del árbol de cambios, etc.). */
const desplegar: Entrada = (els) => gsap.from(els, { height: 0, opacity: 0, duration: 0.22, ease: 'power2.out', overflow: 'hidden', clearProps: 'height,opacity,overflow' })

const ENTRADAS: [string, Entrada][] = [
  ['.velo', entradaVelo],
  ['.menu-contextual', aparecer(0.14, { scale: 0.96, ease: 'power2.out' })],
  ['.uso-panel', aparecer(0.18, { scale: 0.97, y: -6, ease: 'power2.out' })],
  ['.visor-imagen', aparecer(0.18)],
  ['.aviso-comando', aparecer(0.22, { y: 6, ease: 'back.out(2)' })],
  ['.conversacion', aparecer(0.3)],
  ['.panel-derecho', aparecer(0.25)],
  ['.panel-seccion', aparecer(0.3, { y: 8, ease: 'power2.out' }, 0.25)],
  ['.paso-cuerpo', desplegar],
  ['.arbol-hijos', desplegar],
  ['.mensaje', aparecer(0.35, { y: 8, ease: 'power2.out' })],
  ['.centro > *', aparecer(0.55, { y: 14, ease: 'power3.out' }, 0.3)],
  ['.tarjeta', aparecer(0.4, { y: 16, scale: 0.97, ease: 'power3.out' }, 0.3)],
  ['.chip', aparecer(0.3, { y: 6, ease: 'power2.out' }, 0.25)],
  ['.item', aparecer(0.22, { y: 5, ease: 'power2.out' }, 0.2)],
  ['.pestana', aparecer(0.22, { y: -5, scale: 0.94, ease: 'back.out(1.7)' })],
  ['.gestor-fila', aparecer(0.2, { y: 4, ease: 'power2.out' }, 0.2)],
  ['.diff-lista button, .arbol-fila', aparecer(0.18, { x: -6, ease: 'power2.out' }, 0.2)],
  ['.diff-codigo', aparecer(0.2)],
  ['.consola-linea', aparecer(0.12, { y: 3 })]
]

/** Colapsa una copia en altura (listas y filas que se eliminan). */
const plegarFila: Salida = (el) => gsap.to(el, { height: 0, opacity: 0, paddingTop: 0, paddingBottom: 0, marginTop: 0, marginBottom: 0, overflow: 'hidden', duration: 0.2, ease: 'power2.in' })

const SALIDAS: [string, Salida][] = [
  ['.velo', (el) => gsap.timeline()
    .to(el, { opacity: 0, duration: 0.16, ease: 'power1.in' }, 0)
    .to(el.firstElementChild!, { opacity: 0, scale: 0.96, y: 10, duration: 0.16, ease: 'power2.in' }, 0)],
  ['.menu-contextual', (el) => gsap.to(el, { opacity: 0, scale: 0.97, duration: 0.09 })],
  ['.uso-panel', (el) => gsap.to(el, { opacity: 0, y: -4, duration: 0.1 })],
  ['.visor-imagen', (el) => gsap.to(el, { opacity: 0, duration: 0.14 })],
  ['.arbol-hijos', plegarFila],
  ['.gestor-fila', plegarFila],
  ['.pestana', (el) => gsap.to(el, { flex: '0 0 0px', minWidth: 0, opacity: 0, paddingLeft: 0, paddingRight: 0, duration: 0.2, ease: 'power2.in' })]
]

const latido = (min: number, mitad: number): Salida => (el) => gsap.to(el, { opacity: min, duration: mitad, ease: 'sine.inOut', yoyo: true, repeat: -1 })
const brillo = (seg: number): Salida => (el) => gsap.fromTo(el, { backgroundPosition: '0% 0%' }, { backgroundPosition: '-200% 0%', duration: seg, ease: 'none', repeat: -1 })

/** Infinitas: viven mientras el elemento esté en el DOM y cumpla el selector (también si es por una clase). */
const BUCLES: [string, Salida][] = [
  ['.esqueleto', brillo(1.3)],
  ['.paso.en-curso', brillo(1.6)],
  ['.pasos-resumen.en-curso', latido(0.5, 0.8)],
  ['.cursor', latido(0.35, 0.45)],
  ['.accion.parar', latido(0.35, 0.7)],
  ['.cuenta.off .punto', latido(0.35, 0.8)],
  ['.pulso', (el) => gsap.fromTo(el, { boxShadow: '0 0 0 0 rgba(79,209,139,1)' }, { boxShadow: '0 0 0 7px rgba(79,209,139,0)', duration: 1.4, ease: 'power1.out', repeat: -1 })],
  // Tres puntos que saltan en cascada.
  ['.pensando span, .cargando-chat span', (el) => {
    const i = Array.prototype.indexOf.call(el.parentElement!.children, el)
    gsap.set(el, { opacity: 0.35 })
    return gsap.timeline({ repeat: -1, delay: i * 0.15 })
      .to(el, { y: -5, opacity: 1, duration: 0.33, ease: 'power1.out' })
      .to(el, { y: 0, opacity: 0.35, duration: 0.33, ease: 'power1.in' })
      .to({}, { duration: 0.44 })
  }],
  // Fondo de la bienvenida a la deriva.
  ['.aurora', (el) => gsap.to(el, { xPercent: 4, yPercent: -3, rotation: 8, scale: 1.08, duration: 18, ease: 'sine.inOut', yoyo: true, repeat: -1 })]
]

/** Flechas que giran: grados según una clase del propio elemento o de un ancestro. */
const GIROS: [string, (el: HTMLElement) => number][] = [
  ['.grupo-proyecto > svg:first-child', (el) => (el.closest('.grupo-proyecto')?.classList.contains('plegado') ? -90 : 0)],
  ['.paso > button > svg:last-child', (el) => (el.closest('.paso')?.classList.contains('abierto') ? 90 : 0)],
  ['.pasos-resumen svg', (el) => (el.closest('.pasos')?.classList.contains('abierto') ? 90 : 0)],
  ['.chevron', (el) => (el.classList.contains('abierto') ? 90 : 0)],
  ['.arbol-carpeta > .chev', (el) => (el.closest('.arbol-carpeta')?.classList.contains('cerrada') ? -90 : 0)]
]

/** Rebote al cambiar de estado (la clase del propio elemento cambia: encendido/apagado, pestaña activa…). */
const POP = '.interruptor, .pestana, .filtros button, .gestor-acciones button, .arbol-fila'
const pop = (el: HTMLElement) => gsap.fromTo(el, { scale: 0.93 }, { scale: 1, duration: 0.35, ease: 'back.out(3)', clearProps: 'scale,transform' })

/**
 * Ratón: `hover` al entrar y `press` al pulsar. Se vuelve a la posición neutra (o a `hover` si el ratón sigue encima).
 * Los efectos de color (fondos, bordes) siguen en CSS; aquí solo el movimiento.
 */
const INTERACCIONES: { sel: string; hover?: Vars; press?: Vars }[] = [
  { sel: '.tarjeta', hover: { y: -4 }, press: { scale: 0.98 } },
  { sel: '.boton-nuevo', hover: { y: -1 }, press: { scale: 0.97 } },
  { sel: '.accion:not(:disabled)', hover: { scale: 1.08 }, press: { scale: 0.92 } },
  { sel: '.chip', hover: { y: -2 }, press: { scale: 0.96 } },
  { sel: '.item, .gestor-fila.clicable, .arbol-fila', hover: { x: 2 }, press: { scale: 0.985 } },
  { sel: '.interruptor, .selector-modelo, .filtros button, .cuenta, .panel-icono', hover: { y: -1 }, press: { scale: 0.95 } },
  { sel: '.modal footer button, .gestor-acciones button, .panel-fila:is(button)', press: { scale: 0.96 } }
]
const NEUTRO: Vars = { x: 0, y: 0, scale: 1 }
const quitarClaves = (v: Vars | undefined): Vars => Object.fromEntries(Object.keys(v ?? {}).map((k) => [k, NEUTRO[k]]))

function reposo(el: HTMLElement, r: (typeof INTERACCIONES)[number]): void {
  gsap.to(el, { ...NEUTRO, ...(el.matches(':hover') ? r.hover : {}), duration: 0.25, ease: 'power3.out', overwrite: 'auto' })
}

function iniciarInteracciones(): void {
  const sobre = (e: PointerEvent, entra: boolean) => {
    const t = e.target
    if (!(t instanceof Element) || t.closest('.esfuerzo-menu')) return
    for (const r of INTERACCIONES) {
      const el = t.closest<HTMLElement>(r.sel)
      if (!el || el.contains(e.relatedTarget as Node | null) || !r.hover) continue
      if (entra) gsap.to(el, { ...r.hover, duration: 0.25, ease: 'power3.out', overwrite: 'auto' })
      else gsap.to(el, { ...quitarClaves(r.hover), duration: 0.3, ease: 'power3.out', overwrite: 'auto' })
    }
  }
  const pulsar = (e: PointerEvent, abajo: boolean) => {
    const t = e.target
    if (!(t instanceof Element) || t.closest('.esfuerzo-menu')) return
    for (const r of INTERACCIONES) {
      const el = t.closest<HTMLElement>(r.sel)
      if (!el || !r.press) continue
      if (abajo) gsap.to(el, { ...r.press, duration: 0.1, ease: 'power2.out', overwrite: 'auto' })
      else reposo(el, r)
    }
  }
  addEventListener('pointerover', (e) => sobre(e, true))
  addEventListener('pointerout', (e) => sobre(e, false))
  addEventListener('pointerdown', (e) => pulsar(e, true))
  addEventListener('pointerup', (e) => pulsar(e, false))
  addEventListener('pointercancel', (e) => pulsar(e, false))
}

const selector = (tabla: [string, unknown][]) => tabla.map(([s]) => s).join(',')
const FANTASMA = 'data-fantasma'
/** Bucles en marcha por elemento (Map y no WeakMap: hay que poder recorrerlos al cambiar una clase de un ancestro). */
const vivas = new Map<Element, Map<string, Anim>>()

/** Elementos de `raiz` (él mismo y sus hijos) que cumplen `sel`. */
const coincidentes = (raiz: Element, sel: string): HTMLElement[] =>
  [...(raiz.matches(sel) ? [raiz] : []), ...raiz.querySelectorAll(sel)] as HTMLElement[]

function sincronizarBucles(el: HTMLElement): void {
  const activas = vivas.get(el) ?? new Map<string, Anim>()
  for (const [sel, crear] of BUCLES) {
    const cumple = el.matches(sel)
    if (cumple && !activas.has(sel)) activas.set(sel, crear(el))
    else if (!cumple && activas.has(sel)) { activas.get(sel)!.kill(); activas.delete(sel); gsap.set(el, { clearProps: 'opacity,backgroundPosition,boxShadow,transform' }) }
  }
  activas.size ? vivas.set(el, activas) : vivas.delete(el)
}

function detenerBucles(el: Element): void {
  vivas.get(el)?.forEach((a) => a.kill())
  vivas.delete(el)
}

function girar(raiz: Element, animado: boolean): void {
  for (const [sel, grados] of GIROS)
    for (const el of coincidentes(raiz, sel)) gsap.to(el, { rotation: grados(el), transformOrigin: '50% 50%', duration: animado ? 0.22 : 0, ease: 'power2.out', overwrite: 'auto' })
}

type Lote = Map<number, Set<HTMLElement>>

function procesarAnadido(nodo: Element, lote: Lote): void {
  if (nodo.hasAttribute(FANTASMA)) return
  ENTRADAS.forEach(([sel], i) => coincidentes(nodo, sel).forEach((el) => (lote.get(i) ?? lote.set(i, new Set()).get(i)!).add(el)))
  coincidentes(nodo, selector(BUCLES)).forEach(sincronizarBucles)
  girar(nodo, false)
}

function procesarQuitado(nodo: Element, padre: Node, siguiente: Node | null): void {
  if (nodo.hasAttribute(FANTASMA)) return
  coincidentes(nodo, selector(BUCLES)).forEach(detenerBucles)
  const salida = SALIDAS.find(([sel]) => nodo.matches(sel))
  if (!salida || !padre.isConnected) return
  const copia = nodo.cloneNode(true) as HTMLElement
  copia.setAttribute(FANTASMA, '')
  copia.style.pointerEvents = 'none'
  padre.insertBefore(copia, siguiente?.parentNode === padre ? siguiente : null)
  salida[1](copia).eventCallback('onComplete', () => copia.remove())
}

export function iniciarAnimaciones(): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  iniciarInteracciones()
  new MutationObserver((cambios) => {
    const lote: Lote = new Map()
    for (const c of cambios) {
      if (c.type === 'attributes') {
        const t = c.target
        if (!(t instanceof HTMLElement) || t.hasAttribute(FANTASMA)) continue
        // Una clase puede activar o apagar bucles del propio elemento y de sus descendientes (`.cuenta.off .punto`).
        new Set([t, ...coincidentes(t, selector(BUCLES)), ...[...vivas.keys()].filter((e) => t.contains(e))]).forEach((e) => sincronizarBucles(e as HTMLElement))
        girar(t, true)
        if (t.matches(POP) && c.oldValue !== t.className) pop(t)
        continue
      }
      c.removedNodes.forEach((n) => n instanceof Element && procesarQuitado(n, c.target, c.nextSibling))
      c.addedNodes.forEach((n) => n instanceof Element && n.isConnected && procesarAnadido(n, lote))
    }
    lote.forEach((els, i) => ENTRADAS[i][1]([...els]))
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true })
}
