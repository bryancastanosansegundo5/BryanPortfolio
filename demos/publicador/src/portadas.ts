/** Portadas ficticias 9:16: cartel con titular y un muñeco, generadas como SVG (data URL). */
const PALETAS = [
  ['#FF6A2B', '#FFD166'], ['#7B5CFF', '#C9B8FF'], ['#12A877', '#B5F2D8'], ['#E23A5E', '#FFC2D1'],
  ['#2B8CFF', '#B9DBFF'], ['#F5B700', '#FFF0B0'], ['#00A8A8', '#B0F0EE'], ['#9B3DD6', '#EBC8FF']
]

export function portadaSvg(titular: string, indice: number): string {
  const [fondo, claro] = PALETAS[indice % PALETAS.length]
  const palabras = titular.split(' ')
  const lineas = palabras.length > 2 ? [palabras.slice(0, 2).join(' '), palabras.slice(2).join(' ')] : [titular]
  const texto = lineas.map((l, i) => `<text x="135" y="${95 + i * 40}" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="32" fill="#fff" stroke="#00000055" stroke-width="1">${l.toUpperCase()}</text>`).join('')
  const forma = indice % 2
    ? `<rect x="85" y="370" width="100" height="100" rx="14" fill="${claro}" opacity=".5" transform="rotate(12 135 420)"/>`
    : `<circle cx="135" cy="420" r="60" fill="${claro}" opacity=".5"/>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 270 480">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${fondo}"/><stop offset="1" stop-color="${claro}"/></linearGradient></defs>
<rect width="270" height="480" fill="url(#g)"/>
<circle cx="230" cy="40" r="70" fill="#fff" opacity=".12"/>
${texto}
${forma}
<rect x="105" y="300" width="60" height="85" rx="26" fill="#27223f"/>
<circle cx="135" cy="268" r="38" fill="#ffd9b0"/>
<circle cx="122" cy="262" r="5" fill="#27223f"/><circle cx="148" cy="262" r="5" fill="#27223f"/>
<path d="M119 280 Q135 295 151 280" stroke="#27223f" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M97 255 Q135 205 173 255 Q135 235 97 255Z" fill="#27223f"/>
<path d="M105 320 L70 285 M165 320 L200 285" stroke="#27223f" stroke-width="12" stroke-linecap="round"/>
</svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
