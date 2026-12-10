import { useState } from 'react'
import { PLATAFORMAS, type EstadoPaso, type NombrePlataforma } from '@shared/tipos'

const TEXTO: Record<EstadoPaso, string> = {
  pendiente: 'pendiente',
  en_curso: 'subiendo',
  ok: 'programado',
  error: 'con error',
  prueba: 'listo para revisar'
}

export type AccionPiloto = 'reintentar' | 'marcar'

/**
 * Un piloto por plataforma activa que se enciende según avanza la publicación.
 * Con `onAccion`, pulsar uno sin terminar deja reintentar solo esa web o darla por publicada a mano.
 */
export function Pilotos({ activas, estados, onAccion }: {
  activas: NombrePlataforma[]
  estados: Partial<Record<NombrePlataforma, EstadoPaso>>
  onAccion?: (plataforma: NombrePlataforma, accion: AccionPiloto) => void
}) {
  const [abierto, setAbierto] = useState<NombrePlataforma | null>(null)
  return (
    <div className="pilotos">
      {PLATAFORMAS.filter((p) => activas.includes(p.id)).map((p) => {
        const estado = estados[p.id] ?? 'pendiente'
        const titulo = `${p.etiqueta}: ${TEXTO[estado]}`
        if (!onAccion || estado === 'ok') {
          return <span key={p.id} className={`piloto piloto-${estado}`} title={titulo}>{p.corta}</span>
        }
        const hacer = (accion: AccionPiloto) => {
          setAbierto(null)
          onAccion(p.id, accion)
        }
        return (
          <span key={p.id} className="piloto-ancla">
            <button className={`piloto piloto-${estado} piloto-boton`} title={`${titulo} · pulsa para reintentar o marcarlo`}
              aria-expanded={abierto === p.id} onClick={() => setAbierto(abierto === p.id ? null : p.id)}>
              {p.corta}
            </button>
            {abierto === p.id && (
              <span className="piloto-menu" role="menu" onKeyDown={(e) => e.key === 'Escape' && setAbierto(null)}>
                <button role="menuitem" autoFocus onClick={() => hacer('reintentar')}>Reintentar en {p.etiqueta}</button>
                <button role="menuitem" onClick={() => hacer('marcar')}>Ya está publicado en {p.etiqueta}</button>
              </span>
            )}
          </span>
        )
      })}
    </div>
  )
}
