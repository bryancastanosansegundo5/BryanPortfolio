import type { Video } from '@shared/tipos'

export const urlPortada = (ruta: string) => ruta // en la demo la portada ya es una imagen (data URL)

/** Miniatura vertical 9:16 del vídeo; si no hay portada, muestra su número. */
export function Portada({ video, ruta = video.portada }: { video: Video; ruta?: string | null }) {
  return ruta
    ? <img className="portada" src={urlPortada(ruta)} alt="" draggable={false} />
    : <div className="portada portada-vacia">{video.numero}</div>
}

/** Bolita con el número del reel, en la esquina superior izquierda de su tarjeta. */
export const NumeroReel = ({ numero }: { numero: string }) =>
  <span className="numero-reel" title={`Reel ${numero}`}>{numero}</span>
