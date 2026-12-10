/**
 * Esfuerzo de razonamiento al estilo de Codex: la etiqueta cambia con fundido desenfocado y el menú es un deslizador
 * con muelle (puntos por nivel, relleno que crece) y efectos al llegar al máximo (campo de color, partículas, estallido).
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Icono } from './Icono'

export const NIVEL: Record<string, string> = { minimal: 'Mínimo', low: 'Ligero', medium: 'Medio', high: 'Alto', xhigh: 'Muy alto', max: 'Máximo', ultra: 'Ultra' }
const nombre = (n: string) => NIVEL[n] ?? n
const MAXIMOS = new Set(['max', 'ultra'])
// El relleno usa el color de acento que tengas configurado en Codex (como hace Codex).
let acento: Promise<string | null> | null = null
const cargarAcento = () => (acento ??= window.api.acento())

/** Curva de muelle (rigidez, amortiguación, masa 1) como `linear()` de CSS, igual que hace Codex con WAAPI. */
function muelle(k: number, c: number) {
  const w0 = Math.sqrt(k), z = c / (2 * w0), wd = w0 * Math.sqrt(1 - z * z)
  const dur = Math.log(1000) / (z * w0)
  const puntos = Array.from({ length: 41 }, (_, i) => {
    const t = (i / 40) * dur
    return (1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t))).toFixed(4)
  })
  return [`linear(${puntos.join(',')})`, `${Math.round(dur * 1000)}ms`]
}
for (const [nombreVar, k, c] of [['muelle', 300, 27], ['muelle-vivo', 420, 38], ['muelle-suave', 220, 26]] as const) {
  const [curva, dur] = muelle(k, c)
  document.documentElement.style.setProperty(`--${nombreVar}`, curva)
  document.documentElement.style.setProperty(`--${nombreVar}-dur`, dur)
}

/** Todas las etiquetas apiladas; solo la activa se ve. El ancho sigue a la palabra con muelle. */
function Etiqueta({ textos, activo, maximo }: { textos: string[]; activo: string; maximo: boolean }) {
  const capas = useRef<Record<string, HTMLSpanElement | null>>({})
  const [ancho, setAncho] = useState<number>()
  useLayoutEffect(() => setAncho(capas.current[activo]?.offsetWidth), [activo, textos.join()])
  return (
    <span className="esfuerzo-etiqueta" style={{ width: ancho }}>
      {[...new Set(textos)].map((t) => (
        <span key={t} ref={(e) => void (capas.current[t] = e)}
          className={`esfuerzo-texto${t === activo ? ' activo' : ''}${t === activo && maximo ? ' maximo' : ''}`}>{t}</span>
      ))}
    </span>
  )
}

// Posiciones fijas (pseudoaleatorias) de las partículas del máximo y del estallido.
const PARTICULAS = Array.from({ length: 18 }, (_, i) => ({ y: 15 + ((i * 53) % 70), dy: ((i * 29) % 11) - 5, d: 2.2 + ((i * 7) % 10) / 3.5, t: (i * 0.61) % 4, r: i % 4 ? 2 : 3 }))
const ESTALLIDO = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2, r = 26 + (i % 3) * 5
  return { x: Math.cos(a) * r, y: Math.sin(a) * r, d: 6 + (i % 5) * 2 }
})

interface Props { niveles: string[]; valor: string; defecto?: string; modelo: string; alCambiar: (n: string) => void }

