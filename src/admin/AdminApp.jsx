import { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import LoginForm from './LoginForm'
import VisitsPanel from './VisitsPanel'

export default function AdminApp() {
  const [data, setData] = useState(null)
  const [needsLogin, setNeedsLogin] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const showLogin = () => { setData(null); setError(''); setNeedsLogin(true) }

  const run = useCallback(async (task) => {
    setBusy(true)
    setError('')
    try {
      await task()
    } catch (failure) {
      if (failure.status === 401) showLogin()
      else setError(failure.message)
    }
    setBusy(false)
  }, [])

  const load = useCallback(() => run(async () => {
    const fresh = await api('admin/visits')
    setData(fresh)
    setNeedsLogin(false)
  }), [run])

  const loadMore = () => run(async () => {
    const page = await api(`admin/visits?before=${data.next}`)
    setData((current) => ({ ...page, visits: [...current.visits, ...page.visits] }))
  })

  const logout = () => run(async () => {
    await api('logout', {})
    showLogin()
  })

  useEffect(() => { load() }, [load])

  return (
    <main className="shell min-h-screen py-10">
      {error && <p role="alert" className="mb-6 text-sm text-accent">{error}</p>}
      {needsLogin && <LoginForm onLogin={load} />}
      {data && <VisitsPanel data={data} busy={busy} onRefresh={load} onMore={loadMore} onLogout={logout} />}
      {!data && !needsLogin && !error && <p className="text-sm text-muted">Cargando…</p>}
    </main>
  )
}
