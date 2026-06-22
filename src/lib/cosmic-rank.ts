// stelar/src/lib/cosmic-rank.ts
// Геймификация — уровни, тиры и доступные стили имени.
// ВАЖНО: значения colorStyle и theme строго соответствуют валидаторам бэкенда:
//   colorStyle: 'tier-junk' | 'tier-dust' | 'tier-meteor' | 'tier-supernova' | 'tier-pulsar' | 'premium'
//   theme:      'DEFAULT' | 'NEBULA' | 'SUPERNOVA'

export interface Tier {
  min: number
  max: number
  name: string
  /** Системный id тира (соответствует бэкенду). */
  tier: 'junk' | 'dust' | 'meteor' | 'supernova' | 'pulsar' | 'lord'
}

export const TIERS: Tier[] = [
  { min: 0, max: 9, name: 'Космический мусор', tier: 'junk' },
  { min: 10, max: 24, name: 'Звёздная пыль', tier: 'dust' },
  { min: 25, max: 49, name: 'Метеор', tier: 'meteor' },
  { min: 50, max: 99, name: 'Сверхновая', tier: 'supernova' },
  { min: 100, max: 499, name: 'Пульсар', tier: 'pulsar' },
  { min: 500, max: 99999, name: 'Звёздный лорд', tier: 'lord' },
]

export function getTier(level: number): Tier {
  return TIERS.find((t) => level >= t.min && level <= t.max) ?? TIERS[0]
}

/** Прогресс к следующему уровню. Синхронизировано с бэком: level = floor(xp/200)+1 → 200 XP на уровень. */
export function xpProgress(xp: number, level: number): { current: number; next: number; percent: number } {
  const safeLevel = Math.max(level, 1)
  const levelStart = (safeLevel - 1) * 200
  const inLevel = Math.max(0, xp - levelStart)
  const next = 200
  const percent = Math.min(100, Math.max(0, (inLevel / next) * 100))
  return { current: inLevel, next, percent }
}

/** Цветовые стили для никнейма. Id = значение, которое уходит на бэкенд. */
export interface ColorStyle {
  id: string
  name: string
  description: string
  /** Минимальный уровень для разблокировки. */
  minLevel: number
  /** Доступен только Premium-подписчикам. */
  premiumOnly: boolean
  /** Превью-градиент для UI. */
  preview: string
}

export const COLOR_STYLES: ColorStyle[] = [
  { id: 'tier-junk',         name: 'Космический мусор', description: 'Стартовый стиль',          minLevel: 0,   premiumOnly: false, preview: 'linear-gradient(135deg, #a7adbb, #c0c5d4)' },
  { id: 'tier-dust',         name: 'Звёздная пыль',     description: 'Открывается на LVL 10',    minLevel: 10,  premiumOnly: false, preview: 'linear-gradient(135deg, #b8c5d6, #e8d5ff)' },
  { id: 'tier-meteor',       name: 'Метеор',            description: 'Открывается на LVL 25',    minLevel: 25,  premiumOnly: false, preview: 'linear-gradient(135deg, #ffaa55, #ff7733)' },
  { id: 'tier-supernova',    name: 'Сверхновая',        description: 'Открывается на LVL 50',    minLevel: 50,  premiumOnly: false, preview: 'linear-gradient(135deg, #ff2a5f, #ff7a00, #ffd166)' },
  { id: 'tier-pulsar',       name: 'Пульсар',           description: 'Открывается на LVL 100',   minLevel: 100, premiumOnly: false, preview: 'linear-gradient(120deg, #4be0ee, #00f0ff, #c79dff)' },
  { id: 'premium',           name: 'Premium-Cosmic',    description: 'Эксклюзив для Premium',    minLevel: 0,   premiumOnly: true,  preview: 'linear-gradient(120deg, #00f0ff, #9d4edd, #3b82f6, #00f0ff)' },
  { id: 'premium-cosmic',    name: 'Cosmic',            description: 'Premium · Космический',    minLevel: 0,   premiumOnly: true,  preview: 'linear-gradient(120deg, #00f0ff, #a855f7, #6366f1, #00f0ff)' },
  { id: 'premium-aurora',    name: 'Aurora',            description: 'Premium · Северное сияние',minLevel: 0,   premiumOnly: true,  preview: 'linear-gradient(120deg, #34d399, #06b6d4, #818cf8, #34d399)' },
  { id: 'premium-plasma',    name: 'Plasma',            description: 'Premium · Плазма',         minLevel: 0,   premiumOnly: true,  preview: 'linear-gradient(120deg, #f472b6, #8b5cf6, #ec4899, #f472b6)' },
  { id: 'premium-gold',      name: 'Gold',              description: 'Premium · Золото',         minLevel: 0,   premiumOnly: true,  preview: 'linear-gradient(120deg, #fde68a, #fbbf24, #f59e0b, #fde68a)' },
  { id: 'premium-stardust',  name: 'Stardust',          description: 'Premium · Звёздная пыль',  minLevel: 0,   premiumOnly: true,  preview: 'linear-gradient(120deg, #f0abfc, #c4b5fd, #67e8f9, #f0abfc)' },
  { id: 'premium-void',      name: 'Void',              description: 'Premium · Чёрная дыра',    minLevel: 0,   premiumOnly: true,  preview: 'linear-gradient(120deg, #7c3aed, #be185d, #1e1b4b, #7c3aed)' },
]

