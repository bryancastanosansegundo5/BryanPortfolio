import { useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import {
  APARIENCIA_INICIAL, COLORES, FUENTES, TAMANO_MAX, TAMANO_MIN, TEMAS, type Apariencia, type ClaveColor
} from '@shared/apariencia'

interface Props {
  apariencia: Apariencia
  onCambiar: (a: Apariencia) => void
  onCerrar: () => void
}

const TEMA_PERSONALIZADO = 'personalizado'

/** Panel deslizante para elegir tema, colores sueltos, tipografía y tamaño. */
export function PanelApariencia({ apariencia, onCambiar, onCerrar }: Props) {
  const raiz = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .from('.velo', { opacity: 0, duration: 0.3 })
      .from('.apariencia', { xPercent: 100, duration: 0.5 }, 0)
      .from('.apariencia-bloque', { x: 30, opacity: 0, stagger: 0.06, duration: 0.4, clearProps: 'all' }, 0.15)
  }, { scope: raiz })

  const cerrar = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return onCerrar()
    gsap.timeline({ onComplete: onCerrar, defaults: { ease: 'power2.in', duration: 0.3 } })
      .to(raiz.current!.querySelector('.apariencia'), { xPercent: 100 })
      .to(raiz.current!.querySelector('.velo'), { opacity: 0 }, 0)
  }

  const cambiarColor = (clave: ClaveColor, valor: string) =>
    onCambiar({ ...apariencia, tema: TEMA_PERSONALIZADO, colores: { ...apariencia.colores, [clave]: valor.toUpperCase() } })

  return (
    <div className="capa-apariencia" ref={raiz} onKeyDown={(e) => e.key === 'Escape' && cerrar()}>
      <div className="velo" onClick={cerrar} />
      <aside className="apariencia" role="dialog" aria-label="Apariencia">
        <header className="apariencia-cabecera">
          <h1>Apariencia</h1>
          <button className="boton-texto" onClick={cerrar} autoFocus>Cerrar</button>
        </header>

        <section className="apariencia-bloque">
          <h2>Tema</h2>
          <div className="temas">
            {Object.entries(TEMAS).map(([id, tema]) => (
              <button key={id} className={`tema ${apariencia.tema === id ? 'tema-activo' : ''}`}
                onClick={() => onCambiar({ ...apariencia, tema: id, colores: tema.colores })}
                style={{ background: tema.colores.fondo, color: tema.colores.texto }}>
                <span className="tema-muestras">
                  {(['acento', 'secundario', 'correcto', 'error'] as const).map((c) => (
                    <i key={c} style={{ background: tema.colores[c] }} />
                  ))}
                </span>
                {tema.nombre}
              </button>
            ))}
          </div>
        </section>

        <section className="apariencia-bloque">
          <h2>Colores{apariencia.tema === TEMA_PERSONALIZADO && <small>personalizados</small>}</h2>
          <div className="colores">
            {COLORES.map(({ clave, etiqueta }) => (
              <label key={clave} className="color">
                <input type="color" value={apariencia.colores[clave]}
                  onChange={(e) => cambiarColor(clave, e.target.value)} />
                <span>{etiqueta}</span>
                <code>{apariencia.colores[clave]}</code>
              </label>
            ))}
          </div>
        </section>

        <section className="apariencia-bloque">
          <h2>Tipografía</h2>
          <div className="fuentes">
            {FUENTES.map((f) => (
              <button key={f.id} className={`fuente ${apariencia.fuente === f.id ? 'fuente-activa' : ''}`}
                style={{ fontFamily: f.familia }} onClick={() => onCambiar({ ...apariencia, fuente: f.id })}>
                <span className="fuente-muestra">16:00</span>
                {f.nombre}
              </button>
            ))}
          </div>
          <label className="tamano">
            <span>Tamaño del texto</span>
            <input type="range" min={TAMANO_MIN} max={TAMANO_MAX} step={1} value={apariencia.tamano}
              onChange={(e) => onCambiar({ ...apariencia, tamano: Number(e.target.value) })} />
            <output>{apariencia.tamano}px</output>
          </label>
        </section>

        <button className="boton-secundario apariencia-bloque" onClick={() => onCambiar(APARIENCIA_INICIAL)}>
          Restablecer apariencia original
        </button>
      </aside>
    </div>
  )
}
