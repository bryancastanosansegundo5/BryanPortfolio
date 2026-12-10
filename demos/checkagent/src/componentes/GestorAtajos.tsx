/** Modal «Atajos de teclado»: ver, buscar y regrabar cada combinación (sin duplicados). */
import { useEffect, useState } from 'react'
import { ATAJOS, bonito, comboDe, type IdAtajo } from '../atajos'
import { Modal } from './Dialogo'
import { Icono } from './Icono'

interface Props {
  combos: Record<IdAtajo, string>
  alCambiar: (id: IdAtajo, combo: string) => void
  alRestablecer: () => void
  alCerrar: () => void
}

const IDS = Object.keys(ATAJOS) as IdAtajo[]
const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function GestorAtajos({ combos, alCambiar, alRestablecer, alCerrar }: Props) {
  const [busqueda, setBusqueda] = useState('')
  const [grabando, setGrabando] = useState<IdAtajo | null>(null)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    if (!grabando) return
    // En captura y antes que el cierre del modal: Esc solo cancela la grabación.
    const tecla = (e: KeyboardEvent) => {
      e.preventDefault()
      e.stopImmediatePropagation()
      if (e.key === 'Escape') return setGrabando(null)
      const combo = comboDe(e)
      if (!combo) return
      const otro = IDS.find((id) => id !== grabando && combos[id].toLowerCase() === combo.toLowerCase())
      if (otro) return setAviso(`«${bonito(combo)}» ya lo usa «${ATAJOS[otro].nombre}».`)
      alCambiar(grabando, combo)
      setGrabando(null)
    }
    window.addEventListener('keydown', tecla, true)
    return () => window.removeEventListener('keydown', tecla, true)
  }, [grabando, combos, alCambiar])

  const q = sinTildes(busqueda)
  const lista = IDS.filter((id) => !q || sinTildes(ATAJOS[id].nombre).includes(q) || sinTildes(bonito(combos[id])).includes(q))

  return (
    <Modal titulo="Atajos de teclado" clase="gestor atajos" alCerrar={alCerrar}>
      <label className="buscador">
        <Icono nombre="buscar" />
        <input autoFocus aria-label="Buscar atajo" placeholder="Buscar atajo…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      </label>
      {aviso && <p className="error-gestor" role="alert">{aviso}</p>}
      <ul className="gestor-lista">
        {lista.map((id) => (
          <li key={id} className="gestor-fila atajo-fila">
            <span className="atajo-nombre">{ATAJOS[id].nombre}</span>
            {grabando === id
              ? <em className="atajo-grabando" role="status">Pulsa la combinación… <small>Esc cancela</small></em>
              : <kbd>{combos[id] ? bonito(combos[id]) : 'Sin asignar'}</kbd>}
            <button className="papelera" aria-label={`Cambiar el atajo de ${ATAJOS[id].nombre}`} title="Cambiar"
              onClick={() => (setAviso(''), setGrabando(grabando === id ? null : id))}>
              <Icono nombre="editar" tam={14} />
            </button>
          </li>
        ))}
        {!lista.length && <p className="vacio">Ningún atajo coincide.</p>}
      </ul>
      <div className="gestor-acciones">
        <span className="hueco" />
        <button onClick={() => (setAviso(''), setGrabando(null), alRestablecer())}><Icono nombre="recargar" tam={14} /> Restablecer</button>
      </div>
    </Modal>
  )
}
