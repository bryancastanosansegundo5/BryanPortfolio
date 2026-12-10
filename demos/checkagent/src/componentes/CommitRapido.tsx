/** Commit rápido del panel «Cambios»: `git add -A` + `git commit -m` con el mensaje escrito (usa el mismo IPC que la consola de git). */
import { useState } from 'react'

export function CommitRapido({ cwd, alTerminar }: { cwd: string; alTerminar: () => void }) {
  const [mensaje, setMensaje] = useState('')
  const [estado, setEstado] = useState<{ ok: boolean; texto: string } | null>(null)
  const [haciendo, setHaciendo] = useState(false)

  const commit = async () => {
    const m = mensaje.trim()
    if (!m || haciendo) return
    setHaciendo(true)
    const add = await window.api.git(cwd, 'add -A')
    const r = add.codigo ? add : await window.api.git(cwd, `commit -m "${m.replace(/"/g, '\\"')}"`)
    setHaciendo(false)
    setEstado({ ok: !r.codigo, texto: r.codigo ? r.salida : r.salida.split('\n')[0] })
    if (!r.codigo) (setMensaje(''), alTerminar())
  }

  return (
    <div className="commit-rapido">
      <input value={mensaje} placeholder="Mensaje del commit…" onChange={(e) => setMensaje(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && void commit()} />
      <button disabled={!mensaje.trim() || haciendo} onClick={() => void commit()} title="Añade todos los cambios y hace el commit">Commit</button>
      {estado && <small className={estado.ok ? 'ok' : 'mal'}>{estado.texto}</small>}
    </div>
  )
}
