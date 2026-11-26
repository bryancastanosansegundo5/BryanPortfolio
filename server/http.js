export const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } })

export const isSameOrigin = (request) => request.headers.get('Origin') === new URL(request.url).origin
