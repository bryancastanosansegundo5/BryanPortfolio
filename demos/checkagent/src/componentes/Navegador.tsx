/** Navegador integrado: uno global y uno por proyecto (cada uno con sus cookies). Se puede adjuntar lo que se ve al chat. */
import { useEffect, useRef, useState } from 'react'
import type { ImagenAdjunta } from '@shared/tipos'
import { usarPreferencia } from '../preferencia'
import { Icono } from './Icono'

export type AmbitoNav = 'global' | 'proyecto'
const INICIO = 'https://duckduckgo.com'
const MAX_TEXTO = 6000

/** Elemento <webview> de Electron (solo lo que se usa). */
interface Vista extends HTMLElement {
  src: string
  loadURL: (u: string) => Promise<void>
  goBack: () => void
  goForward: () => void
  reload: () => void
  canGoBack: () => boolean
  canGoForward: () => boolean
  getURL: () => string
  getTitle: () => string
  getWebContentsId: () => number
  executeJavaScript: (c: string) => Promise<string>
}

const hash = (t: string) => [...t].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7).toString(16)
const aUrl = (t: string) => {
  const s = t.trim()
  if (/^https?:\/\//i.test(s)) return s
  if (/^(localhost|\d+\.\d+\.\d+\.\d+)(:\d+)?(\/|$)/i.test(s)) return 'http://' + s
  return /^[^\s]+\.[a-z]{2,}(\/|$|:)/i.test(s) ? 'https://' + s : `${INICIO}/?q=${encodeURIComponent(s)}`
}

interface Props {
  inicial: AmbitoNav
  /** Carpeta del proyecto (vacío = sin proyecto). */
  proyecto: string
  nombreProyecto: string
  alAdjuntar: (texto: string, imagen?: ImagenAdjunta) => void
  alCerrar: () => void
}

export function Navegador({ inicial, proyecto, nombreProyecto, alAdjuntar, alCerrar }: Props) {
  const [ambito, setAmbito] = useState<AmbitoNav>(inicial === 'proyecto' && !proyecto ? 'global' : inicial)
  const [urls, setUrls] = usarPreferencia<Record<string, string>>('navUrls', {})
  const clave = ambito === 'global' ? 'global' : proyecto
  const sitio = useRef<HTMLDivElement>(null)
  const vista = useRef<Vista | undefined>(undefined)
  const [direccion, setDireccion] = useState(urls[clave] ?? INICIO)
  const [pila, setPila] = useState({ atras: false, adelante: false })
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    setDireccion(urls[clave] ?? INICIO)
    const v = document.createElement('webview') as Vista
    v.setAttribute('partition', 'persist:nav-' + (ambito === 'global' ? 'global' : hash(proyecto)))
    v.setAttribute('src', urls[clave] ?? INICIO)
    v.className = 'vista-web'
    const sincronizar = () => {
      const u = v.getURL()
      setDireccion(u)
      setUrls((p) => ({ ...p, [clave]: u }))
      setPila({ atras: v.canGoBack(), adelante: v.canGoForward() })
    }
    v.addEventListener('did-navigate', sincronizar)
    v.addEventListener('did-navigate-in-page', sincronizar)
    sitio.current?.replaceChildren(v)
    vista.current = v
    return () => v.remove()
  }, [clave])

  const ir = (t: string) => void vista.current?.loadURL(aUrl(t)).catch(() => undefined)

  // Texto seleccionado (o, si no hay, el visible) + captura, para hablar de ello con el agente.
  const adjuntar = async () => {
    const v = vista.current
    if (!v) return
    try {
      const sel = await v.executeJavaScript('String(getSelection())')
      const cuerpo = sel.trim() || await v.executeJavaScript('document.body.innerText')
      const recorte = cuerpo.replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_TEXTO)
      const datos = await window.api.capturarVista(v.getWebContentsId())
      alAdjuntar(`Estoy viendo esta página en el navegador de CheckAgent.\nURL: ${v.getURL()}\nTítulo: ${v.getTitle()}\n${sel.trim() ? 'Texto seleccionado' : 'Texto visible'}:\n${recorte}\n\n`, datos ? { tipo: 'image/jpeg', datos } : undefined)
      setAviso('Adjuntado al mensaje')
      setTimeout(() => setAviso(''), 2500)
    } catch {
      setAviso('La página aún no está lista')
    }
  }

  return (
    <aside className="navegador">
      <div className="nav-pestanas">
        <button className={ambito === 'global' ? 'sel' : ''} onClick={() => setAmbito('global')}><Icono nombre="globo" tam={13} /> Global</button>
        <button className={ambito === 'proyecto' ? 'sel' : ''} disabled={!proyecto} onClick={() => setAmbito('proyecto')} title={proyecto || 'Abre un chat o elige un proyecto'}><Icono nombre="carpeta" tam={13} /> {nombreProyecto || 'Proyecto'}</button>
        <button onClick={alCerrar} title="Cerrar navegador">×</button>
      </div>
      <form className="nav-barra" onSubmit={(e) => (e.preventDefault(), ir(direccion))}>
        <button type="button" disabled={!pila.atras} onClick={() => vista.current?.goBack()} title="Atrás"><span className="giro"><Icono nombre="flecha" tam={14} /></span></button>
        <button type="button" disabled={!pila.adelante} onClick={() => vista.current?.goForward()} title="Adelante"><Icono nombre="flecha" tam={14} /></button>
        <button type="button" onClick={() => vista.current?.reload()} title="Recargar"><Icono nombre="recargar" tam={14} /></button>
        <input value={direccion} onChange={(e) => setDireccion(e.target.value)} onFocus={(e) => e.target.select()} spellCheck={false} placeholder="Dirección o búsqueda" />
        <button type="button" className="adjuntar" onClick={() => void adjuntar()} title="Adjuntar al mensaje el texto (o la selección) y una captura de lo que se ve"><Icono nombre="burbuja" tam={14} /> Al chat</button>
      </form>
      {aviso && <div className="nav-aviso">{aviso}</div>}
      <div className="nav-sitio" ref={sitio} />
    </aside>
  )
}
