/**
 * Uso del plan: un anillo con el límite de 5 horas del agente activo (como Claude) y, al pulsarlo, un panel con
 * las ventanas de Claude y Codex (usado, lo que queda y cuándo se reinicia). Los dos se leen en vivo.
 * `PanelUso` también lo abren las pastillas de cuenta de la barra lateral, solo con el agente de cada una.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import type { AgenteId, UsoPlan } from '@shared/tipos'
import { Marca } from './Icono'

const NOMBRE: Record<AgenteId, string> = { claude: 'Claude', codex: 'Codex' }

function reinicio(ms: number): string {
  if (!ms) return ''
  const f = new Date(ms)
  const hora = f.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return f.toDateString() === new Date().toDateString() ? `a las ${hora}` : `el ${f.toLocaleDateString([], { weekday: 'short' })}, ${hora}`
}

function hace(ms: number): string {
  const min = Math.round((Date.now() - ms) / 60000)
  return min < 1 ? 'ahora' : min < 60 ? `hace ${min} min` : min < 1440 ? `hace ${Math.round(min / 60)} h` : `hace ${Math.round(min / 1440)} d`
}

/** Uso de los planes, refrescado cada 30 s (el proceso principal lo guarda 1 min). `leer` fuerza una lectura. */
export function usarUso() {
  const [usos, setUsos] = useState<UsoPlan[]>([])
  const leer = () => window.api.uso().then(setUsos)
  useEffect(() => {
    leer()
    const t = setInterval(leer, 30_000)
    return () => clearInterval(t)
  }, [])
  return { usos, leer }
}

interface PropsPanel {
  usos: UsoPlan[]
  estilo: CSSProperties
  /** Selector del botón que lo abre: pulsarlo no cuenta como «fuera». */
  disparador: string
  alCerrar: () => void
}

export function PanelUso({ usos, estilo, disparador, alCerrar }: PropsPanel) {
  const caja = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const fuera = (e: MouseEvent) => !caja.current?.contains(e.target as Node) && !(e.target as Element).closest?.(disparador) && alCerrar()
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && alCerrar()
    addEventListener('mousedown', fuera)
    addEventListener('keydown', tecla)
    return () => (removeEventListener('mousedown', fuera), removeEventListener('keydown', tecla))
  }, [disparador, alCerrar])

  return createPortal(
    <div ref={caja} className="uso-panel" style={estilo}>
      {!usos.length && <p className="vacio">Leyendo el uso del plan…</p>}
      {usos.map((u) => (
        <section key={u.agente}>
          <header>
            <Marca agente={u.agente} tam={14} />
            <b>{NOMBRE[u.agente]}</b>
            {u.plan && <span className="uso-plan">{u.plan}</span>}
            <small>{hace(u.fecha)}</small>
          </header>
          {u.ventanas.map((v) => (
            <div key={v.nombre} className={`uso-ventana ${v.usado >= 90 ? 'critico' : v.usado >= 75 ? 'alto' : ''}`}>
              <div className="uso-fila"><span>Límite {v.nombre.startsWith('Semanal') ? v.nombre.toLowerCase() : `de ${v.nombre}`}</span><span>{v.usado} % usado · queda {100 - v.usado} %</span></div>
              <div className="uso-barra"><i style={{ width: `${v.usado}%` }} /></div>
              {v.reinicio > 0 && <small>Se restablece {reinicio(v.reinicio)}</small>}
            </div>
          ))}
          {u.creditos !== undefined && <div className="uso-fila"><span>Créditos</span><span>{u.creditos}</span></div>}
          {u.reinicios && <div className="uso-fila"><span>Reinicios gratis del límite</span><span>{u.reinicios} disponibles</span></div>}
        </section>
      ))}
    </div>,
    document.body
  )
}

/** `agente`: el elegido (su % va a la vista); `vinculados`: los que salen en el panel. */
export function IndicadorUso({ agente, vinculados }: { agente: AgenteId; vinculados: AgenteId[] }) {
  const { usos, leer } = usarUso()
  const [ancla, setAncla] = useState<DOMRect | null>(null)

  const activo = usos.find((u) => u.agente === agente)?.ventanas[0]
  const p = activo?.usado ?? 0
  const nivel = p >= 90 ? 'critico' : p >= 75 ? 'alto' : ''

  return (
    <>
      <button className={`indicador-uso ${agente} ${nivel}`} title={activo ? `${NOMBRE[agente]}: ${p} % del límite de ${activo.nombre}` : 'Uso del plan'}
        onClick={(e) => (leer(), setAncla(ancla ? null : e.currentTarget.getBoundingClientRect()))}>
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden>
          <circle cx="10" cy="10" r="7.5" className="pista" />
          <circle cx="10" cy="10" r="7.5" className="valor" pathLength="100" strokeDasharray={`${p} 100`} />
        </svg>
        {activo && <span>{p} %</span>}
      </button>
      {ancla && <PanelUso usos={usos.filter((u) => vinculados.includes(u.agente))} disparador=".indicador-uso" alCerrar={() => setAncla(null)}
        estilo={{ right: innerWidth - ancla.right, bottom: innerHeight - ancla.top + 8 }} />}
    </>
  )
}
