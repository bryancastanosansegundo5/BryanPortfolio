// Todo lo que cuelgue de /api/admin exige sesión.
import { json } from '../../../server/http.js'
import { hasSession } from '../../../server/auth.js'

export const onRequest = async ({ request, env, next }) =>
  (await hasSession(env, request)) ? next() : json({ error: 'unauthorized' }, 401)
