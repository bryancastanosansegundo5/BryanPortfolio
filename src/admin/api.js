const MESSAGES = {
  password: 'Contraseña incorrecta.',
  'too-many': 'Demasiados intentos. Espera 15 minutos.',
  'not-configured': 'Falta configurar la contraseña en el servidor (mínimo 16 caracteres).',
}

export async function api(path, body) {
  const response = await fetch(`/api/${path}`, body === undefined ? undefined : { method: 'POST', body: JSON.stringify(body) })
  const data = await response.json().catch(() => null)
  if (response.ok && data) return data
  const error = new Error(MESSAGES[data?.error] ?? 'No se ha podido conectar con el servidor.')
  error.status = response.status
  error.code = data?.error
  throw error
}
