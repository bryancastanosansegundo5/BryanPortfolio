/** Imagen que al pulsarla se ve en grande sobre un velo (se cierra pulsando o con Esc). */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

export function ImagenAmpliable({ src, className, alt = 'Imagen adjunta' }: { src: string; className?: string; alt?: string }) {
  const [abierta, setAbierta] = useState(false)
  useEffect(() => {
    if (!abierta) return
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && (e.stopPropagation(), setAbierta(false))
    addEventListener('keydown', tecla, true)
    return () => removeEventListener('keydown', tecla, true)
  }, [abierta])

  return (
    <>
      <img src={src} className={className} alt={alt} title="Ver en grande" style={{ cursor: 'zoom-in' }} onClick={() => setAbierta(true)} />
      {abierta && createPortal(
        <div className="visor-imagen" onClick={() => setAbierta(false)}>
          <img src={src} alt={alt} />
        </div>,
        document.body
      )}
    </>
  )
}
