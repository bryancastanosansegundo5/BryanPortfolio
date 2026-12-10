interface Props {
  ocupado: boolean
  prueba: boolean
  /** Reels listos para programar. */
  cantidad: number
  onProgramar: () => void
  onParar: () => void
}

/** Botón principal: programa los reels colocados o, mientras trabaja, para. */
export function BotonProgramar({ ocupado, prueba, cantidad, onProgramar, onParar }: Props) {
  return (
    <button className={`boton-principal ${ocupado ? 'boton-parar' : ''}`}
      onClick={ocupado ? onParar : onProgramar} disabled={!ocupado && !cantidad}
      title={ocupado ? 'Cierra las pestañas de la app y no empieza nada más; lo ya publicado queda guardado' : undefined}>
      {ocupado ? 'Parar'
        : cantidad ? `${prueba ? 'Probar' : 'Programar'} ${cantidad} ${cantidad === 1 ? 'reel' : 'reels'}`
        : 'Coloca reels en tus días'}
    </button>
  )
}
