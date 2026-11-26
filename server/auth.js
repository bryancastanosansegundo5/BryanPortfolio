// Acceso de un único administrador: contraseña en un secreto y sesión firmada, sin estado.
const SESSION_SECONDS = 7 * 24 * 60 * 60
const COOKIE = 'admin_session'
const encoder = new TextEncoder()

export const isConfigured = (env) => (env.ADMIN_PASSWORD?.length ?? 0) >= 16

const importKey = (secret) =>
  crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])

export async function sign(secret, message) {
  const signature = await crypto.subtle.sign('HMAC', await importKey(secret), encoder.encode(message))
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

// `crypto.subtle.verify` compara en tiempo constante.
async function matches(secret, message, signature) {
  if (!/^[0-9a-f]{64}$/.test(signature)) return false
  const bytes = Uint8Array.from(signature.match(/../g), (pair) => parseInt(pair, 16))
  return crypto.subtle.verify('HMAC', await importKey(secret), bytes, encoder.encode(message))
}

// Se comparan las firmas de ambas contraseñas, no el texto.
export async function isPassword(env, candidate) {
  if (typeof candidate !== 'string') return false
  return matches(env.ADMIN_PASSWORD, `password:${env.ADMIN_PASSWORD}`, await sign(env.ADMIN_PASSWORD, `password:${candidate}`))
}

const cookie = (value, maxAge) =>
  `${COOKIE}=${value}; Path=/api; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`

export async function sessionCookie(env, now = Date.now()) {
  const expires = now + SESSION_SECONDS * 1000
  return cookie(`${expires}.${await sign(env.ADMIN_PASSWORD, `session:${expires}`)}`, SESSION_SECONDS)
}

export const clearedCookie = () => cookie('', 0)

export async function hasSession(env, request, now = Date.now()) {
  const found = request.headers.get('Cookie')?.match(new RegExp(`(?:^|; )${COOKIE}=(\\d+)\\.([0-9a-f]+)`))
  if (!found || !isConfigured(env) || Number(found[1]) <= now) return false
  return matches(env.ADMIN_PASSWORD, `session:${found[1]}`, found[2])
}
