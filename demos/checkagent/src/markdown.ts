/** Markdown de las respuestas a HTML seguro (el HTML crudo se muestra como texto). */
import { marked } from 'marked'
import DOMPurify from 'dompurify'

const escapar = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const icono = (d: string) => `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`
/** Bloque de código con botones de copiar y editar (los atiende `Burbuja` por delegación de eventos). */
const codigo = ({ text }: { text: string }) => `<pre><span class="cod-acciones"><button data-accion="copiar" title="Copiar">${icono('M8 8h11v11H8zM5 16V5h11')}</button><button data-accion="editar" title="Editar">${icono('M4 20h4L20 8l-4-4L4 16zM14 6l4 4')}</button></span><code>${escapar(text)}</code></pre>`

marked.use({ gfm: true, breaks: true, renderer: { html: ({ text }) => escapar(text), code: codigo } })

const cache = new Map<string, string>()
/** Con caché: durante el streaming solo se vuelve a procesar el bloque que cambia. DOMPurify quita enlaces `javascript:` y similares. */
export const aHtml = (texto: string) => {
  let html = cache.get(texto)
  if (html === undefined) {
    html = DOMPurify.sanitize(marked.parse(texto, { async: false }) as string, { ADD_ATTR: ['data-accion'], USE_PROFILES: { html: true, svg: true } })
    if (cache.size > 300) cache.delete(cache.keys().next().value!)
    cache.set(texto, html)
  }
  return html
}
