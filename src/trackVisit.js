// Registra una visita por sesión de pestaña, solo si parece de una persona:
// página visible 5 s seguidos, alguna interacción y Turnstile superado.
export const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY
const ENDPOINT = import.meta.env.VITE_VISIT_ENDPOINT || '/api/visit'
const MIN_VISIBLE_MS = 5000
const SENT = 'visit-sent'
const OPT_OUT = 'visit-opt-out'
// `scroll` queda fuera: el navegador y las animaciones también lo disparan.
const HUMAN_EVENTS = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown']

// «?no-contar» excluye este navegador en este dominio y «?contar» lo vuelve a incluir.
function isExcluded() {
  const params = new URLSearchParams(location.search)
  if (params.has('no-contar')) localStorage.setItem(OPT_OUT, '1')
  if (params.has('contar')) localStorage.removeItem(OPT_OUT)
  return localStorage.getItem(OPT_OUT) !== null || sessionStorage.getItem(SENT) !== null
}

function whenHuman(callback) {
  let interacted = false
  let visibleEnough = false
  let timer

  const check = () => {
    if (!interacted || !visibleEnough) return
    HUMAN_EVENTS.forEach((type) => removeEventListener(type, onInteraction))
    document.removeEventListener('visibilitychange', onVisibility)
    callback()
  }
  const onInteraction = (event) => {
    if (!event.isTrusted) return
    interacted = true
    check()
  }
  const onVisibility = () => {
    clearTimeout(timer)
    if (visibleEnough || document.visibilityState !== 'visible') return
    timer = setTimeout(() => { visibleEnough = true; check() }, MIN_VISIBLE_MS)
  }

  HUMAN_EVENTS.forEach((type) => addEventListener(type, onInteraction, { passive: true }))
  document.addEventListener('visibilitychange', onVisibility)
  onVisibility()
}

// Turnstile solo se carga cuando el resto de condiciones ya se cumplen.
function getTurnstileToken() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.onerror = reject
    script.onload = () => {
      const container = document.body.appendChild(document.createElement('div'))
      container.style.cssText = 'position:fixed;left:0;bottom:0;z-index:50'
      window.turnstile.render(container, { sitekey: turnstileSiteKey, callback: resolve, 'error-callback': reject })
    }
    document.head.appendChild(script)
  })
}

export function trackVisit() {
  // Sin clave configurada no se registra nada.
  if (!turnstileSiteKey || navigator.webdriver) return
  try {
    if (isExcluded()) return
  } catch {
    return // almacenamiento bloqueado: no se puede respetar la exclusión
  }
  const visit = { path: location.pathname, referrer: document.referrer }

  whenHuman(async () => {
    try {
      const token = await getTurnstileToken()
      // Cuerpo como texto plano: así el envío desde Vercel no necesita petición previa CORS.
      const response = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify({ ...visit, token }), keepalive: true })
      if (response.ok) sessionStorage.setItem(SENT, '1')
    } catch {
      // Una visita sin registrar nunca debe afectar a la web.
    }
  })
}
