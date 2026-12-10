/** Diff de los archivos sin commitear en ventana modal, con el estilo de GitHub: lista de archivos a la izquierda, líneas con número a la derecha. */
import { useEffect, useMemo, useState } from 'react'
import type { PanelInfo } from '@shared/tipos'
import { Modal } from './Dialogo'
import { Icono } from './Icono'

type Archivo = NonNullable<PanelInfo['cambios']>['lista'][number]
interface Nodo { nombre: string; ruta: string; carpetas: Map<string, Nodo>; archivos: Archivo[] }

/** Árbol de carpetas a partir de rutas relativas (`a/b/c.vb`). */
function arbol(archivos: Archivo[]): Nodo {
  const raiz: Nodo = { nombre: '', ruta: '', carpetas: new Map(), archivos: [] }
  for (const a of archivos) {
    let nodo = raiz
    const partes = a.ruta.split('/')
    for (const p of partes.slice(0, -1)) {
      const ruta = nodo.ruta ? `${nodo.ruta}/${p}` : p
      if (!nodo.carpetas.has(p)) nodo.carpetas.set(p, { nombre: p, ruta, carpetas: new Map(), archivos: [] })
      nodo = nodo.carpetas.get(p)!
    }
    nodo.archivos.push(a)
  }
  return raiz
}
const contar = (n: Nodo): number => n.archivos.length + [...n.carpetas.values()].reduce((t, c) => t + contar(c), 0)

/** Carpetas primero, todo por orden alfabético, con sangría según la profundidad. */
function Rama({ nodo, nivel, actual, cerradas, alAlternar, alElegir }: { nodo: Nodo; nivel: number; actual: string; cerradas: Set<string>; alAlternar: (ruta: string) => void; alElegir: (ruta: string) => void }) {
  const carpetas = [...nodo.carpetas.values()].sort((a, b) => a.nombre.localeCompare(b.nombre))
  const archivos = [...nodo.archivos].sort((a, b) => a.ruta.localeCompare(b.ruta))
  return (
    <>
      {carpetas.map((c) => {
        const cerrada = cerradas.has(c.ruta)
        return (
          <div key={c.ruta} className={`arbol-carpeta ${cerrada ? 'cerrada' : ''}`}>
            <button className="arbol-fila" style={{ paddingLeft: 8 + nivel * 14 }} onClick={() => alAlternar(c.ruta)} title={c.ruta}>
              <span className="chev"><Icono nombre="plegar" tam={13} /></span>
              <Icono nombre="carpeta" tam={14} />
              <span className="arbol-nombre">{c.nombre}</span>
              <small>{contar(c)}</small>
            </button>
            {!cerrada && <div className="arbol-hijos" style={{ '--x': `${14 + nivel * 14}px` } as React.CSSProperties}><Rama nodo={c} nivel={nivel + 1} actual={actual} cerradas={cerradas} alAlternar={alAlternar} alElegir={alElegir} /></div>}
          </div>
        )
      })}
      {archivos.map((a) => (
        <button key={a.ruta} className={`arbol-fila arbol-archivo ${a.ruta === actual ? 'activo' : ''}`} style={{ paddingLeft: 8 + nivel * 14 + 20 }} onClick={() => alElegir(a.ruta)} title={a.ruta}>
          <i className={`op op-${a.nuevo ? 'crear' : 'editar'}`}>{a.nuevo ? 'A' : 'M'}</i>
          <span className="arbol-nombre">{a.ruta.split('/').pop()}</span>
          <small><b className="mas">+{a.anadidas}</b> <b className="menos">−{a.quitadas}</b></small>
        </button>
      ))}
    </>
  )
}

type Fila = { tipo: 'ctx' | 'add' | 'del' | 'hunk'; viejo?: number; nuevo?: number; texto: string }

/** Convierte el texto de `git diff` en filas; descarta la cabecera (diff --git, index, ---, +++). */
function analizar(diff: string): { filas: Fila[]; binario: boolean } {
  const filas: Fila[] = []
  let viejo = 0, nuevo = 0, enHunk = false
  for (const l of diff.split('\n')) {
    const h = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@(.*)$/.exec(l)
    if (h) { viejo = +h[1]; nuevo = +h[2]; enHunk = true; filas.push({ tipo: 'hunk', texto: l }); continue }
    if (l.startsWith('diff --git')) { enHunk = false; continue }
    if (!enHunk) continue
    if (l.startsWith('+')) filas.push({ tipo: 'add', nuevo: nuevo++, texto: l.slice(1) })
    else if (l.startsWith('-')) filas.push({ tipo: 'del', viejo: viejo++, texto: l.slice(1) })
    else if (l.startsWith(' ')) filas.push({ tipo: 'ctx', viejo: viejo++, nuevo: nuevo++, texto: l.slice(1) })
  }
  return { filas, binario: !filas.length && /Binary files|GIT binary patch/.test(diff) }
}

export function VisorDiff({ cwd, archivos, inicial, alCerrar }: { cwd: string; archivos: NonNullable<PanelInfo['cambios']>['lista']; inicial: string; alCerrar: () => void }) {
  const [ruta, setRuta] = useState(inicial)
  const [diff, setDiff] = useState<string | null>(null)
  const [error, setError] = useState('')
  const actual = archivos.find((a) => a.ruta === ruta)
  const raiz = useMemo(() => arbol(archivos), [archivos])
  const [cerradas, setCerradas] = useState<Set<string>>(new Set())
  const alternar = (r: string) => setCerradas((c) => { const n = new Set(c); n.has(r) ? n.delete(r) : n.add(r); return n })

  useEffect(() => {
    let vivo = true
    setDiff(null); setError('')
    window.api.diffArchivo(cwd, ruta).then((d) => vivo && setDiff(d)).catch((e) => vivo && setError(String(e.message ?? e)))
    return () => void (vivo = false)
  }, [cwd, ruta])

  const { filas, binario } = useMemo(() => analizar(diff ?? ''), [diff])

  return (
    <Modal titulo="Cambios sin commitear" alCerrar={alCerrar} clase="visor-diff">
      <div className="diff-cuerpo">
        <nav className="diff-lista">
          <Rama nodo={raiz} nivel={0} actual={ruta} cerradas={cerradas} alAlternar={alternar} alElegir={setRuta} />
        </nav>
        <section className="diff-archivo">
          <header title={ruta}>{ruta}{actual && <small><b className="mas">+{actual.anadidas}</b> <b className="menos">−{actual.quitadas}</b></small>}</header>
          {error ? <p className="nota error">{error}</p> : diff === null ? <p className="nota">Cargando…</p>
            : binario ? <p className="nota">Archivo binario: no se puede mostrar el diff.</p>
            : !filas.length ? <p className="nota">Sin diferencias.</p> : (
              <div className="diff-codigo">
                {filas.map((f, i) => f.tipo === 'hunk'
                  ? <div key={i} className="diff-fila hunk"><span className="num" /><span className="num" /><code>{f.texto}</code></div>
                  : <div key={i} className={`diff-fila ${f.tipo}`}>
                      <span className="num">{f.viejo}</span><span className="num">{f.nuevo}</span>
                      <code><em>{f.tipo === 'add' ? '+' : f.tipo === 'del' ? '−' : ' '}</em>{f.texto}</code>
                    </div>)}
              </div>
            )}
        </section>
      </div>
    </Modal>
  )
}
