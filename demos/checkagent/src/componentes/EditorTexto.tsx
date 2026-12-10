/** Editor de texto en ventana modal para los archivos del panel (instrucciones, memorias). Ctrl+S guarda. */
import { useEffect, useState } from 'react'
import { Modal } from './Dialogo'

const nombreArchivo = (ruta: string) => ruta.split(/[\/]/).pop() ?? ruta

export function EditorTexto({ ruta, alCerrar }: { ruta: string; alCerrar: () => void }) {
  const [original, setOriginal] = useState<string | null>(null)
  const [texto, setTexto] = useState('')
  const [error, setError] = useState('')
  const sucio = original !== null && texto !== original

  useEffect(() => {
    window.api.leerArchivo(ruta).then((t) => (setOriginal(t), setTexto(t))).catch((e) => setError(String(e.message ?? e)))
  }, [ruta])

  const guardar = async () => {
    try { await window.api.guardarArchivo(ruta, texto); setOriginal(texto); setError('') }
    catch (e) { setError(String((e as Error).message ?? e)) }
  }
  const cerrar = () => (!sucio || confirm('Hay cambios sin guardar. ¿Cerrar igualmente?')) && alCerrar()

  return (
    <Modal titulo={`${nombreArchivo(ruta)}${sucio ? ' •' : ''}`} alCerrar={cerrar} clase="editor-texto">
      <small className="nota" title={ruta}>{ruta}</small>
      {original === null && !error ? <p className="nota">Cargando…</p> : (
        <textarea value={texto} spellCheck={false} autoFocus disabled={original === null}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => e.ctrlKey && e.key.toLowerCase() === 's' && (e.preventDefault(), void guardar())} />
      )}
      {error && <p className="nota error">{error}</p>}
      <footer>
        <button onClick={cerrar}>Cerrar <kbd>Esc</kbd></button>
        <button className="primario" disabled={!sucio} onClick={guardar}>Guardar <kbd>Ctrl+S</kbd></button>
      </footer>
    </Modal>
  )
}
