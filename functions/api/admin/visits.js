import { json } from '../../../server/http.js'
import { madridDayStart } from '../../../server/visitRules.js'

const PAGE_SIZE = 50

export async function onRequestGet({ request, env }) {
  const before = Number(new URL(request.url).searchParams.get('before')) || Number.MAX_SAFE_INTEGER
  const now = Date.now()
  const [totals, page] = await env.DB.batch([
    env.DB.prepare(`SELECT COUNT(*) AS month,
        COALESCE(SUM(created_at >= ?1), 0) AS today,
        COALESCE(SUM(created_at >= ?2), 0) AS week
      FROM visits WHERE created_at >= ?3`)
      .bind(madridDayStart(now), madridDayStart(now, 6), madridDayStart(now, 29)),
    // El id crece con cada inserción, así que sirve de cursor.
    env.DB.prepare('SELECT * FROM visits WHERE id < ? ORDER BY id DESC LIMIT ?').bind(before, PAGE_SIZE + 1),
  ])
  const visits = page.results.slice(0, PAGE_SIZE)
  return json({
    totals: totals.results[0],
    visits,
    next: page.results.length > PAGE_SIZE ? visits.at(-1).id : null,
  })
}
