/** Pantalla de chat nuevo: elegir agente y carpeta de trabajo. */
import type { AgenteId, EstadoAgente } from '@shared/tipos'
import { Icono, Marca } from './Icono'
import { proyectoDe } from './Lateral'

interface Props {
  estado: EstadoAgente[]
  agente: AgenteId
  cwd: string
  recientes: string[]
  alAgente: (a: AgenteId) => void
  alCwd: (c: string) => void
  pie: React.ReactNode
}

const descripcion: Record<AgenteId, string> = {
  claude: 'Anthropic · tu suscripción de Claude',
  codex: 'OpenAI · tu cuenta de ChatGPT'
}

export function Bienvenida({ estado, agente, cwd, recientes, alAgente, alCwd, pie }: Props) {
  return (
    <main className="bienvenida">
      <div className="aurora" />
      <div className="centro">
        <h1>¿Qué construimos hoy?</h1>
        <p>Un solo sitio para todos tus agentes y todas tus conversaciones.</p>

        <div className="agentes">
          {(['claude', 'codex'] as AgenteId[]).map((a) => {
            const e = estado.find((x) => x.id === a)
            return (
              <button key={a} className={`tarjeta ${a} ${agente === a ? 'activa' : ''}`} onClick={() => alAgente(a)}>
                <Marca agente={a} tam={34} variante={agente === a ? 'claro' : 'oscuro'} />
                <strong>{a === 'claude' ? 'Claude Code' : 'Codex'}</strong>
                <small>{descripcion[a]}</small>
                {e && !e.vinculado && (
                  <span className="sin-vincular" onClick={(ev) => (ev.stopPropagation(), window.api.vincular(a))}>
                    <Icono nombre="enlace" tam={12} /> Vincular cuenta
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div className="carpetas">
          <button className={`chip ${cwd ? '' : 'elegir'}`} title="Se trabaja en Documentos\CheckAgent" onClick={() => alCwd('')}>
            Sin carpeta
          </button>
          <button title={cwd || undefined} className={`chip ${cwd ? 'elegir' : ''}`} onClick={async () => {
            const c = await window.api.elegirCarpeta()
            if (c) alCwd(c)
          }}>
            <Icono nombre="carpeta" tam={13} /> {cwd ? cwd.split(/[\\/]/).filter(Boolean).slice(-2).join('\\') : 'Elegir carpeta…'}
          </button>
          {recientes.filter((r) => r !== cwd).slice(0, 6).map((r) => (
            <button key={r} className="chip" title={r} onClick={() => alCwd(r)}>{proyectoDe(r)}</button>
          ))}
        </div>

        <div className="pie">{pie}</div>
      </div>
    </main>
  )
}