export function getStyleById(id?: string | null): ColorStyle | undefined {
  if (!id) return undefined
  return COLOR_STYLES.find((s) => s.id === id)
}

export function isStyleUnlocked(style: ColorStyle, level: number, isPremium: boolean): boolean {
  if (style.premiumOnly && !isPremium) return false
  if (style.minLevel > level) return false
  return true
}

/** Темы фона. Id = значение для бэкенда (uppercase). */
export interface ThemeOption {
  id: string
  name: string
  description: string
  premiumOnly: boolean
  minLevel: number
  preview: string
  shimmer?: boolean
}

export const THEMES: ThemeOption[] = [
  {
    id: 'DEFAULT',
    name: 'Космос',
    description: 'Базовый космический фон',
    premiumOnly: false,
    minLevel: 0,
    preview: 'radial-gradient(circle, #0b0f19, #020408)',
  },
  {
    id: 'NEBULA',
    name: 'Туманность',
    description: 'Premium-эксклюзив',
    premiumOnly: true,
    minLevel: 0,
    preview: 'radial-gradient(ellipse at 30% 30%, rgba(157, 78, 221, 0.5), #0b0f19 70%)',
  },
  {
    id: 'SUPERNOVA',
    name: 'Сверхновая',
    description: 'Premium-эксклюзив',
    premiumOnly: true,
    minLevel: 0,
    preview: 'radial-gradient(ellipse at 70% 30%, rgba(255, 100, 0, 0.5), #1a0a08 70%)',
  },
  {
    id: 'PULSAR_RING',
    name: 'Кольцо пульсара',
    description: 'Открывается на LVL 100',
    premiumOnly: false,
    minLevel: 100,
    preview: 'radial-gradient(ellipse at 50% 50%, rgba(0, 240, 255, 0.4), #050a14 65%)',
  },
  {
    id: 'AURORA_DEEP',
    name: 'Глубокая аврора',
    description: 'Premium-эксклюзив',
    premiumOnly: true,
    minLevel: 0,
    preview: 'linear-gradient(160deg, #0a1f2e 0%, rgba(52, 211, 153, 0.4) 35%, rgba(99, 102, 241, 0.45) 70%, #0a0a1a 100%)',
  },
  {
    id: 'VOID_HORIZON',
    name: 'Горизонт пустоты',
    description: 'Premium · Shimmer',
    premiumOnly: true,
    minLevel: 0,
    shimmer: true,
    preview: 'linear-gradient(120deg, #1e0a3a, #6b21a8, #1e1b4b, #1e0a3a)',
  },
]

export function isThemeUnlocked(theme: ThemeOption, level: number, isPremium: boolean): boolean {
  if (theme.premiumOnly && !isPremium) return false
  if (theme.minLevel > level) return false
  return true
}

/** Пресеты баннеров профиля. Сохраняются на бэке как `preset:<id>`. */
export interface BannerPreset {
  id: string
  name: string
  description: string
  premiumOnly: boolean
  minLevel: number
  preview: string
  shimmer?: boolean
}

export const BANNER_PRESETS: BannerPreset[] = [
  {
    id: 'cosmic-dawn',
    name: 'Космический рассвет',
    description: 'Доступен по умолчанию',
    premiumOnly: false,
    minLevel: 1,
    preview: 'linear-gradient(135deg, #1e3a8a 0%, #0ea5e9 50%, #06b6d4 100%)',
  },
  {
    id: 'meteor-storm',
    name: 'Метеоритный шторм',
    description: 'Открывается на LVL 30',
    premiumOnly: false,
    minLevel: 30,
    preview: 'linear-gradient(135deg, #7f1d1d 0%, #ea580c 50%, #fbbf24 100%)',
  },
  {
    id: 'pulsar-flare',
    name: 'Вспышка пульсара',
    description: 'Открывается на LVL 100',
    premiumOnly: false,
    minLevel: 100,
    preview: 'linear-gradient(135deg, #312e81 0%, #06b6d4 40%, #f0abfc 100%)',
  },
  {
    id: 'nebula-mirage',
    name: 'Мираж туманности',
    description: 'Premium-эксклюзив',
    premiumOnly: true,
    minLevel: 0,
    preview: 'linear-gradient(135deg, rgba(168, 85, 247, 0.95), rgba(236, 72, 153, 0.85) 50%, rgba(99, 102, 241, 0.9))',
  },
  {
    id: 'aurora-curtain',
    name: 'Занавес авроры',
    description: 'Premium-эксклюзив',
    premiumOnly: true,
    minLevel: 0,
    preview: 'linear-gradient(135deg, #064e3b 0%, #34d399 35%, #06b6d4 65%, #818cf8 100%)',
  },
  {
    id: 'cosmic-shimmer',
    name: 'Космический перелив',
    description: 'Premium · Shimmer',
    premiumOnly: true,
    minLevel: 0,
    shimmer: true,
    preview: 'linear-gradient(120deg, #00f0ff, #a855f7, #f472b6, #fbbf24, #00f0ff)',
  },
]

export function isBannerUnlocked(banner: BannerPreset, level: number, isPremium: boolean): boolean {
  if (banner.premiumOnly && !isPremium) return false
  if (banner.minLevel > level) return false
  return true
}

export function getBannerPresetById(id: string): BannerPreset | undefined {
  return BANNER_PRESETS.find((b) => b.id === id)
}
