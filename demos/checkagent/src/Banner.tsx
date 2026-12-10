/** Banner fijo de la demo y avisos breves de lo que solo existe en la app de escritorio. */
import { useEffect, useState } from 'react'
import { AVISO } from './mock-api'

export function Banner() {
  const [aviso, setAviso] = useState('')
  useEffect(() => {
    let t: number
    const alAviso = (e: Event) => { setAviso((e as CustomEvent<string>).detail); clearTimeout(t); t = window.setTimeout(() => setAviso(''), 3500) }
    window.addEventListener(AVISO, alAviso)
    return () => window.removeEventListener(AVISO, alAviso)
  }, [])
  return (
    <>
      <div className="demo-banner" role="note">
        Demo sencilla en web, no funcional. La aplicación real es de escritorio (Electron) y conversa con tus agentes Claude Code y Codex.{' '}
        <a href="https://github.com/bryancastanosansegundo5/CheckAgent" target="_blank" rel="noreferrer">Ver código</a>
      </div>
      {aviso && <div className="demo-aviso" role="status">{aviso}</div>}
    </>
  )
}
