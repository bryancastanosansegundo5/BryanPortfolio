/** Estado que se recuerda entre aperturas de la app (en localStorage). */
import { useEffect, useState } from 'react'

export function usarGuardado<T>(clave: string, inicial: T): [T, (valor: T | ((previo: T) => T)) => void] {
  const leer = (): T => {
    try {
      const guardado = localStorage.getItem(clave)
      return guardado === null ? inicial : { ...inicial, ...JSON.parse(guardado) }
    } catch {
      return inicial
    }
  }
  const [valor, setValor] = useState<T>(leer)
  // La clave puede cambiar (p. ej. al cambiar de cuenta): se vuelve a leer.
  useEffect(() => setValor(leer()), [clave]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => localStorage.setItem(clave, JSON.stringify(valor)), [clave, valor])
  return [valor, setValor]
}
