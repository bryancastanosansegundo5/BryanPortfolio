import { json, isSameOrigin } from '../../server/http.js'
import { botReason, cleanPath, deviceType, referrerHost } from '../../server/visitRules.js'

const RETENTION_MS = 365 * 24 * 60 * 60 * 1000

// El portfolio de Vercel envía aquí sus visitas: su origen se indica en ALLOWED_ORIGINS.
function allowedOrigin(request, env) {
  const origin = request.headers.get('Origin')
  const extra = (env.ALLOWED_ORIGINS ?? '').split(',').map((item) => item.trim())
  return origin && (isSameOrigin(request) || extra.includes(origin)) ? origin : null
}

async function passesTurnstile(secret, token, ip) {
  const body = new FormData()
  body.set('secret', secret)
  body.set('response', token)
  if (ip) body.set('remoteip', ip)
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body })
  return response.ok && (await response.json()).success === true
}

export async function onRequestPost({ request, env }) {
  const origin = allowedOrigin(request, env)
  if (!origin) return json({ error: 'origin' }, 403)
  const reply = (data, status) => json(data, status, { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' })
  if (!env.TURNSTILE_SECRET) return reply({ error: 'not-configured' }, 503)

  const userAgent = request.headers.get('User-Agent') ?? ''
  const reason = botReason({ userAgent, language: request.headers.get('Accept-Language'), asn: request.cf?.asn })
  if (reason) return reply({ error: reason }, 403)

  const body = await request.json().catch(() => null)
  if (typeof body?.token !== 'string' || body.token.length > 2048) return reply({ error: 'body' }, 400)
  if (!(await passesTurnstile(env.TURNSTILE_SECRET, body.token, request.headers.get('CF-Connecting-IP')))) {
    return reply({ error: 'turnstile' }, 403)
  }

  const now = Date.now()
  const site = new URL(origin).hostname
  await env.DB.batch([
    env.DB.prepare('INSERT INTO visits (created_at, site, path, referrer, country, device) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(now, site, cleanPath(body.path), referrerHost(body.referrer, site), request.cf?.country ?? null, deviceType(userAgent)),
    env.DB.prepare('DELETE FROM visits WHERE created_at < ?').bind(now - RETENTION_MS),
  ])
  return reply({ ok: true }, 201)
}
