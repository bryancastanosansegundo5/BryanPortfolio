import { json, isSameOrigin } from '../../server/http.js'
import { isConfigured, isPassword, sessionCookie, sign } from '../../server/auth.js'

const WINDOW_MS = 15 * 60 * 1000
const MAX_FAILURES = 5

export async function onRequestPost({ request, env }) {
  if (!isSameOrigin(request)) return json({ error: 'origin' }, 403)
  if (!isConfigured(env)) return json({ error: 'not-configured' }, 503)

  const now = Date.now()
  const ipHash = await sign(env.ADMIN_PASSWORD, `ip:${request.headers.get('CF-Connecting-IP') ?? ''}`)
  const failures = await env.DB.prepare('SELECT COUNT(*) AS total FROM login_failures WHERE ip_hash = ? AND created_at > ?')
    .bind(ipHash, now - WINDOW_MS).first('total')
  if (failures >= MAX_FAILURES) return json({ error: 'too-many' }, 429)

  const body = await request.json().catch(() => null)
  if (!(await isPassword(env, body?.password))) {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM login_failures WHERE created_at <= ?').bind(now - WINDOW_MS),
      env.DB.prepare('INSERT INTO login_failures (ip_hash, created_at) VALUES (?, ?)').bind(ipHash, now),
    ])
    return json({ error: 'password' }, 401)
  }
  return json({ ok: true }, 200, { 'Set-Cookie': await sessionCookie(env, now) })
}
