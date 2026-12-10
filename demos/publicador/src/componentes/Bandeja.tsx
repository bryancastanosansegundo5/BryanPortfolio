import type { ReactNode } from 'react'
import { useDroppable } from '@dnd-kit/core'
import type { Video } from '@shared/tipos'
import { agrupar } from '../plan'
import { Arrastrable } from './Arrastrable'
import { NumeroReel, Portada } from './Portada'

interface Props {
  videos: Video[]
  ocupado: boolean
  onAnadir: (video: Video) => void
  /** Coloca los reels con texto en orden del .md (por grupos si está agrupado). */
  onRellenar: () => void
  agrupado: boolean
  onAgrupar: (agrupado: boolean) => void
  /** Pone un grupo entero en el primer día con sitio. */
  onGrupo: (videos: Video[]) => void
  /** Cuántos caben en los huecos libres de los días a publicar. */
  cantidad: number
  /** Reels colocados en el calendario (para «Quitar todos»). */
  colocados: number
  onVaciar: () => void
  /** Qué hacer cuando no hay vídeos (p. ej. falta el archivo .md). */
  vacia: string
  abajo: boolean
  /** Barra para cambiar su tamaño. */
  divisor: ReactNode
}

/** Reels de la carpeta sin día. También es donde se sueltan para sacarlos del tablero. */
export function Bandeja({ videos, ocupado, onAnadir, onRellenar, agrupado, onAgrupar, onGrupo, cantidad, colocados, onVaciar, vacia, abajo, divisor }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: 'bandeja', disabled: ocupado })
  const listos = videos.filter((v) => v.descripcion).length

  const tarjeta = (video: Video) => (
    <Arrastrable
      key={video.nombre}
      id={video.nombre}
      className={`tarjeta tarjeta-bandeja ${video.descripcion ? '' : 'tarjeta-sin-texto'}`}
      titulo={video.descripcion ? 'Ponerlo en el siguiente hueco libre' : 'No tiene texto: podrás escribirlo al colocarlo'}
      desactivado={ocupado}
      onClick={() => onAnadir(video)}
    >
      <NumeroReel numero={video.numero} />
      <Portada video={video} />
      <span className="tarjeta-texto">{video.nombre.replace(/^\d+\.\s*/, '')}</span>
      {!video.descripcion && <span className="aviso">Sin texto</span>}
    </Arrastrable>
  )

  return (
    <section ref={setNodeRef} className={`bandeja ${abajo ? 'bandeja-abajo' : ''} ${isOver ? 'bandeja-encima' : ''}`}
      aria-label="Reels sin día">
      {divisor}
      <header className="seccion-cabecera">
        <h1>Sin día <span className="contador">{videos.length}</span></h1>
        <p>{videos.length
          ? 'Arrástralos a una hora, o pulsa uno para ponerlo en el siguiente hueco libre'
          : vacia}</p>
        <div className="bandeja-acciones">
          <button className="boton-texto" onClick={onRellenar} disabled={ocupado || !cantidad}
            title="Los siguientes del .md, en los huecos libres de tus días">
            {listos && !cantidad ? 'Tus días ya están llenos' : `Repartir ${cantidad} ${cantidad === 1 ? 'reel' : 'reels'} en tus días`}
          </button>
          <button className="boton-texto boton-peligro" onClick={onVaciar} disabled={ocupado || !colocados}>
            Quitar los {colocados} del calendario
          </button>
          <label className="interruptor interruptor-mini">
            <input type="checkbox" checked={agrupado} onChange={(e) => onAgrupar(e.target.checked)} />
            <span className="interruptor-pista" aria-hidden />
            Por grupos del .md
          </label>
        </div>
      </header>
      <div className={`bandeja-tira ${agrupado ? 'bandeja-agrupada' : ''}`}>
        {agrupado
          ? agrupar(videos).map((g, i) => (
            <div className="grupo-galeria" key={g.grupo ?? `sin-${i}`}>
              <div className="grupo-cabecera">
                <h2>{g.grupo ?? 'Sin grupo'}</h2>
                {g.grupo && (
                  <button className="boton-texto" onClick={() => onGrupo(g.videos)} disabled={ocupado}
                    title="Pone todo el grupo en el primer día de tus días con sitio">
                    Ponerlo en un día
                  </button>
                )}
                {g.nota && <p title={g.nota}>{g.nota}</p>}
              </div>
              <div className="grupo-tarjetas">{g.videos.map(tarjeta)}</div>
            </div>
          ))
          : videos.map(tarjeta)}
      </div>
    </section>
  )
}
