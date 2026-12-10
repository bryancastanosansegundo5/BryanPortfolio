/** Caja de escritura: Enter (o Ctrl+Enter) envía; si el agente está trabajando, pone el mensaje en cola.  Shift+Enter salta de línea, «/» abre comandos y skills. */
import { useEffect, useRef, useState } from 'react'
import type { AgenteId, ComandoCLI, ImagenAdjunta, Skill } from '@shared/tipos'
import { sugerir, type AccionApp, type Sugerencia } from '../comandos'
import { MenuOpciones, type Opcion } from './MenuOpciones'
import { EVENTO_CITAR, type DetalleCita } from './CitarSeleccion'
import { Icono } from './Icono'
import { ImagenAmpliable } from './ImagenAmpliable'

export interface ColaItem { id: string; texto: string; imagenes: ImagenAdjunta[] }

interface Props {
  enCurso: boolean
  deshabilitado?: string
  accesoTotal: boolean
  plan: boolean
  alCambiarPlan: (p: boolean) => void
  alCambiarAcceso: (v: boolean) => void
  alEnviar: (texto: string, imagenes: ImagenAdjunta[]) => void
  alParar: () => void
  /** Mensajes en espera de este chat (se envían al acabar el turno). */
  cola: ColaItem[]
  alEncolar: (texto: string, imagenes: ImagenAdjunta[]) => void
  alQuitarDeCola: (id: string) => void
  alEnviarYa: (id: string) => void
  /** «Apagar el PC al terminar»: solo se ofrece mientras hay trabajo en marcha. */
  apagar: { activo: boolean; alternar: () => void }
  /** Interruptores extra del menú «+» (se suman a Plan, Acceso y Apagar). */
  opciones?: Opcion[]
  placeholder: string
  agente: AgenteId
  skills: Skill[]
  comandos: ComandoCLI[]
  alApp: (accion: AccionApp) => void
  /** Texto a poner en la caja; `n` cambia en cada petición. */
  insertar?: { texto: string; n: number; imagen?: ImagenAdjunta }
  /** Intro inserta un salto de línea y Ctrl+Intro envía. */
  introSalto?: boolean
  children?: React.ReactNode
}

