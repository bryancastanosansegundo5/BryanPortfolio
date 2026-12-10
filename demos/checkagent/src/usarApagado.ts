/**
 * «Apagar el PC al terminar»: se arma mientras hay trabajo en marcha y, cuando todo queda parado unos segundos
 * (sin turnos ni mensajes en cola), Windows inicia una cuenta atrás de 60 s que se puede cancelar.
 */
import { useEffect, useState } from 'react'

const ESPERA_MS = 5000

export function usarApagado(ocupado: boolean) {
  const [armado, setArmado] = useState(false)
  const [pendiente, setPendiente] = useState(false)

  useEffect(() => {
    if (!armado || ocupado) return
    const t = setTimeout(() => { setArmado(false); setPendiente(true); void window.api.apagar(true) }, ESPERA_MS)
    return () => clearTimeout(t)
  }, [armado, ocupado])

  const cancelar = () => { setArmado(false); if (pendiente) (setPendiente(false), void window.api.apagar(false)) }
  return { armado, pendiente, alternar: () => (armado ? cancelar() : setArmado(true)), cancelar }
}
