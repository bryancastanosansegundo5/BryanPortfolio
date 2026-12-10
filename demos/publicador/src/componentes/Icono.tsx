/**
 * Icono de la app: un «play» del que salen tres destinos (Instagram, TikTok, YouTube).
 * Usa los colores del tema; recursos/icono.svg es la misma figura con la paleta por defecto.
 */
export function Icono({ tamano = 40 }: { tamano?: number }) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 1024 1024" aria-hidden>
      <rect width="1024" height="1024" rx="232" fill="var(--acento)" />
      <path d="M276 318 L276 706 L576 512 Z" fill="var(--fondo)" stroke="var(--fondo)"
        strokeWidth="84" strokeLinejoin="round" />
      <circle cx="712" cy="352" r="50" fill="var(--fondo)" opacity="0.45" />
      <circle cx="762" cy="512" r="50" fill="var(--fondo)" opacity="0.7" />
      <circle cx="712" cy="672" r="50" fill="var(--fondo)" />
    </svg>
  )
}
