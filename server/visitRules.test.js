import { test } from 'node:test'
import assert from 'node:assert/strict'
import { botReason, cleanPath, madridDayStart, referrerHost } from './visitRules.js'
import { hasSession, isPassword, sessionCookie } from './auth.js'

const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36'
const request = (userAgent, extra) => botReason({ userAgent, language: 'es-ES', asn: 3352, ...extra })

test('deja pasar navegadores normales', () => {
  assert.equal(request(chrome), null)
  assert.equal(request('Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [LinkedInApp]'), null)
})

test('rechaza robots declarados, automatizaciones y centros de datos', () => {
  for (const agent of [
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
    'Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)',
    'LinkedInBot/1.0 (compatible; Mozilla/5.0)',
    'WhatsApp/2.23.20.0 A',
    chrome.replace('Chrome/', 'HeadlessChrome/'),
    'curl/8.9.1',
    '',
  ]) assert.equal(request(agent), 'user-agent', agent)
  assert.equal(request(chrome, { language: null }), 'language')
  assert.equal(request(chrome, { asn: 16509 }), 'datacenter')
})

test('guarda solo la ruta y el dominio de procedencia', () => {
  assert.equal(cleanPath('/hola?correo=x#y'), '/hola')
  assert.equal(cleanPath('javascript:1'), '/')
  assert.equal(referrerHost('https://www.linkedin.com/in/alguien?x=1', 'a.dev'), 'www.linkedin.com')
  assert.equal(referrerHost('https://a.dev/otra', 'a.dev'), null)
  assert.equal(referrerHost('', 'a.dev'), null)
})

test('el día empieza a medianoche de Madrid, también con cambio de hora', () => {
  const start = (iso, days) => new Date(madridDayStart(Date.parse(iso), days)).toISOString()
  assert.equal(start('2026-01-10T23:30:00Z'), '2026-01-10T23:00:00.000Z')
  assert.equal(start('2026-07-10T12:00:00Z'), '2026-07-09T22:00:00.000Z')
  assert.equal(start('2026-03-29T12:00:00Z'), '2026-03-28T23:00:00.000Z')
  assert.equal(start('2026-10-25T12:00:00Z'), '2026-10-24T22:00:00.000Z')
  assert.equal(start('2026-07-10T12:00:00Z', 6), '2026-07-03T22:00:00.000Z')
})

test('solo valen la contraseña correcta y una sesión firmada sin caducar', async () => {
  const env = { ADMIN_PASSWORD: 'solo-para-pruebas-unitarias' }
  assert.equal(await isPassword(env, env.ADMIN_PASSWORD), true)
  for (const wrong of ['otra', '', undefined, 42]) assert.equal(await isPassword(env, wrong), false)

  const cookie = (await sessionCookie(env, 1000)).split(';')[0]
  const check = (value, now = 2000, current = env) =>
    hasSession(current, new Request('https://a.dev', { headers: { Cookie: value } }), now)
  assert.equal(await check(cookie), true)
  assert.equal(await check(cookie, Number.MAX_SAFE_INTEGER), false)
  assert.equal(await check(cookie.replace(/=\d/, '=9')), false)
  assert.equal(await check(cookie, 2000, { ADMIN_PASSWORD: 'contraseña-cambiada-despues' }), false)
  assert.equal(await check('admin_session=1.abc'), false)
})
