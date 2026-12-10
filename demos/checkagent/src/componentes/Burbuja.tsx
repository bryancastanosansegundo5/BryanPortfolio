/** Un mensaje: texto en markdown y llamadas a herramientas plegables. */
import { memo, useState } from 'react'
import type { Bloque, Mensaje } from '@shared/tipos'
import { aHtml } from '../markdown'
import { Icono, Marca, type NombreIcono } from './Icono'
import { ImagenAmpliable } from './ImagenAmpliable'
import type { Vista } from './GestorAjustes'

type Herramienta = Extract<Bloque, { tipo: 'herramienta' }>

function iconoDe(nombre: string): NombreIcono {
  if (/bash|comando|shell|exec|powershell/i.test(nombre)) return 'terminal'
  if (/edit|write|editar/i.test(nombre)) return 'editar'
  return 'herramienta'
}

/** `vivo`: el turno sigue en marcha. Un paso sin resultado en un turno ya terminado (interrumpido) no se queda «en curso». */
function Paso({ h, abierto: inicial, vivo }: { h: Herramienta; abierto: boolean; vivo: boolean }) {
  const [abierto, setAbierto] = useState(inicial)
  const estado = h.salida === undefined ? (vivo ? 'en-curso' : 'hecho') : h.error ? 'fallo' : 'hecho'
  return (
    <div className={`paso ${estado} ${abierto ? 'abierto' : ''}`}>
      <button onClick={() => setAbierto(!abierto)} aria-expanded={abierto}>
        <Icono nombre={iconoDe(h.nombre)} tam={13} />
        <b>{h.nombre}</b>
        <code>{h.detalle.split('\n')[0]}</code>
        <Icono nombre="flecha" tam={12} />
      </button>
      {abierto && (
        <div className="paso-cuerpo">
          {h.detalle && <pre className="entrada">{h.detalle}</pre>}
          {h.salida && <pre>{h.salida}</pre>}
        </div>
      )}
    </div>
  )
}

/** Agrupa herramientas consecutivas para que el texto respire. */
function tramos(bloques: Bloque[]): (Bloque | Herramienta[])[] {
  const salida: (Bloque | Herramienta[])[] = []
  for (const b of bloques) {
    const ultimo = salida.at(-1)
    if (b.tipo === 'herramienta' && Array.isArray(ultimo)) ultimo.push(b)
    else salida.push(b.tipo === 'herramienta' ? [b] : b)
  }
  return salida
}

function resumen(pasos: Herramienta[]): string {
  const n = pasos.length
  if (pasos.every((h) => iconoDe(h.nombre) === 'terminal')) return `${n} ${n === 1 ? 'comando' : 'comandos'}`
  return `${n} ${n === 1 ? 'acción' : 'acciones'}`
}

/** Herramientas consecutivas comprimidas en una línea; al pinchar se despliegan. */
function Grupo({ pasos, abierto: inicial, vivo }: { pasos: Herramienta[]; abierto: boolean; vivo: boolean }) {
  const [abierto, setAbierto] = useState(inicial)
  const enCurso = vivo && pasos.some((h) => h.salida === undefined)
  return (
    <div className={`pasos ${abierto ? 'abierto' : ''}`}>
      <button className={`pasos-resumen ${enCurso ? 'en-curso' : ''}`} onClick={() => setAbierto(!abierto)} aria-expanded={abierto}>
        <span>{enCurso ? 'Ejecutando' : 'Ejecutó'} {resumen(pasos)}</span>
        <Icono nombre="flecha" tam={12} />
      </button>
      {abierto && pasos.map((h) => <Paso key={h.ref} h={h} abierto={inicial} vivo={vivo} />)}
    </div>
  )
}

/** Copiar o editar un bloque de código (editar = hacerlo escribible para añadir o cambiar algo antes de copiar). */
function accionCodigo(e: React.MouseEvent<HTMLElement>) {
  const boton = (e.target as HTMLElement).closest<HTMLElement>('button[data-accion]')
  const codigo = boton?.closest('pre')?.querySelector('code')
  if (!boton || !codigo) return
  if (boton.dataset.accion === 'copiar') void navigator.clipboard.writeText(codigo.innerText).catch(() => undefined)
  else {
    const editable = codigo.contentEditable !== 'true'
    codigo.contentEditable = String(editable)
    boton.classList.toggle('activa', editable)
    if (editable) codigo.focus()
  }
}

const textoDe = (m: Mensaje) => m.bloques.flatMap((b) => (b.tipo === 'texto' ? [b.texto] : [])).join('\n\n')

