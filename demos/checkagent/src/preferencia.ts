/** Estado que sobrevive entre sesiones (localStorage). */
import { useEffect, useState } from 'react'

export function usarPreferencia<T>(clave: string, inicial: T) {
  const [valor, setValor] = useState<T>(() => JSON.parse(localStorage.getItem(clave) ?? 'null') ?? inicial)
  useEffect(() => localStorage.setItem(clave, JSON.stringify(valor)), [clave, valor])
  return [valor, setValor] as const
}
