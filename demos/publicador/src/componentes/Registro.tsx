import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'

export interface LineaRegistro {
  tipo: 'log'
  texto: string
  nivel: 'info' | 'ok' | 'error'
  hora: Date
}

/** Registro plegable de lo que va pasando; se abre solo cuando llega algo nuevo. */
export function Registro({ lineas }: { lineas: LineaRegistro[] }) {
  const [abierto, setAbierto] = useState(false)
  const cuerpo = useRef<HTMLOListElement>(null)

  useEffect(() => {
    if (lineas.length) setAbierto(true)
  }, [lineas.length])

  useEffect(() => {
    const el = cuerpo.current
    if (!el) return
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    gsap.to(el, { height: abierto ? 'auto' : 0, duration: reducir ? 0 : 0.4, ease: 'power2.inOut' })
    el.scrollTop = el.scrollHeight
  }, [abierto, lineas.length])

  const ultima = lineas.at(-1)

  return (
    <section className="registro">
      <button className="registro-cabecera" onClick={() => setAbierto(!abierto)} aria-expanded={abierto}>
        <span>Registro</span>
        {ultima && !abierto && <span className={`registro-ultima nivel-${ultima.nivel}`}>{ultima.texto}</span>}
        <span className="registro-flecha" aria-hidden>{abierto ? '−' : '+'}</span>
      </button>
      <ol className="registro-cuerpo" ref={cuerpo} style={{ height: 0 }}>
        {lineas.length === 0 && <li className="nivel-info">Aquí verás cada paso cuando programes.</li>}
        {lineas.map((l, i) => (
          <li key={i} className={`nivel-${l.nivel}`}>
            <time>{l.hora.toLocaleTimeString('es-ES')}</time> {l.texto}
          </li>
        ))}
      </ol>
    </section>
  )
}
