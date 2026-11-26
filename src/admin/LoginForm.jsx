import { useState } from 'react'
import { api } from './api'

export default function LoginForm({ onLogin }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setSending(true)
    setError('')
    try {
      await api('login', { password })
      onLogin()
    } catch (failure) {
      setError(failure.message)
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-24 flex max-w-sm flex-col gap-4">
      <h1 className="font-display text-3xl tracking-tight">Panel privado</h1>
      <label className="flex flex-col gap-2 text-sm text-muted">
        Contraseña
        <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="border border-line bg-panel px-3 py-3 text-cream outline-none focus:border-accent" />
      </label>
      {error && <p role="alert" className="text-sm text-accent">{error}</p>}
      <button type="submit" disabled={sending} className="bg-accent px-4 py-3 text-sm font-semibold text-ink disabled:opacity-60">Entrar</button>
    </form>
  )
}
