/**
 * Panel del chat secundario, acoplado a la derecha: pestañas de hilos abiertos, historial (retomar o borrar) y compositor de pregunta rápida.
 * Cada hilo usa el agente, modelo y carpeta del chat de origen, en modo Plan (solo lee).
 */
import { useEffect, useRef, useState } from 'react'
import { aHtml } from '../markdown'
import type { usarLaterales } from '../usarLaterales'
import { Icono } from './Icono'

export const EVENTO_LATERAL = 'checkagent:lateral'
type Estado = ReturnType<typeof usarLaterales>

function Pensando({ desde }: { desde: number }) {
  const [, forzar] = useState(0)
  useEffect(() => { const t = setInterval(() => forzar((n) => n + 1), 1000); return () => clearInterval(t) }, [])
  return <div className="pensando cl-pensando"><span /><span /><span /><em>{Math.max(0, Math.floor((Date.now() - desde) / 1000))} s</em></div>
}

const recorte = (t: string, n = 200) => (t.length > n ? t.slice(0, n) + '…' : t)

export function PanelLateral({ est, alCerrar }: { est: Estado; alCerrar: () => void }) {
  const [menu, setMenu] = useState(false)
  const [texto, setTexto] = useState('')
  const fin = useRef<HTMLDivElement>(null)
  const activa = est.pestanas.find((p) => p.id === est.activa)
  const enCurso = !!activa && activa.id in est.trabajando

  useEffect(() => { fin.current?.scrollIntoView({ block: 'end' }) }, [activa?.turnos, enCurso])
  useEffect(() => { setTexto('') }, [est.activa])

  const enviar = () => {
    if (!activa || !texto.trim() || enCurso) return
    est.enviar(activa.id, texto)
    setTexto('')
  }

  return (
    <aside className="panel-lateral" aria-label="Chat secundario">
      <header className="pl-pestanas">
        <div className="pl-lista" role="tablist">
          {est.pestanas.map((p) => (
            <span key={p.id} role="tab" aria-selected={p.id === est.activa} className={p.id === est.activa ? 'sel' : ''} onClick={() => est.seleccionar(p.id)} title={p.titulo}>
              <b>{p.titulo}</b>
              <button onClick={(e) => (e.stopPropagation(), est.cerrar(p.id))} title="Cerrar pestaña" aria-label={`Cerrar ${p.titulo}`}>×</button>
            </span>
          ))}
        </div>
        <span className="pl-acciones">
          <button onClick={() => setMenu(!menu)} title="Historial de chats laterales" aria-label="Historial" aria-expanded={menu}><Icono nombre="plegar" tam={13} /></button>
          {activa && <button onClick={() => est.crear({ padre: activa.padre, agente: activa.agente, modelo: activa.modelo, cwd: activa.cwd, contexto: activa.contexto })} title="Nuevo chat lateral" aria-label="Nuevo chat lateral"><Icono nombre="mas" tam={13} /></button>}
          <button onClick={alCerrar} title="Ocultar panel" aria-label="Ocultar panel">×</button>
        </span>
        {menu && (
          <div className="pl-historial">
            {est.historial.length === 0 && <p>Sin chats laterales en este chat.</p>}
            {est.historial.map((h) => (
              <div key={h.id} className={h.id === est.activa ? 'sel' : ''}>
                <button className="abrir" onClick={() => (est.abrir(h.id), setMenu(false))}>
                  <b>{h.titulo}</b><span>{new Date(h.fecha).toLocaleString('es', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} · {h.turnos.length} mensajes</span>
                </button>
                <button className="borrar" onClick={() => est.eliminar(h.id)} title="Eliminar este chat lateral" aria-label={`Eliminar ${h.titulo}`}><Icono nombre="papelera" tam={13} /></button>
              </div>
            ))}
          </div>
        )}
      </header>

      <div className="cl-turnos">
        {!activa || (activa.turnos.length === 0 && !enCurso)
          ? <p className="cl-vacio">Aún no hay mensajes</p>
          : activa.turnos.map((t, i) => t.rol === 'usuario'
            ? <div key={i} className="cl-usuario">{t.cita && <blockquote><small>Fragmento</small>{recorte(t.cita)}</blockquote>}<p>{t.texto}</p></div>
            : <div key={i} className="md" dangerouslySetInnerHTML={{ __html: aHtml(t.texto) }} />)}
        {activa && enCurso && activa.turnos.at(-1)?.rol !== 'agente' && <Pensando desde={est.trabajando[activa.id]} />}
        {activa && est.errores[activa.id] && <div className="aviso-error" role="alert">{est.errores[activa.id]}</div>}
        <div ref={fin} />
      </div>

      <footer className="pl-compositor">
        {activa?.cita && (
          <span className="chip-cita"><Icono nombre="enlace" tam={12} /><b>Fragmento</b><i title={activa.cita}>{recorte(activa.cita, 80)}</i>
            <button onClick={() => est.quitarCita(activa.id)} title="Quitar fragmento" aria-label="Quitar fragmento">×</button></span>
        )}
        <div>
          <textarea rows={1} value={texto} disabled={!activa} placeholder="Haz una pregunta rápida" autoFocus onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) (e.preventDefault(), enviar()) }} />
          {enCurso && activa
            ? <button className="accion" onClick={() => est.parar(activa.id)} title="Detener"><Icono nombre="parar" /></button>
            : <button className="accion" onClick={enviar} disabled={!activa || !texto.trim()} title="Enviar (Enter)"><Icono nombre="enviar" /></button>}
        </div>
      </footer>
    </aside>
  )
}
