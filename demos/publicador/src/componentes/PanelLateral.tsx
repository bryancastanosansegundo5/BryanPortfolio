import { useState } from 'react'
import { PLATAFORMAS, type ConfigNavegador, type Cuenta } from '@shared/tipos'
import { Icono } from './Icono'

interface Props {
  cuentas: Cuenta[]
  cuenta: Cuenta | null
  inicio: string
  dias: number
  prueba: boolean
  ocupado: boolean
  onCuenta: (nombre: string) => void
  onInicio: (valor: string) => void
  onDias: (valor: number) => void
  onPrueba: (valor: boolean) => void
  onActualizar: (cambios: Partial<Cuenta>) => void
  onIniciarSesion: () => void
  navegador: ConfigNavegador | null
  onNavegador: (ruta: string | null) => void
  onArchivo: () => void
  onPlantilla: () => void
  onApariencia: () => void
}

/** Ajustes de la cuenta y botón principal. */
export function PanelLateral(p: Props) {
  const [nuevaHora, setNuevaHora] = useState('')
  const cuenta = p.cuenta
  if (!cuenta) return <aside className="panel-lateral" />

  const quitarHora = (hora: string) => p.onActualizar({ horas: cuenta.horas.filter((h) => h !== hora) })
  const anadirHora = () => {
    if (/^\d{2}:\d{2}$/.test(nuevaHora) && !cuenta.horas.includes(nuevaHora)) {
      p.onActualizar({ horas: [...cuenta.horas, nuevaHora].sort() })
    }
    setNuevaHora('')
  }
  const alternarPlataforma = (id: keyof Cuenta['plataformas']) =>
    p.onActualizar({
      plataformas: { ...cuenta.plataformas, [id]: { ...cuenta.plataformas[id], activa: !cuenta.plataformas[id].activa } }
    })

  return (
    <aside className="panel-lateral">
      <div className="marca">
        <Icono tamano={40} />
        <div>
          <strong>Publicador de Reels</strong>
          <select value={cuenta.nombre} onChange={(e) => p.onCuenta(e.target.value)} disabled={p.ocupado}>
            {p.cuentas.map((c) => <option key={c.nombre} value={c.nombre}>{c.nombre}</option>)}
          </select>
        </div>
      </div>

      <fieldset className="grupo">
        <legend>Archivo de la cuenta</legend>
        <button className="archivo" onClick={p.onArchivo} disabled={p.ocupado}
          title={cuenta.archivo_md ?? 'Elige el .md con las rutas y los textos de tus vídeos'}>
          <strong>{cuenta.archivo_md ? cuenta.archivo_md.split('/').pop() : 'Elegir archivo .md'}</strong>
          <small>{cuenta.archivo_md
            ? (cuenta.carpeta_origen || 'El archivo no indica la carpeta de vídeos')
            : 'Rutas de tus carpetas y texto de cada vídeo'}</small>
        </button>
        <p className="ayuda">
          La portada es la imagen con el mismo nombre que el vídeo, en su carpeta.{' '}
          <button className="boton-texto" onClick={p.onPlantilla}>Descargar plantilla</button>
        </p>
      </fieldset>

      <fieldset className="grupo">
        <legend>Navegador</legend>
        <select className="selector" value={p.navegador?.actual ?? ''} disabled={p.ocupado}
          onChange={(e) => p.onNavegador(e.target.value || null)}>
          {!p.navegador?.detectados.some((n) => n.ruta === p.navegador?.actual) && p.navegador?.actual && (
            <option value={p.navegador.actual}>{p.navegador.actual.split('/').pop()}</option>
          )}
          {p.navegador?.detectados.map((n) => <option key={n.ruta} value={n.ruta}>{n.nombre}</option>)}
          <option value="">Otro… (elegir programa)</option>
        </select>
        <button className="boton-secundario" onClick={p.onIniciarSesion} disabled={p.ocupado}>
          Iniciar sesión en las webs
        </button>
      </fieldset>

      <fieldset className="grupo">
        <legend>Publicar en</legend>
        {PLATAFORMAS.map((pl) => (
          <label key={pl.id} className="interruptor">
            <input type="checkbox" checked={cuenta.plataformas[pl.id].activa}
              onChange={() => alternarPlataforma(pl.id)} disabled={p.ocupado} />
            <span className="interruptor-pista" aria-hidden />
            {pl.etiqueta}
          </label>
        ))}
      </fieldset>

      <fieldset className="grupo">
        <legend>Horas de cada día</legend>
        <div className="horas">
          {cuenta.horas.map((h) => (
            <button key={h} className="hora-chip" onClick={() => quitarHora(h)} disabled={p.ocupado}
              title={`Quitar las ${h}`}>
              {h} <span aria-hidden>×</span>
            </button>
          ))}
          <input className="hora-nueva" type="time" value={nuevaHora} disabled={p.ocupado}
            onChange={(e) => setNuevaHora(e.target.value)} onBlur={anadirHora}
            onKeyDown={(e) => e.key === 'Enter' && anadirHora()} aria-label="Añadir hora" />
        </div>
      </fieldset>

      <fieldset className="grupo grupo-fechas">
        <legend>Días a publicar</legend>
        <label>
          <span>Desde</span>
          <input type="date" value={p.inicio.slice(0, 10)}
            onChange={(e) => e.target.value && p.onInicio(`${e.target.value}T00:00`)} disabled={p.ocupado} />
        </label>
        <label>
          <span>Cuántos días</span>
          <input type="number" min={1} max={365} value={p.dias} disabled={p.ocupado}
            onChange={(e) => Number(e.target.value) > 0 && p.onDias(Math.min(365, Number(e.target.value)))} />
        </label>
      </fieldset>

      <label className="interruptor interruptor-prueba">
        <input type="checkbox" checked={p.prueba} onChange={(e) => p.onPrueba(e.target.checked)} disabled={p.ocupado} />
        <span className="interruptor-pista" aria-hidden />
        <span>
          Modo prueba
          <small>Rellena todo pero no pulsa «Programar». Revisas cada pestaña y la cierras.</small>
        </span>
      </label>

      <button className="boton-texto boton-apariencia" onClick={p.onApariencia}>Apariencia</button>

    </aside>
  )
}
