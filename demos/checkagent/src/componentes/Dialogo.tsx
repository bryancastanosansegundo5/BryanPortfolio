/** Ventana modal genérica y confirmación (Enter acepta, Escape cancela). */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icono } from './Icono'

export function Modal({ titulo, alCerrar, children, clase = '' }: { titulo: string; alCerrar: () => void; children: React.ReactNode; clase?: string }) {
  const velo = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const velos = document.querySelectorAll('.velo')
      if (e.key === 'Escape' && velos[velos.length - 1]?.contains(velo.current)) alCerrar()
    }
    // Trampa de foco: Tab da la vuelta dentro de la ventana y al cerrar el foco vuelve a donde estaba.
    const trampa = (e: KeyboardEvent) => {
      const caja = velo.current
      if (e.key !== 'Tab' || !caja || [...document.querySelectorAll('.velo')].at(-1) !== caja) return
      const f = [...caja.querySelectorAll<HTMLElement>('button, input, textarea, select, a[href], [tabindex]:not([tabindex="-1"])')].filter((x) => !(x as HTMLButtonElement).disabled && x.offsetParent)
      if (!f.length) return
      const primero = f[0], ultimo = f[f.length - 1]
      if (!caja.contains(document.activeElement)) (e.preventDefault(), primero.focus())
      else if (e.shiftKey && document.activeElement === primero) (e.preventDefault(), ultimo.focus())
      else if (!e.shiftKey && document.activeElement === ultimo) (e.preventDefault(), primero.focus())
    }
    const previo = document.activeElement as HTMLElement | null
    window.addEventListener('keydown', tecla)
    window.addEventListener('keydown', trampa)
    return () => {
      window.removeEventListener('keydown', tecla)
      window.removeEventListener('keydown', trampa)
      if (previo?.isConnected) previo.focus?.()
    }
  }, [alCerrar])
  return createPortal(
    <div ref={velo} className="velo" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <div className={`modal ${clase}`} role="dialog" aria-modal="true" aria-label={titulo}>
        <header><h3>{titulo}</h3><button className="cerrar" onClick={alCerrar} title="Cerrar (Esc)" aria-label="Cerrar">×</button></header>
        {children}
      </div>
    </div>,
    document.body
  )
}

export interface Pregunta { mensaje: string; detalle?: string; boton?: string }

/** `pedir(...)` muestra la confirmación y resuelve true/false; `dialogo` debe renderizarse. */
export function usarConfirmar() {
  const [actual, setActual] = useState<(Pregunta & { resolver: (si: boolean) => void }) | null>(null)
  const pedir = (p: Pregunta) => new Promise<boolean>((resolver) => setActual({ ...p, resolver }))
  const responder = (si: boolean) => (actual?.resolver(si), setActual(null))
  const dialogo = actual && <Confirmacion pregunta={actual} alResponder={responder} />
  return { pedir, dialogo }
}

function Confirmacion({ pregunta, alResponder }: { pregunta: Pregunta; alResponder: (si: boolean) => void }) {
  const aceptar = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    aceptar.current?.focus()
    // Captura: Enter acepta aunque haya otra ventana o lista detrás.
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Enter') (e.preventDefault(), e.stopPropagation(), alResponder(true))
      if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), alResponder(false))
    }
    window.addEventListener('keydown', tecla, true)
    return () => window.removeEventListener('keydown', tecla, true)
  }, [alResponder])
  return createPortal(
    <div className="velo velo-confirmar" onMouseDown={(e) => e.target === e.currentTarget && alResponder(false)}>
      <div className="modal confirmar" role="alertdialog">
        <h3><Icono nombre="papelera" tam={16} /> {pregunta.mensaje}</h3>
        {pregunta.detalle && <p>{pregunta.detalle}</p>}
        <footer>
          <button onClick={() => alResponder(false)}>Cancelar <kbd>Esc</kbd></button>
          <button ref={aceptar} className="peligro" onClick={() => alResponder(true)}>{pregunta.boton ?? 'Eliminar'} <kbd>Enter</kbd></button>
        </footer>
      </div>
    </div>,
    document.body
  )
}
