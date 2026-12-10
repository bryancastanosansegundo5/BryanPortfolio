/** Permiso que pide Claude para usar una herramienta: Enter permite, Esc deniega. */
import { useEffect, useRef } from 'react'
import { Icono } from './Icono'

export function TarjetaPermiso({ permiso, alResponder }: { permiso: { herramienta: string; detalle: string }; alResponder: (permitir: boolean) => void }) {
  const permitir = useRef<HTMLButtonElement>(null)
  useEffect(() => permitir.current?.focus(), [])
  return (
    <div className="permiso" role="alertdialog" aria-label="Permiso pedido por Claude"
      onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), alResponder(false))}>
      <div className="permiso-cabeza"><Icono nombre="escudo" tam={14} /> <b>Claude pide permiso</b> <span>{permiso.herramienta}</span></div>
      {permiso.detalle && <pre>{permiso.detalle}</pre>}
      <div className="permiso-botones">
        <button onClick={() => alResponder(false)}>Denegar <kbd>Esc</kbd></button>
        <button ref={permitir} className="primario" onClick={() => alResponder(true)}>Permitir <kbd>Enter</kbd></button>
      </div>
    </div>
  )
}
