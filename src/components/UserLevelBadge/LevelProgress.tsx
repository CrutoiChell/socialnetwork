'use client'

import { Text, Progress, Group, ThemeIcon } from '@mantine/core'
import { Sparkles } from 'lucide-react'
import { getTier, xpProgress } from '@/lib/cosmic-rank'
import styles from './LevelProgress.module.scss'

interface LevelProgressProps {
  level: number
  xp: number
  compact?: boolean
}

export function LevelProgress({ level, xp, compact = false }: LevelProgressProps) {
  const tier = getTier(level)
  const { current, next, percent } = xpProgress(xp, level)
  const remaining = Math.max(0, next - current)

  return (
    <div className={`${styles.wrap} ${compact ? styles.compact : ''}`}>
      <Group gap="sm" mb={6}>
        <ThemeIcon
          size={compact ? 28 : 36}
          radius="xl"
          variant="gradient"
          gradient={{ from: 'cyan', to: 'blue', deg: 45 }}
          className={styles.icon}
        >
          <Sparkles size={compact ? 14 : 18} />
        </ThemeIcon>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Group gap="xs" justify="space-between" wrap="nowrap">
            <Text size={compact ? 'xs' : 'sm'} fw={700} className={styles.tierName}>
              LVL {level} · {tier.name}
            </Text>
            <Text size="xs" c="dimmed">
              {current} / {next} XP
            </Text>
          </Group>
          <Text size="xs" c="dimmed">
            До следующего уровня: {remaining} XP
          </Text>
        </div>
      </Group>
      <Progress
        value={percent}
        size={compact ? 'sm' : 'md'}
        radius="xl"
        className={styles.bar}
        striped
        animated
      />
    </div>
  )
}
