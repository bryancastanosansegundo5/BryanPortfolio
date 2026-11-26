// Reglas para decidir si una petición parece de una persona y qué se guarda de ella.
const BOT_AGENT = /bot\b|bot[/;)-]|crawl|spider|slurp|headless|lighthouse|pagespeed|inspectiontool|google-|mediapartners|facebookexternalhit|^whatsapp|preview|monitor|uptime|curl|wget|python|httpclient|java\/|go-http|axios|node-fetch|phantom|selenium|playwright|puppeteer/i

// Redes de centros de datos. No incluye Cloudflare (13335): por ahí salen WARP y el Relay privado de iCloud.
const DATACENTER_ASNS = new Set([
  16509, 14618, // Amazon AWS
  15169, 396982, // Google y Google Cloud
  8075, // Microsoft
  14061, // DigitalOcean
  16276, // OVH
  24940, // Hetzner
  63949, // Linode
  20473, // Vultr
  31898, // Oracle Cloud
  45102, 37963, // Alibaba
  132203, 45090, // Tencent
  51167, // Contabo
  12876, // Scaleway
  32934, // Meta
])

export function botReason({ userAgent, language, asn }) {
  if (!userAgent || BOT_AGENT.test(userAgent)) return 'user-agent'
  if (!language) return 'language'
  if (DATACENTER_ASNS.has(Number(asn))) return 'datacenter'
  return null
}

export const deviceType = (userAgent) => (/mobi|android|iphone|ipad/i.test(userAgent) ? 'móvil' : 'ordenador')

export const cleanPath = (value) =>
  typeof value === 'string' && value.startsWith('/') ? value.split(/[?#]/)[0].slice(0, 200) : '/'

// Solo el dominio de procedencia, y nada si viene del propio portfolio.
export function referrerHost(value, ownHost) {
  try {
    const { hostname, protocol } = new URL(value)
    return protocol.startsWith('http') && hostname !== ownHost ? hostname.slice(0, 200) : null
  } catch {
    return null
  }
}

const madridParts = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Madrid', hourCycle: 'h23',
  year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
})

function madridOffset(time) {
  const p = Object.fromEntries(madridParts.formatToParts(time).map(({ type, value }) => [type, Number(value)]))
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(time / 1000) * 1000
}

// Instante UTC en que empezó en Madrid el día de `now`, o el de `daysAgo` días antes.
export function madridDayStart(now, daysAgo = 0) {
  const local = new Date(now + madridOffset(now))
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - daysAgo)
  return midnight - madridOffset(midnight - madridOffset(midnight))
}
