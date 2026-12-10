/**
 * Aviso junto a la versión: (1) hay una versión ya compilada en disco que aún no se ejecuta → «Reiniciar»;
 * (2) el remoto tiene commits nuevos → descarga, recompila y reinicia.
 */
import { useEffect, useState } from 'react'
import type { Actualizacion } from '@shared/tipos'

const FLECHA = <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14" /></svg>

export function BotonActualizar() {
  const [remota, setRemota] = useState<Actualizacion>({ pendientes: 0 })
  const [compilada, setCompilada] = useState<string>()
  const [estado, setEstado] = useState<'' | 'instalando' | string>('')

  useEffect(() => {
    const local = () => void window.api.versionCompilada().then(setCompilada)
    const remoto = () => void window.api.comprobarActualizacion().then(setRemota)
    local(); remoto()
    const a = setInterval(local, 15_000)
    const b = setInterval(remoto, 30 * 60_000)
    addEventListener('focus', local)
    return () => (clearInterval(a), clearInterval(b), removeEventListener('focus', local))
  }, [])

  const instalar = async () => {
    setEstado('instalando')
    const error = await window.api.instalarActualizacion()
    if (error) setEstado(error)
  }

  if (compilada) {
    return <button className="boton-actualizar" onClick={() => void window.api.reiniciarApp()} title={`Ya hay una versión nueva compilada (v${compilada}). Pulsa para reiniciar y cargarla.`}>{FLECHA} Reiniciar: v{compilada}</button>
  }
  if (!remota.pendientes) return null
  const instalando = estado === 'instalando'
  return (
    <button className={`boton-actualizar ${instalando ? 'ocupado' : ''}`} onClick={instalar} disabled={instalando}
      title={estado && !instalando ? estado : `Hay ${remota.pendientes} cambio${remota.pendientes > 1 ? 's' : ''} nuevo${remota.pendientes > 1 ? 's' : ''}${remota.version ? ` (v${remota.version})` : ''} en el remoto. Pulsa para descargar, recompilar y reiniciar.`}>
      {FLECHA} {instalando ? 'Actualizando…' : estado ? 'Error al actualizar' : remota.version ? `v${remota.version} disponible` : 'Actualización'}
    </button>
  )
}
