/** Reglas del texto publicado, compartidas por la interfaz y el proceso principal. */
export const LIMITE_TITULO_YT = 100

/** Primera línea de la descripción, recortada por caracteres (no parte emojis). */
export const tituloYoutube = (texto: string): string =>
  [...texto.trim().split('\n')[0]].slice(0, LIMITE_TITULO_YT).join('').trimEnd()
