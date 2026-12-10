import { useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { PLATAFORMAS, type NombrePlataforma, type Video } from '@shared/tipos'
import { LIMITE_TITULO_YT, tituloYoutube } from '@shared/texto'
import { avisos, portadaDe, redesDe, textoDe, type Entrada } from '../plan'
import { Portada } from './Portada'

interface Props {
  video: Video
  entrada: Entrada
  activas: NombrePlataforma[]
  ocupado: boolean
  onCambiar: (cambios: Partial<Entrada>) => void
  onHora: (hora: string) => void
  onQuitar: () => void
  onCerrar: () => void
}

const formatoDia = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })

/** Panel de un reel colocado: su texto, su portada y su hora. */
export function Editor({ video, entrada, activas, ocupado, onCambiar, onHora, onQuitar, onCerrar }: Props) {
  const panel = useRef<HTMLElement>(null)
  const texto = textoDe(video, entrada)
  const titulo = texto.trim() ? tituloYoutube(texto) : ''
  const problemas = avisos(video, entrada, activas)
  const portadaPropia = entrada.portada !== undefined
  const redes = redesDe(entrada, activas)

  const alternarRed = (red: NombrePlataforma) => {
    const nuevas = redes.includes(red) ? redes.filter((r) => r !== red) : [...redes, red]
    onCambiar({ plataformas: nuevas.length === activas.length ? undefined : nuevas })
  }

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.from(panel.current, { xPercent: 100, duration: 0.45, ease: 'power3.out' })
    gsap.from('.editor > *', { x: 24, opacity: 0, stagger: 0.04, duration: 0.4, delay: 0.1, ease: 'power2.out' })
  }, { scope: panel, dependencies: [video.nombre] })

  const cambiarTexto = (valor: string) =>
    onCambiar({ descripcion: valor === (video.descripcion ?? '') ? undefined : valor })

  const cambiarPortada = async () => {
    const ruta = await window.api.elegirImagen()
    if (ruta) onCambiar({ portada: ruta })
  }

  return (
    <aside className="editor" ref={panel} aria-label={`Reel ${video.numero}`}>
      <header className="editor-cabecera">
        <h1>Reel {video.numero}</h1>
        <button className="boton-texto" onClick={onCerrar}>Cerrar</button>
      </header>

      <div className="editor-cuando">
        <span>{formatoDia.format(new Date(entrada.fecha))}</span>
        <input type="time" step={300} value={entrada.fecha.slice(11)} disabled={ocupado}
          onChange={(e) => e.target.value && onHora(e.target.value)} aria-label="Hora" />
      </div>

      <fieldset className="editor-redes">
        <legend>Publicar este reel en</legend>
        {PLATAFORMAS.filter((pl) => activas.includes(pl.id)).map((pl) => (
          <label key={pl.id} className="interruptor">
            <input type="checkbox" checked={redes.includes(pl.id)} onChange={() => alternarRed(pl.id)} disabled={ocupado} />
            <span className="interruptor-pista" aria-hidden />
            {pl.etiqueta}
          </label>
        ))}
      </fieldset>

      <div className="editor-portada">
        <Portada video={video} ruta={portadaDe(video, entrada)} />
        <div>
          <p>Portada (Instagram, TikTok y YouTube)</p>
          <button className="boton-secundario" onClick={cambiarPortada} disabled={ocupado}>Elegir otra imagen</button>
          {portadaPropia && (
            <button className="boton-texto" onClick={() => onCambiar({ portada: undefined })} disabled={ocupado}>
              Volver a la de la carpeta
            </button>
          )}
        </div>
      </div>

      <label className="editor-texto">
        <span>Texto (igual en las tres webs)</span>
        <textarea value={texto} onChange={(e) => cambiarTexto(e.target.value)} disabled={ocupado} rows={10}
          placeholder="La primera línea será el título de YouTube" />
        {entrada.descripcion !== undefined && video.descripcion && (
          <button className="boton-texto" onClick={() => cambiarTexto(video.descripcion!)} disabled={ocupado}>
            Volver al texto del .md
          </button>
        )}
      </label>

      <div className="editor-titulo">
        <span>Título en YouTube <small>{[...titulo].length}/{LIMITE_TITULO_YT}</small></span>
        <p>{titulo || 'Sin título todavía'}</p>
      </div>

      {problemas.length > 0 && (
        <ul className="editor-avisos">{problemas.map((a) => <li key={a}>{a}</li>)}</ul>
      )}

      <button className="boton-secundario boton-quitar" onClick={onQuitar} disabled={ocupado}>
        Quitar de este día
      </button>
    </aside>
  )
}
