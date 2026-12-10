const CODIGO = 'https://github.com/bryancastanosansegundo5/MultiPublicacionRRSS'

/** Aviso fijo de que esto es solo una demo web. */
export const Banner = () => (
  <div className="banner-demo">
    Demo sencilla en web, no funcional. La aplicación real es de escritorio (Electron) y controla tu navegador para publicar.{' '}
    <a href={CODIGO} target="_blank" rel="noreferrer">Ver código</a>
  </div>
)
