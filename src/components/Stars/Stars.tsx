'use client'

import { useMemo } from 'react'
import styles from './Stars.module.scss'

export function Stars() {
  const stars = useMemo<{ top: string; left: string; duration: string }[]>(
    () =>
      Array.from({ length: 900 }, (_, i) => ({
        top: `${(i * 17) % 200}vh`,
        left: `${(i * 31) % 99}vw`,
        duration: `${2 + ((i * 13) % 30) / 10}s`,
      })),
    []
  )

  return (
    <div className={styles.container} aria-hidden="true">
      {stars.map((s, i) => (
        <span
          key={i}
          className={styles.star}
          style={{ top: s.top, left: s.left, animationDuration: s.duration }}
        />
      ))}
    </div>
  )
}