export function Compositor({ enCurso, deshabilitado, accesoTotal, plan, alCambiarPlan, alCambiarAcceso, alEnviar, alParar, cola, alEncolar, alQuitarDeCola, alEnviarYa, apagar, opciones = [], placeholder, agente, skills, comandos, alApp, insertar, introSalto, children }: Props) {
  const [texto, setTexto] = useState('')
  const area = useRef<HTMLTextAreaElement>(null)
  const [sel, setSel] = useState(0)
  const [imagenes, setImagenes] = useState<ImagenAdjunta[]>([])
  const sugerencias = sugerir(texto, agente, skills, comandos)
  useEffect(() => setSel(0), [texto])
  // «Citar» de un mensaje: queda como ficha sobre el cuadro; la respuesta escrita en el cuadro de cita pasa al texto.
  const [cita, setCita] = useState<{ texto: string; respuesta: boolean } | null>(null)
  useEffect(() => {
    const citar = (e: Event) => {
      const d = (e as CustomEvent<DetalleCita>).detail
      setCita({ texto: d.texto, respuesta: !!d.respuesta })
      if (d.respuesta) setTexto((t) => `${t.trim() ? t.trimEnd() + '\n\n' : ''}${d.respuesta}`)
      setTimeout(() => { const a = area.current; if (a) (a.focus(), a.setSelectionRange(a.value.length, a.value.length)) }, 0)
    }
    window.addEventListener(EVENTO_CITAR, citar)
    return () => window.removeEventListener(EVENTO_CITAR, citar)
  }, [])
  useEffect(() => {
    if (!insertar) return
    setTexto(insertar.texto)
    if (insertar.imagen) setImagenes((l) => [...l, insertar.imagen!])
    area.current?.focus()
  }, [insertar])

  useEffect(() => {
    const a = area.current
    if (!a) return
    a.style.height = 'auto'
    a.style.height = Math.min(a.scrollHeight, 260) + 'px'
  }, [texto])

  useEffect(() => area.current?.focus(), [placeholder])

  const enviar = (t = texto) => {
    if ((!t.trim() && !imagenes.length && !cita) || deshabilitado) return
    const citado = cita ? `${cita.texto.split('\n').map((l) => `> ${l}`).join('\n')}\n\n` : ''
    ;(enCurso ? alEncolar : alEnviar)((citado + t).trim(), imagenes)
    setCita(null)
    setTexto('')
    setImagenes([])
  }

  // Pegar (Ctrl+V) una imagen la adjunta al mensaje; el texto se pega como siempre.
  const pegar = (e: React.ClipboardEvent) => {
    const ficheros = [...e.clipboardData.files].filter((f) => f.type.startsWith('image/'))
    if (!ficheros.length) return
    e.preventDefault()
    for (const f of ficheros) {
      const lector = new FileReader()
      lector.onload = () => setImagenes((l) => [...l, { tipo: f.type, datos: String(lector.result).split(',')[1] }])
      lector.readAsDataURL(f)
    }
  }

  // Comandos de la app se ejecutan, los del agente se envían y las skills se insertan para añadir la petición.
  const elegir = (s: Sugerencia) => {
    if (s.app) return (setTexto(''), alApp(s.app))
    if (s.argumento) return (setTexto(s.texto), area.current?.focus())
    enviar(s.texto)
  }

  return (
    <div className="compositor">
      {sugerencias.length > 0 && (
        <ul className="sugerencias" role="listbox">
          {sugerencias.map((s, i) => (
            <li key={s.origen + ':' + s.nombre} role="option" aria-selected={i === sel} className={i === sel ? 'sel' : ''}
              onMouseEnter={() => setSel(i)} onMouseDown={(e) => (e.preventDefault(), elegir(s))}>
              <b>{s.origen === 'skill' ? '$' : '/'}{s.nombre}</b>{s.argumento && <i>{s.argumento}</i>}<span>{s.descripcion}</span>{s.origen !== 'cli' && <em>{s.origen === 'app' ? 'CheckAgent' : 'skill'}</em>}
            </li>
          ))}
        </ul>
      )}
      {cola.length > 0 && (
        <ul className="cola" aria-label="Mensajes en cola">
          {cola.map((c) => (
            <li key={c.id}>
              <Icono nombre="reloj" tam={12} />
              <span title={c.texto}>{c.texto || 'Imagen'}</span>
              <button onClick={() => alEnviarYa(c.id)} title="Detener lo actual y enviar este ahora">Enviar ahora</button>
              <button className="quitar" onClick={() => alQuitarDeCola(c.id)} title="Quitar de la cola">×</button>
            </li>
          ))}
        </ul>
      )}
      {cita && (
        <span className="chip-cita"><Icono nombre="enlace" tam={12} /><i title={cita.texto}>“{cita.texto.length > 90 ? cita.texto.slice(0, 90) + '…' : cita.texto}”</i>
          {cita.respuesta && <b>Con respuesta</b>}
          <button onClick={() => setCita(null)} title="Quitar cita" aria-label="Quitar cita">×</button></span>
      )}
      {imagenes.length > 0 && (
        <div className="adjuntos">
          {imagenes.map((i, k) => (
            <span key={k} className="adjunto">
              <ImagenAmpliable src={`data:${i.tipo};base64,${i.datos}`} />
              <button title="Quitar" onClick={() => setImagenes((l) => l.filter((_, j) => j !== k))}>×</button>
            </span>
          ))}
        </div>
      )}
      <textarea ref={area} rows={1} onPaste={pegar} value={texto} placeholder={deshabilitado ?? placeholder} disabled={!!deshabilitado}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          if (sugerencias.length) {
            const n = sugerencias.length
            if (e.key === 'ArrowDown') return (e.preventDefault(), setSel((sel + 1) % n))
            if (e.key === 'ArrowUp') return (e.preventDefault(), setSel((sel - 1 + n) % n))
            if (e.key === 'Escape') return (e.preventDefault(), setTexto(''))
            if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Tab') return (e.preventDefault(), elegir(sugerencias[sel]))
          }
          if (e.key === 'Enter' && !e.shiftKey && (!introSalto || e.ctrlKey)) (e.preventDefault(), enviar())
        }} />
      <div className="barra">
        {children}
        <MenuOpciones opciones={[
          ...opciones,
          { id: 'plan', icono: 'editar', titulo: plan ? 'Plan: sí' : 'Plan', detalle: 'Analiza y propone un plan sin editar ni ejecutar', activo: plan, alPulsar: () => alCambiarPlan(!plan) },
          { id: 'acceso', icono: 'escudo', titulo: accesoTotal && !plan ? 'Acceso completo' : 'Acceso limitado', detalle: plan ? 'No aplica en modo Plan' : 'Edita y ejecuta sin pedir permiso', activo: accesoTotal && !plan, deshabilitado: plan, alPulsar: () => alCambiarAcceso(!accesoTotal) },
          { id: 'apagar', icono: 'power', titulo: apagar.activo ? 'Se apagará al terminar' : 'Apagar al terminar', detalle: enCurso || apagar.activo ? 'Apaga el PC al acabar todo (60 s para cancelar)' : 'Disponible mientras el agente trabaja', activo: apagar.activo, deshabilitado: !enCurso && !apagar.activo, alPulsar: apagar.alternar }
        ]} />
        <span className="hueco" />
        <button className="accion dictar" onClick={() => (area.current?.focus(), void window.api.dictar())} title="Dictar (dictado de Windows)"><Icono nombre="microfono" /></button>
        {enCurso
          ? <>
              {(texto.trim() || imagenes.length > 0) && <button className="accion" onClick={() => enviar()} title="Poner en cola (Enter o Ctrl+Enter)"><Icono nombre="enviar" /></button>}
              <button className="accion parar" onClick={alParar} title="Detener"><Icono nombre="parar" /></button>
            </>
          : <button className="accion" onClick={() => enviar()} disabled={(!texto.trim() && !imagenes.length) || !!deshabilitado} title="Enviar (Enter)"><Icono nombre="enviar" /></button>}
      </div>
    </div>
  )
}
