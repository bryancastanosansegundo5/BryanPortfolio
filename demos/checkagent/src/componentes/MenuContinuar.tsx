/** «Continuar en…»: sigue este chat en la app de Claude, la de Codex o (Claude) en un terminal con Remote Control. */
import { useEffect, useRef, useState } from 'react'
import type { AgenteId } from '@shared/tipos'
import { Icono, Marca } from './Icono'

export type DestinoContinuar = AgenteId | 'terminal'

export function MenuContinuar({ agente, alElegir }: { agente: AgenteId; alElegir: (d: DestinoContinuar) => void }) {
  const [abierto, setAbierto] = useState(false)
  const caja = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!abierto) return
    const fuera = (e: MouseEvent) => !caja.current?.contains(e.target as Node) && setAbierto(false)
    document.addEventListener('mousedown', fuera)
    return () => document.removeEventListener('mousedown', fuera)
  }, [abierto])
  const elegir = (d: DestinoContinuar) => (setAbierto(false), alElegir(d))
  return (
    <span className="ahorro" ref={caja}>
      <button className="boton-continuar" onClick={() => setAbierto(!abierto)} title="Seguir este chat fuera de CheckAgent">
        <Icono nombre="enviar" tam={13} /> <span className="txt">Continuar</span> <Icono nombre="plegar" tam={12} />
      </button>
      {abierto && (
        <div className="ahorro-menu abajo">
          <button onClick={() => elegir('claude')}><b><Marca agente="claude" tam={14} /> App de Claude</b><span>{agente === 'claude' ? 'Reanuda esta misma sesión.' : 'Abre Claude y copia un texto de relevo para pegar.'}</span></button>
          <button onClick={() => elegir('codex')}><b><Marca agente="codex" tam={14} /> App de Codex</b><span>{agente === 'codex' ? 'Reanuda esta misma sesión.' : 'Abre Codex y copia un texto de relevo para pegar.'}</span></button>
          {agente === 'claude' && <button onClick={() => elegir('terminal')}><b><Icono nombre="terminal" tam={14} /> Remote Control</b><span>Función de Claude Code, no de CheckAgent: abre la sesión en un terminal y la deja manejable desde el móvil o claude.ai.</span></button>}
        </div>
      )}
    </span>
  )
}
