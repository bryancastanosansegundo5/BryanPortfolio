/**
 * Al seleccionar texto de un mensaje aparece una píldora: «Preguntar en el chat secundario» o «Citar».
 * Citar abre un cuadro bajo la selección para escribir la respuesta; al enviarlo, la cita queda como ficha sobre el compositor.
 */
import { useEffect, useRef, useState } from 'react'
import { EVENTO_LATERAL } from './ChatLateral'
import { Icono } from './Icono'

export const EVENTO_CITAR = 'checkagent:citar'
export interface DetalleCita { texto: string; respuesta: string }

export function CitarSeleccion() {
  const [sel, setSel] = useState<{ texto: string; x: number; y: number; abajo: number } | null>(null)
  const [redactando, setRedactando] = useState(false)
  const [respuesta, setRespuesta] = useState('')
  const caja = useRef<HTMLDivElement>(null)

  const cerrar = () => { setSel(null); setRedactando(false); setRespuesta('') }

  useEffect(() => {
    const leer = () => {
      if (caja.current?.contains(document.activeElement) && document.activeElement?.tagName === 'TEXTAREA') return
      const s = getSelection()
      const texto = s?.toString().trim() ?? ''
      const rango = s && s.rangeCount ? s.getRangeAt(0) : null
      const dentro = rango && (rango.commonAncestorContainer.nodeType === 1 ? rango.commonAncestorContainer as Element : rango.commonAncestorContainer.parentElement)?.closest('.mensajes')
      if (!texto || !rango || !dentro) return cerrar()
      const r = rango.getBoundingClientRect()
      setSel({ texto, x: r.left + r.width / 2, y: r.top, abajo: r.bottom })
      setRedactando(false)
    }
    // Se lee al soltar el ratón o una tecla (no en cada cambio de selección, para que no parpadee mientras se arrastra).
    const alSoltar = (e: Event) => { if (!caja.current?.contains(e.target as Node)) setTimeout(leer, 0) }
    const alScroll = (e: Event) => { if (!caja.current?.contains(e.target as Node)) cerrar() }
    const alEscape = (e: KeyboardEvent) => e.key === 'Escape' && cerrar()
    document.addEventListener('mouseup', alSoltar)
    document.addEventListener('keyup', alSoltar)
    document.addEventListener('keydown', alEscape)
    document.addEventListener('scroll', alScroll, true)
    return () => (document.removeEventListener('mouseup', alSoltar), document.removeEventListener('keyup', alSoltar), document.removeEventListener('keydown', alEscape), document.removeEventListener('scroll', alScroll, true))
  }, [])

  if (!sel) return null
  const usar = (evento: string, detail: unknown) => {
    window.dispatchEvent(new CustomEvent(evento, { detail }))
    getSelection()?.removeAllRanges()
    cerrar()
  }
  const x = Math.max(150, Math.min(innerWidth - 150, sel.x))
  return (
    <div ref={caja} className="citar-flotante" style={{ left: x, top: redactando ? sel.abajo + 8 : Math.max(48, sel.y - 8) }} data-modo={redactando ? 'cita' : 'pildora'}
      onMouseDown={(e) => { if ((e.target as HTMLElement).tagName !== 'TEXTAREA') e.preventDefault() }}>
      {redactando
        ? (
          <>
            <blockquote>{sel.texto.length > 160 ? sel.texto.slice(0, 160) + '…' : sel.texto}</blockquote>
            <div>
              <textarea autoFocus rows={1} value={respuesta} placeholder="Responde a esta cita…" onChange={(e) => setRespuesta(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) (e.preventDefault(), usar(EVENTO_CITAR, { texto: sel.texto, respuesta: respuesta.trim() } satisfies DetalleCita)) }} />
              <button className="accion" onClick={() => usar(EVENTO_CITAR, { texto: sel.texto, respuesta: respuesta.trim() } satisfies DetalleCita)} title="Citar (Enter)"><Icono nombre="enviar" tam={14} /></button>
            </div>
          </>
        )
        : (
          <>
            <button onClick={() => usar(EVENTO_LATERAL, sel.texto)}>Preguntar en el chat secundario</button>
            <button onClick={() => setRedactando(true)}><Icono nombre="enlace" tam={13} /> Citar</button>
          </>
        )}
    </div>
  )
}