function haceCuanto(fecha?: number): string {
  if (!fecha) return ''
  const min = Math.floor((Date.now() - fecha) / 60000)
  if (min < 1) return 'Ahora'
  if (min < 60) return `Hace ${min} ${min === 1 ? 'minuto' : 'minutos'}`
  const h = Math.floor(min / 60)
  if (h < 24) return `Hace ${h} ${h === 1 ? 'hora' : 'horas'}`
  const d = Math.floor(h / 24)
  return `Hace ${d} ${d === 1 ? 'día' : 'días'}`
}

/** Hora del mensaje y acciones al pasar el ratón: copiar y, en los del usuario, editar. */
function Acciones({ mensaje, alEditar }: { mensaje: Mensaje; alEditar?: () => void }) {
  const [copiado, setCopiado] = useState(false)
  const copiar = () => navigator.clipboard.writeText(textoDe(mensaje)).then(() => (setCopiado(true), setTimeout(() => setCopiado(false), 1500))).catch(() => undefined)
  return (
    <div className="acciones-mensaje">
      <small title={mensaje.fecha ? new Date(mensaje.fecha).toLocaleString() : ''}>{haceCuanto(mensaje.fecha)}</small>
      {alEditar && <button onClick={alEditar} title="Editar mensaje"><Icono nombre="editar" tam={13} /></button>}
      <button onClick={copiar} title="Copiar" aria-label="Copiar" aria-live="polite">{copiado ? '✓' : <Icono nombre="copiar" tam={13} />}</button>
    </div>
  )
}

function Edicion({ inicial, alEnviar, alCancelar }: { inicial: string; alEnviar: (t: string) => void; alCancelar: () => void }) {
  const [texto, setTexto] = useState(inicial)
  return (
    <div className="edicion-mensaje">
      <textarea value={texto} autoFocus rows={Math.min(12, texto.split('\n').length + 1)} onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') alCancelar()
          if (e.key === 'Enter' && !e.shiftKey && texto.trim()) (e.preventDefault(), alEnviar(texto.trim()))
        }} />
      <div><button onClick={alCancelar}>Cancelar</button><button className="primario" disabled={!texto.trim()} onClick={() => alEnviar(texto.trim())}>Enviar</button></div>
    </div>
  )
}

export const Burbuja = memo(function Burbuja({ mensaje, agente, escribiendo, alEditar, vista = 'normal' }: { mensaje: Mensaje; agente: 'claude' | 'codex'; escribiendo?: boolean; alEditar?: (m: Mensaje, texto: string) => void; vista?: Vista }) {
  const [editando, setEditando] = useState(false)
  if (mensaje.rol === 'usuario') {
    return (
      <div className="mensaje usuario">
        {editando
          ? <Edicion inicial={textoDe(mensaje)} alCancelar={() => setEditando(false)} alEnviar={(t) => (setEditando(false), alEditar?.(mensaje, t))} />
          : <>
              {mensaje.bloques.map((b, i) => b.tipo === 'imagen'
                ? <ImagenAmpliable key={i} className="imagen-mensaje" src={b.src} />
                : b.tipo === 'texto' && <div key={i} className="globo">{b.texto}</div>)}
              {!escribiendo && <Acciones mensaje={mensaje} alEditar={alEditar && textoDe(mensaje) ? () => setEditando(true) : undefined} />}
            </>}
      </div>
    )
  }
  return (
    <div className="mensaje agente">
      <Marca agente={agente} tam={26} />
      <div className="cuerpo">
        {tramos(vista === 'pensamiento' || vista === 'detallada' ? mensaje.bloques : mensaje.bloques.filter((b) => b.tipo !== 'pensamiento')).map((t, i) => Array.isArray(t)
          ? vista !== 'enfoque' && <Grupo key={i} pasos={t} abierto={vista === 'detallada'} vivo={!!escribiendo} />
          : t.tipo === 'texto' ? <div key={i} className="md" onClick={accionCodigo} dangerouslySetInnerHTML={{ __html: aHtml(t.texto) }} />
          : t.tipo === 'pensamiento' && (vista === 'pensamiento' || vista === 'detallada') && <details key={i} className="pensamiento" open={vista === 'detallada'}><summary>Pensamiento</summary><div>{t.texto}</div></details>)}
        {escribiendo ? <span className="cursor" /> : textoDe(mensaje) && <Acciones mensaje={mensaje} />}
      </div>
    </div>
  )
})
