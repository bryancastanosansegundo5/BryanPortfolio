/** Asignación de fechas a partir de las horas diarias. Se usa en ambos procesos. */

const MARGEN_MINIMO_MS = 30 * 60 * 1000 // TikTok y Meta exigen programar con antelación

/** Fecha local → «AAAA-MM-DDTHH:MM». */
export function aIsoLocal(fecha: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${fecha.getFullYear()}-${p(fecha.getMonth() + 1)}-${p(fecha.getDate())}T${p(fecha.getHours())}:${p(fecha.getMinutes())}`
}

export function inicioPorDefecto(ultima: string | null): Date {
  const minimo = new Date(Date.now() + MARGEN_MINIMO_MS)
  if (!ultima) return minimo
  const siguiente = new Date(new Date(ultima).getTime() + 60_000)
  return siguiente > minimo ? siguiente : minimo
}

export function asignar(cantidad: number, inicio: Date, horas: string[]): Date[] {
  const ordenadas = [...horas].filter((h) => /^\d{1,2}:\d{2}$/.test(h)).sort()
  if (!ordenadas.length) return []
  const fechas: Date[] = []
  const dia = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate())
  while (fechas.length < cantidad) {
    for (const h of ordenadas) {
      const [hh, mm] = h.split(':').map(Number)
      const cuando = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), hh, mm)
      if (cuando >= inicio && fechas.length < cantidad) fechas.push(cuando)
    }
    dia.setDate(dia.getDate() + 1)
  }
  return fechas
}
