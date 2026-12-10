/** Model and agent picker in the composer. */
import { useEffect, useState } from 'react'
import type { AgenteId, Modelo } from '@shared/tipos'
import { Icono, Marca } from './Icono'
import { MenuContextual, type ElementoMenu, type EstadoMenu } from './MenuContextual'
import { NIVEL, SelectorEsfuerzo } from './SelectorEsfuerzo'
export interface Eleccion { agente: AgenteId; modelo: string }
export interface FavoritoModelo extends Eleccion { esfuerzo: string }
const NOMBRE: Record<AgenteId, string> = { claude: 'Claude Code', codex: 'Codex' }
let cache: Promise<Modelo[]> | null = null
const cargarModelos = () => (cache ??= window.api.modelos())
const igual = (a: Eleccion, b: Eleccion) => a.agente === b.agente && a.modelo === b.modelo
const corto = (m: Modelo) => m.nombre.split(/ \u00b7 /)[0]
interface Props {
  valor: Eleccion
  alCambiar: (e: Eleccion) => void
  esfuerzo?: string
  alEsfuerzo: (e: string) => void
  esfuerzos: Record<string, string>
  favoritos: FavoritoModelo[]
  alAlternarFavorito: (e: Eleccion, esfuerzo: string) => void
  alElegirFavorito: (f: FavoritoModelo) => void
  aviso?: string
  predeterminado?: Eleccion | null
  alFijar: (e: Eleccion) => void
}
export function SelectorModelo({ valor, alCambiar, esfuerzo, alEsfuerzo, esfuerzos, favoritos, alAlternarFavorito, alElegirFavorito, aviso, predeterminado, alFijar }: Props) {
  const [modelos, setModelos] = useState<Modelo[]>([])
  const [menu, setMenu] = useState<EstadoMenu | null>(null)
  useEffect(() => void cargarModelos().then(setModelos), [])
  const delAgente = modelos.filter((m) => m.agente === valor.agente)
  const elegido = delAgente.find((m) => m.id === valor.modelo)
  const nombre = elegido?.nombre ?? 'Predeterminado'
  const niveles = (elegido ?? delAgente[0])?.esfuerzos ?? []
  const nivel = esfuerzo && niveles.includes(esfuerzo) ? esfuerzo : ''
  const abrir = (e: React.MouseEvent<HTMLElement>, opciones: ElementoMenu[]) => {
    const r = e.currentTarget.getBoundingClientRect()
    setMenu({ x: r.left, y: r.top - 6, opciones, arriba: true })
  }
  const esfuerzoDe = (e: Eleccion, modelo?: Modelo) => esfuerzos[`${e.agente}:${e.modelo}`]
    || (igual(e, valor) ? esfuerzo : '') || modelo?.esfuerzoDefecto || ''
  const opcionModelo = (agente: AgenteId, modelo: Modelo, favorito?: FavoritoModelo) => {
    const eleccion = { agente, modelo: modelo.id }
    const guardado = favorito ?? favoritos.find((f) => igual(f, eleccion))
    const porDefecto = !!predeterminado && igual(predeterminado, eleccion)
    return {
      etiqueta: favorito ? `${corto(modelo)} \u00b7 ${favorito.esfuerzo ? NIVEL[favorito.esfuerzo] ?? favorito.esfuerzo : 'Predeterminado'}` : modelo.nombre,
      marca: agente,
      marcada: porDefecto,
      seleccionada: igual(valor, eleccion) && !porDefecto,
      favorita: !!guardado,
      resaltado: !!favorito,
      alternarFavorito: () => alAlternarFavorito(eleccion, esfuerzoDe(eleccion, modelo)),
      accion: () => favorito ? alElegirFavorito(favorito) : alCambiar(eleccion)
    }
  }
  const opciones: ElementoMenu[] = []
  const disponibles = favoritos.flatMap((f) => {
    const modelo = modelos.find((m) => m.id === f.modelo && m.agente === f.agente)
    return modelo ? [opcionModelo(f.agente, modelo, f)] : []
  })
  if (disponibles.length) opciones.push({ titulo: 'Favoritos', resaltado: true }, ...disponibles, '-')
  opciones.push(...(['claude', 'codex'] as AgenteId[]).flatMap((agente, i) => [
    ...(i ? ['-' as const] : []),
    { titulo: NOMBRE[agente] },
    ...[{ id: '', nombre: 'Predeterminado de la CLI', agente } as Modelo, ...modelos.filter((m) => m.agente === agente)].map((m) => {
      const eleccion = { agente, modelo: m.id }
      const porDefecto = !!predeterminado && igual(predeterminado, eleccion)
      return {
        etiqueta: m.nombre,
        marca: agente,
        marcada: porDefecto,
        seleccionada: igual(valor, eleccion) && !porDefecto,
        ...(m.id && { favorita: favoritos.some((f) => igual(f, eleccion)), alternarFavorito: () => alAlternarFavorito(eleccion, esfuerzoDe(eleccion, m)) }),
        accion: () => alCambiar(eleccion)
      }
    })
  ]))
  opciones.push('-', { etiqueta: `Usar \u00ab${NOMBRE[valor.agente]} \u00b7 ${nombre.split(/ \u00b7 /)[0]}\u00bb como predeterminado`, accion: () => alFijar(valor) })
  if (aviso) opciones.push('-', { titulo: aviso })
  return (
    <>
      <button className="selector-modelo" title="Elegir modelo" onClick={(e) => abrir(e, opciones)}>
        <Marca agente={valor.agente} tam={18} /> <span className="modelo-nombre">{nombre.split(/ · /)[0]}</span> <Icono nombre="plegar" tam={12} />
      </button>
      {niveles.length > 0 && (
        <SelectorEsfuerzo niveles={niveles} valor={nivel} defecto={elegido?.esfuerzoDefecto} modelo={nombre.split(/ \u00b7 /)[0]} alCambiar={alEsfuerzo} />
      )}
      {menu && <MenuContextual menu={menu} alCerrar={() => setMenu(null)} />}
    </>
  )
}
