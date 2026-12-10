/** Consola de git del proyecto en ventana modal: escribes `status`, `add -A`, `commit -m "..."`… (con o sin el prefijo `git`). */
import { useEffect, useRef, useState } from 'react'
import { Modal } from './Dialogo'

interface Linea { tipo: string; texto: string }

/** Colorea la salida de git como en una terminal: pendiente = rojo, preparado = verde, diff +/- y cabeceras. */
function colorear(salida: string, error: boolean): Linea[] {
  let seccion = ''
  return salida.split('\n').map((texto) => {
    if (/^Changes to be committed/.test(texto)) seccion = 'add'
    else if (/^(Changes not staged|Untracked files|Unmerged paths)/.test(texto)) seccion = 'del'
    else if (/^\S/.test(texto)) seccion = ''
    let tipo = error ? 'error' : 'ok'
    if (/^\+(?!\+\+)/.test(texto)) tipo = 'add'
    else if (/^-(?!--)/.test(texto)) tipo = 'del'
    else if (/^@@/.test(texto)) tipo = 'hunk'
    else if (/^(diff --git|index |\+\+\+|---)/.test(texto)) tipo = 'rama'
    else if (/^	/.test(texto) && seccion) tipo = seccion
    else if (/^\s+\S.*\|\s+\d+/.test(texto)) tipo = 'ok'
    else if (/^[0-9a-f]{7,40} /.test(texto)) tipo = 'rama'
    return { tipo, texto }
  })
}
const ATAJOS = ['status', 'add -A', 'diff --stat', 'log --oneline -10', 'pull', 'push']

export function ConsolaGit({ cwd, rama, alCambio, alCerrar }: { cwd: string; rama: string | null; alCambio: () => void; alCerrar: () => void }) {
  const [lineas, setLineas] = useState<Linea[]>([])
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const historial = useRef<string[]>([])
  const posicion = useRef(-1)
  const fin = useRef<HTMLDivElement>(null)
  const entrada = useRef<HTMLInputElement>(null)

  const ejecutar = async (orden: string) => {
    const linea = orden.trim()
    if (!linea || ocupado) return
    historial.current.unshift(linea)
    posicion.current = -1
    setTexto('')
    if (/^(clear|cls)$/i.test(linea)) return setLineas([])
    setLineas((l) => [...l, { tipo: 'cmd', texto: linea }])
    setOcupado(true)
    const r = await window.api.git(cwd, linea).catch((e) => ({ salida: String(e.message ?? e), codigo: 1 }))
    setLineas((l) => [...l, ...(r.salida ? colorear(r.salida, !!r.codigo) : [])])
    setOcupado(false)
    alCambio()
  }

  useEffect(() => { void ejecutar('status') }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { fin.current?.scrollIntoView({ block: 'end' }) }, [lineas, ocupado])
  useEffect(() => { if (!ocupado) entrada.current?.focus() }, [ocupado])

  const historia = (paso: 1 | -1) => {
    const h = historial.current
    posicion.current = Math.max(-1, Math.min(h.length - 1, posicion.current + paso))
    setTexto(posicion.current < 0 ? '' : h[posicion.current])
  }

  return (
    <Modal titulo="Consola de git" alCerrar={alCerrar} clase="consola-git">
      <small className="nota" title={cwd}>{cwd}{rama && <> · <b>{rama}</b></>}</small>
      <div className="consola-salida" onClick={() => entrada.current?.focus()}>
        {lineas.map((l, i) => <pre key={i} className={`consola-linea ${l.tipo}`}>{l.tipo === 'cmd' ? `$ git ${l.texto}` : l.texto}</pre>)}
        {ocupado && <pre className="consola-linea ok">Ejecutando…</pre>}
        <div ref={fin} />
      </div>
      <div className="consola-atajos">
        {ATAJOS.map((a) => <button key={a} disabled={ocupado} onClick={() => void ejecutar(a)}>{a}</button>)}
        <button disabled={ocupado} onClick={() => setLineas([])}>limpiar</button>
      </div>
      <label className="consola-entrada">
        <span>$ git</span>
        <input ref={entrada} value={texto} spellCheck={false} autoFocus placeholder='commit -m "mensaje"' disabled={ocupado}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void ejecutar(texto)
            else if (e.key === 'ArrowUp') (e.preventDefault(), historia(1))
            else if (e.key === 'ArrowDown') (e.preventDefault(), historia(-1))
          }} />
      </label>
    </Modal>
  )
}