function Deslizador({ niveles, valor, defecto, modelo, alCambiar, ancla, alCerrar }: Props & { ancla: DOMRect; alCerrar: () => void }) {
  const caja = useRef<HTMLDivElement>(null)
  const pista = useRef<HTMLDivElement>(null)
  const [arrastre, setArrastreEstado] = useState<number | null>(null)
  // React agrupa los pointermove: al soltar hay que leer la última posición, no la del último render.
  const posicion = useRef<number | null>(null)
  const setArrastre = (v: number | null) => setArrastreEstado((posicion.current = v))
  const [rafaga, setRafaga] = useState(0)
  const [color, setColor] = useState<string | null>(null)
  useEffect(() => void cargarAcento().then(setColor), [])
  const ultimo = niveles.length - 1
  const actual = Math.max(0, niveles.indexOf(valor || defecto || niveles[0]))
  const p = arrastre ?? (ultimo ? actual / ultimo : 0)
  const maximo = MAXIMOS.has(niveles[arrastre === null ? actual : Math.round(p * ultimo)])

  const elegir = (i: number) => {
    const n = niveles[Math.min(ultimo, Math.max(0, i))]
    if (MAXIMOS.has(n) && !MAXIMOS.has(niveles[actual])) setRafaga((r) => r + 1)
    alCambiar(n)
  }
  // Mantener pulsado y arrastrar: al soltar (o si el navegador cancela el puntero) se fija el nivel más cercano.
  const soltar = () => {
    if (posicion.current === null) return
    elegir(Math.round(posicion.current * ultimo))
    setArrastre(null)
  }
  const progreso = (x: number) => {
    const r = pista.current!.getBoundingClientRect()
    return Math.min(1, Math.max(0, (x - r.left - 14) / (r.width - 28)))
  }

  useEffect(() => {
    const fuera = (e: MouseEvent) => {
      const t = e.target as Element
      if (!caja.current?.contains(t) && !t.closest('.selector-esfuerzo')) alCerrar()
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') alCerrar()
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') elegir(actual + 1)
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') elegir(actual - 1)
      else return
      e.preventDefault()
    }
    const t = setTimeout(() => addEventListener('mousedown', fuera))
    addEventListener('keydown', tecla, true)
    return () => (clearTimeout(t), removeEventListener('mousedown', fuera), removeEventListener('keydown', tecla, true))
  })

  return createPortal(
    <div ref={caja} className="esfuerzo-menu" style={{ left: ancla.left, bottom: innerHeight - ancla.top + 8, ...(color && { '--acento-esfuerzo': color }) } as CSSProperties}>
      <div className="esfuerzo-cabecera">
        <span className="esfuerzo-hueco" />
        <div className="esfuerzo-titulo">
          <span className={`esfuerzo-nombre${maximo ? ' maximo' : ''}`}>
            <Etiqueta textos={niveles.map(nombre)} activo={nombre(niveles[Math.round(p * ultimo)])} maximo={maximo} />
          </span>
          <small>{modelo}</small>
        </div>
        <button className={`esfuerzo-auto${valor ? '' : ' activo'}`}
          title={`Predeterminado de la CLI${defecto ? ` (${nombre(defecto)})` : ''}`} onClick={() => alCambiar('')}>
          <Icono nombre="recargar" tam={14} />
        </button>
      </div>
      <div ref={pista} style={{ '--p': p } as CSSProperties}
        className={`esfuerzo-pista${arrastre !== null ? ' arrastrando' : ''}${maximo ? ' maximo' : ''}${valor ? '' : ' por-defecto'}`}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.preventDefault() // sin selección ni arrastre nativo, que cancelarían el «soltar»
          e.currentTarget.setPointerCapture(e.pointerId)
          setArrastre(progreso(e.clientX))
        }}
        onPointerMove={(e) => posicion.current !== null && e.buttons & 1 && setArrastre(progreso(e.clientX))}
        onPointerUp={soltar} onPointerCancel={soltar} onLostPointerCapture={soltar}>
        <span className="esfuerzo-relleno">
          <span className="esfuerzo-campo" />
          {maximo && PARTICULAS.map((q, i) => (
            <i key={i} className="esfuerzo-particula"
              style={{ top: `${q.y}%`, width: q.r, height: q.r, '--dy': `${q.dy}px`, animationDuration: `${q.d}s`, animationDelay: `${-q.t}s` } as CSSProperties} />
          ))}
        </span>
        {niveles.map((n, i) => (
          <span key={n} title={nombre(n)} className={`esfuerzo-punto${i <= p * ultimo + 1e-6 ? ' pasado' : ''}`}
            style={{ '--i': ultimo ? i / ultimo : 0 } as CSSProperties} />
        ))}
        <span className="esfuerzo-pulgar">
          {rafaga > 0 && (
            <span key={rafaga} className="esfuerzo-estallido">
              {ESTALLIDO.map((q, i) => <i key={i} style={{ '--x': `${q.x}px`, '--y': `${q.y}px`, animationDelay: `${q.d}ms` } as CSSProperties} />)}
            </span>
          )}
        </span>
      </div>
    </div>,
    document.body
  )
}

export function SelectorEsfuerzo(props: Props) {
  const { niveles, valor, defecto } = props
  const [ancla, setAncla] = useState<DOMRect | null>(null)
  const efectivo = valor || defecto || ''
  return (
    <>
      <button className={`selector-modelo selector-esfuerzo${ancla ? ' abierto' : ''}`} title="Esfuerzo de razonamiento (se guarda por modelo)"
        onClick={(e) => setAncla(ancla ? null : e.currentTarget.getBoundingClientRect())}>
        <Etiqueta textos={['Esfuerzo', ...niveles.map(nombre)]} activo={efectivo ? nombre(efectivo) : 'Esfuerzo'} maximo={MAXIMOS.has(efectivo)} />
        <Icono nombre="plegar" tam={12} />
      </button>
      {ancla && <Deslizador {...props} ancla={ancla} alCerrar={() => setAncla(null)} />}
    </>
  )
}
