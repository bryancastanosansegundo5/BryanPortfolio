import { json, isSameOrigin } from '../../server/http.js'
import { clearedCookie } from '../../server/auth.js'

export const onRequestPost = ({ request }) =>
  isSameOrigin(request) ? json({ ok: true }, 200, { 'Set-Cookie': clearedCookie() }) : json({ error: 'origin' }, 403)
