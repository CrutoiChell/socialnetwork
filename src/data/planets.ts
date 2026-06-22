import type { Planet } from '@/types/planet'
import { UserPlus, Rss, MessageCircle, Info, LogIn } from 'lucide-react'

export const sun = {
  size: 130,
  // холодное голубовато-белое ядро в общей палитре проекта
  surface: `radial-gradient(
    circle at 45% 40%,
    #ecf6ff 0%,
    #b7d5ff 30%,
    #5f7fb2 64%,
    #22324a 100%
  )`,
}

export const planets: Planet[] = [
  {
    // Entry — ледяная, светлый графит
    id: 'entry',
    label: 'Вход',
    href: '/auth',
    orbit: 200,
    size: 88,
    speed: 50,
    startAngle: 60,
    color: '#9fd2ff',
    icon: LogIn,
    surface: `radial-gradient(
      circle at 38% 30%,
      #d8ecff 0%,
      #8eb9ea 30%,
      #3d6293 65%,
      #13253d 100%
    )`,
  },
  {
    // Start — газовый гигант, тёмно-серый
    id: 'start',
    label: 'Старт',
    href: '/auth',
    orbit: 300,
    size: 80,
    speed: 75,
    startAngle: 200,
    color: '#d3b6ff',
    icon: UserPlus,
    surface: `radial-gradient(
      ellipse at 40% 45%,
      #a18cc8 0%,
      #6a5b8e 40%,
      #352f50 75%,
      #171429 100%
    )`,
  },
  {
    // Feed — изумрудно-бирюзовая, живая зелёная планета
    id: 'feed',
    label: 'Лента',
    href: '/feed',
    orbit: 390,
    size: 72,
    speed: 100,
    startAngle: 130,
    color: '#7eebc0',
    icon: Rss,
    surface: `radial-gradient(
      circle at 55% 35%,
      #a8f0d6 0%,
      #5fb89a 35%,
      #2d6e5c 70%,
      #11302a 100%
    )`,
  },
  {
    // Pulse — тёплая янтарно-коралловая, заметно выделяется на фоне холодных
    id: 'pulse',
    label: 'Чат',
    href: '/chat',
    orbit: 475,
    size: 64,
    speed: 130,
    startAngle: 300,
    color: '#ffb685',
    icon: MessageCircle,
    surface: `radial-gradient(
      circle at 42% 42%,
      #ffd9b3 0%,
      #e8a06a 40%,
      #a8643a 75%,
      #4a2a1a 100%
    )`,
  },
  {
    // Info — мягкая розово-сиреневая, тёплый акцент
    id: 'info',
    label: 'О нас',
    href: '/about',
    orbit: 555,
    size: 56,
    speed: 170,
    startAngle: 20,
    color: '#ff9ecf',
    icon: Info,
    surface: `radial-gradient(
      circle at 35% 38%,
      #ffd6ec 0%,
      #e88fc0 38%,
      #a8527f 72%,
      #4a2240 100%
    )`,
  },
]
