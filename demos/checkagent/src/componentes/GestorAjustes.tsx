/** Modal «Ajustes»: general, notificaciones y conversación, con enlaces a los demás gestores. */
import { useEffect, useState } from 'react'
import type { Ajustes } from '@shared/tipos'
import { comboDe } from '../atajos'
import { Modal } from './Dialogo'
import { Icono } from './Icono'

export type Vista = 'normal' | 'enfoque' | 'pensamiento' | 'detallada'

interface Props {
  ajustes: Ajustes
  alAjustes: (a: Ajustes) => void
  introSalto: boolean
  alIntro: (b: boolean) => void
  vista: Vista
  alVista: (v: Vista) => void
  estilo: string
  alEstilo: (s: string) => void
  alAbrir: (g: 'atajos' | 'tareas' | 'extensiones') => void
  alCerrar: () => void
}

const VISTAS: [Vista, string, string][] = [
  ['normal', 'Normal', 'Respuestas y herramientas resumidas.'],
  ['enfoque', 'Enfoque', 'Solo lo que dice el agente, sin herramientas.'],
  ['pensamiento', 'Pensamiento', 'Añade el razonamiento del agente.'],
  ['detallada', 'Detallada', 'Todo, con la salida completa de cada herramienta.']
]

function Fila({ titulo, detalle, children }: { titulo: string; detalle?: string; children: React.ReactNode }) {
  return (
    <div className="ajuste-fila">
      <div><strong>{titulo}</strong>{detalle && <small>{detalle}</small>}</div>
      {children}
    </div>
  )
}

function Interruptor({ valor, alCambiar, etiqueta }: { valor: boolean; alCambiar: (b: boolean) => void; etiqueta: string }) {
  return <button role="switch" aria-checked={valor} aria-label={etiqueta} className={`toggle ${valor ? 'on' : ''}`} onClick={() => alCambiar(!valor)} />
}

export function GestorAjustes({ ajustes, alAjustes, introSalto, alIntro, vista, alVista, estilo, alEstilo, alAbrir, alCerrar }: Props) {
  const [estilos, setEstilos] = useState<string[]>([])
  useEffect(() => void window.api.estilosSalida().then(setEstilos), [])
  const poner = <K extends keyof Ajustes>(k: K) => (v: Ajustes[K]) => alAjustes({ ...ajustes, [k]: v })

  // Graba una combinación con modificador en formato acelerador de Electron.
  const grabar = (e: React.KeyboardEvent) => {
    if (e.key === 'Tab') return
    e.preventDefault()
    if (e.key === 'Escape') return (e.currentTarget as HTMLElement).blur()
    const combo = comboDe(e.nativeEvent)
    if (combo && combo.includes('+')) poner('atajoGlobal')(combo)
  }

  return (
    <Modal titulo="Ajustes" clase="gestor ajustes" alCerrar={alCerrar}>
      <div className="ajustes-cuerpo">
        <h4>General</h4>
        <Fila titulo="Iniciar con Windows"><Interruptor etiqueta="Iniciar con Windows" valor={ajustes.iniciarConWindows} alCambiar={poner('iniciarConWindows')} /></Fila>
        <Fila titulo="Mantener el equipo activo" detalle="Evita que Windows se suspenda mientras un agente trabaja.">
          <Interruptor etiqueta="Mantener el equipo activo" valor={ajustes.mantenerActivo} alCambiar={poner('mantenerActivo')} />
        </Fila>
        <Fila titulo="Entrada rápida global" detalle="Abre CheckAgent desde cualquier sitio.">
          <span className="atajo-global">
            <input readOnly aria-label="Atajo de entrada rápida global" placeholder="Pulsa la combinación…" value={ajustes.atajoGlobal} onKeyDown={grabar} />
            <button disabled={!ajustes.atajoGlobal} onClick={() => poner('atajoGlobal')('')}>Quitar</button>
          </span>
        </Fila>

        <h4>Notificaciones</h4>
        <Fila titulo="Avisar al terminar una respuesta"><Interruptor etiqueta="Avisar al terminar" valor={ajustes.avisarFin} alCambiar={poner('avisarFin')} /></Fila>
        <Fila titulo="Avisar cuando se pide permiso"><Interruptor etiqueta="Avisar de permisos" valor={ajustes.avisarPermiso} alCambiar={poner('avisarPermiso')} /></Fila>
        <Fila titulo="Avisar de tareas programadas"><Interruptor etiqueta="Avisar de tareas" valor={ajustes.avisarTareas} alCambiar={poner('avisarTareas')} /></Fila>

        <h4>Conversación</h4>
        <Fila titulo="Tecla Intro">
          <select aria-label="Tecla Intro" value={introSalto ? 'salto' : 'envia'} onChange={(e) => alIntro(e.target.value === 'salto')}>
            <option value="envia">Intro envía</option>
            <option value="salto">Intro inserta salto de línea y Ctrl+Intro envía</option>
          </select>
        </Fila>
        <Fila titulo="Vista de la transcripción" detalle={VISTAS.find(([v]) => v === vista)?.[2]}>
          <select aria-label="Vista de la transcripción" value={vista} onChange={(e) => alVista(e.target.value as Vista)}>
            {VISTAS.map(([v, nombre]) => <option key={v} value={v}>{nombre}</option>)}
          </select>
        </Fila>
        <Fila titulo="Estilo de salida de Claude">
          <select aria-label="Estilo de salida de Claude" value={estilo} onChange={(e) => alEstilo(e.target.value)}>
            <option value="">Predeterminado</option>
            {estilos.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Fila>

        <h4>Más</h4>
        <div className="ajustes-enlaces">
          <button onClick={() => alAbrir('atajos')}>Atajos de teclado… <Icono nombre="flecha" tam={14} /></button>
          <button onClick={() => alAbrir('tareas')}>Tareas programadas… <Icono nombre="flecha" tam={14} /></button>
          <button onClick={() => alAbrir('extensiones')}>Conectores y skills… <Icono nombre="flecha" tam={14} /></button>
        </div>
        <p className="nota">CheckAgent v{__VERSION__}</p>
      </div>
    </Modal>
  )
}
