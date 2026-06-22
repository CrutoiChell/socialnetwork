'use client'

import { Text } from '@mantine/core'
import { getTier, getStyleById, isStyleUnlocked } from '@/lib/cosmic-rank'
import styles from './UserLevelBadge.module.scss'

interface UserLevelBadgeProps {
  username: string
  level?: number | null
  isPremium?: boolean
  selectedColorStyle?: string | null
  hideBadge?: boolean
  size?: 'xs' | 'sm' | 'md' | 'lg'
}

export function UserLevelBadge({
  username,
  level,
  isPremium = false,
  selectedColorStyle,
  hideBadge = false,
  size = 'sm',
}: UserLevelBadgeProps) {
  const lvl = level ?? 0
  const tier = getTier(lvl)

  // Применяемый стиль: либо выбранный (если разблокирован), либо тир
  const chosen = getStyleById(selectedColorStyle)
  const finalStyleId =
    chosen && isStyleUnlocked(chosen, lvl, isPremium)
      ? chosen.id
      : `tier-${tier.tier}`

  const tierClass = styles[`tier${tier.tier.charAt(0).toUpperCase()}${tier.tier.slice(1)}`] ?? ''

  return (
    <span className={styles.inline}>
      <Text
        size={size}
        truncate="end"
        component="span"
        className={`${styles.username} cosmic-name cosmic-name--${finalStyleId}`}
        fw={700}
      >
        {username}
      </Text>
      {!hideBadge && (
        <span className={`${styles.badge} ${tierClass}`}>
          LVL {lvl} · {tier.name}
        </span>
      )}
    </span>
  )
}
