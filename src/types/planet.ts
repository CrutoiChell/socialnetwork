import type { LucideIcon } from 'lucide-react'

export type Planet = {
  id: string
  label: string
  href: string
  orbit: number
  size: number
  speed: number
  startAngle: number
  color: string
  icon: LucideIcon
  // уникальный CSS-градиент для поверхности планеты
  surface: string
}
