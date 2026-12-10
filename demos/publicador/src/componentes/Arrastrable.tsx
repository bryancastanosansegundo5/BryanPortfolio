import type { ReactNode } from 'react'
import { useDraggable } from '@dnd-kit/core'

interface Props {
  id: string
  className: string
  titulo: string
  desactivado: boolean
  onClick: () => void
  children: ReactNode
}

/** Tarjeta de reel que se puede arrastrar (a un hueco o a la bandeja) o pulsar. */
export function Arrastrable({ id, className, titulo, desactivado, onClick, children }: Props) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id, disabled: desactivado })
  return (
    <button
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`${className} ${isDragging ? 'arrastrando' : ''}`}
      data-flip-id={id}
      onClick={onClick}
      disabled={desactivado}
      title={titulo}
    >
      {children}
    </button>
  )
}
