/** Paleta y tipografía configurables. Cada color se expone como variable CSS (--fondo, --acento…). */

export type ClaveColor =
  | 'fondo' | 'superficie' | 'superficieAlta' | 'linea' | 'texto' | 'textoSuave'
  | 'acento' | 'secundario' | 'correcto' | 'error'

export type Colores = Record<ClaveColor, string>

export interface Apariencia {
  tema: string
  colores: Colores
  fuente: string
  tamano: number
}

export const COLORES: { clave: ClaveColor; etiqueta: string }[] = [
  { clave: 'fondo', etiqueta: 'Fondo' },
  { clave: 'superficie', etiqueta: 'Paneles' },
  { clave: 'superficieAlta', etiqueta: 'Paneles elevados' },
  { clave: 'linea', etiqueta: 'Bordes' },
  { clave: 'texto', etiqueta: 'Texto' },
  { clave: 'textoSuave', etiqueta: 'Texto secundario' },
  { clave: 'acento', etiqueta: 'Acento principal' },
  { clave: 'secundario', etiqueta: 'Horas y enlaces' },
  { clave: 'correcto', etiqueta: 'Programado' },
  { clave: 'error', etiqueta: 'Error' }
]

export const TEMAS: Record<string, { nombre: string; colores: Colores }> = {
  noche: {
    nombre: 'Noche',
    colores: {
      fondo: '#1C1830', superficie: '#27223F', superficieAlta: '#332D52', linea: '#3E375F',
      texto: '#EEEAF8', textoSuave: '#A69FC4', acento: '#FF6A2B', secundario: '#B9A9FF',
      correcto: '#46D9A4', error: '#FF5577'
    }
  },
  grafito: {
    nombre: 'Grafito',
    colores: {
      fondo: '#17191C', superficie: '#202328', superficieAlta: '#2B2F36', linea: '#363B44',
      texto: '#ECEEF1', textoSuave: '#9AA1AC', acento: '#FFB020', secundario: '#7CC4FF',
      correcto: '#4ADE80', error: '#FF6B6B'
    }
  },
  oceano: {
    nombre: 'Océano',
    colores: {
      fondo: '#0F2230', superficie: '#16303F', superficieAlta: '#1E3D4F', linea: '#2A4B5E',
      texto: '#E8F3F7', textoSuave: '#8FB1BF', acento: '#FF7A59', secundario: '#5EE6D0',
      correcto: '#7BE495', error: '#FF5C7A'
    }
  },
  claro: {
    nombre: 'Claro',
    colores: {
      fondo: '#F4F3FA', superficie: '#FFFFFF', superficieAlta: '#E9E6F5', linea: '#D9D4EC',
      texto: '#1E1A33', textoSuave: '#6B6488', acento: '#F2541B', secundario: '#6A4CF0',
      correcto: '#12A877', error: '#E23A5E'
    }
  },
  neon: {
    nombre: 'Neón',
    colores: {
      fondo: '#030407', superficie: '#0C0E16', superficieAlta: '#151826', linea: '#23273A',
      texto: '#F2F3F8', textoSuave: '#8B90A6', acento: '#00FFED', secundario: '#C77DFF',
      correcto: '#4ADE80', error: '#FF5C8A'
    }
  },
  lima: {
    nombre: 'Lima',
    colores: {
      fondo: '#0B0B10', superficie: '#15151D', superficieAlta: '#1E1E28', linea: '#2A2A35',
      texto: '#EDEDF2', textoSuave: '#9293A6', acento: '#C6F432', secundario: '#9B85FF',
      correcto: '#4ADE80', error: '#FF5D6C'
    }
  },
  cyberpunk: {
    nombre: 'Cyberpunk',
    colores: {
      fondo: '#0D0221', superficie: '#190A35', superficieAlta: '#251248', linea: '#3A1C6A',
      texto: '#F5F0FF', textoSuave: '#A99BC9', acento: '#FCEE0A', secundario: '#00F0FF',
      correcto: '#39FF14', error: '#FF2A6D'
    }
  }
}

export const FUENTES: { id: string; nombre: string; familia: string }[] = [
  { id: 'bricolage', nombre: 'Bricolage Grotesque', familia: "'Bricolage Grotesque Variable'" },
  { id: 'onest', nombre: 'Onest', familia: "'Onest Variable'" },
  { id: 'space', nombre: 'Space Grotesk', familia: "'Space Grotesk Variable'" },
  { id: 'manrope', nombre: 'Manrope', familia: "'Manrope Variable'" },
  { id: 'outfit', nombre: 'Outfit', familia: "'Outfit Variable'" },
  { id: 'sistema', nombre: 'Segoe UI (sistema)', familia: "'Segoe UI Variable Text', 'Segoe UI'" }
]

export const TAMANO_MIN = 13
export const TAMANO_MAX = 18

export const APARIENCIA_INICIAL: Apariencia = {
  tema: 'noche',
  colores: TEMAS.noche.colores,
  fuente: 'bricolage',
  tamano: 15
}

/** Completa una apariencia guardada con los valores por defecto (por si faltan claves). */
export const normalizar = (a?: Partial<Apariencia>): Apariencia => ({
  ...APARIENCIA_INICIAL,
  ...a,
  colores: { ...APARIENCIA_INICIAL.colores, ...a?.colores }
})

export const familiaDe = (id: string) => (FUENTES.find((f) => f.id === id) ?? FUENTES[0]).familia

/** Luminancia aproximada para decidir si el tema es claro u oscuro. */
export function esClaro(hex: string): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6
}
