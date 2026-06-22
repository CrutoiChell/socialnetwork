'use client'

import Link from 'next/link'
import { planets, sun } from '@/data/planets'
import styles from './OrbitalSystem.module.scss'

export function OrbitalSystem() {
  const orbits = [...new Set(planets.map(p => p.orbit))]

  return (
    <div className={styles.scene}>
      <div className={styles.system}>
        {/* орбитальные кольца */}
        {orbits.map(r => (
          <div key={r} className={styles.orbit} style={{ width: r * 2, height: r * 2 }} />
        ))}

        {/* солнце — не кнопка, просто декор */}
        <div
          className={styles.sun}
          style={{ width: sun.size, height: sun.size, background: sun.surface } as React.CSSProperties}
          aria-hidden="true"
        />

        {/* планеты */}
        {planets.map(p => {
          const Icon = p.icon
          return (
            <div
              key={p.id}
              className={styles.orbiter}
              style={{
                width: p.orbit * 2,
                height: p.orbit * 2,
                animationDuration: `${p.speed}s`,
                animationDelay: `-${(p.startAngle / 360) * p.speed}s`,
              }}
            >
              <div
                className={styles.planetWrapper}
                style={{
                  marginTop: -(p.size / 2),
                  marginLeft: -(p.size / 2),
                  animationDuration: `${p.speed}s`,
                  animationDelay: `-${(p.startAngle / 360) * p.speed}s`,
                }}
              >
                <Link
                  href={p.href}
                  className={styles.planet}
                  style={{
                    width: p.size,
                    height: p.size,
                    background: p.surface,
                    '--glow': p.color,
                  } as React.CSSProperties}
                  aria-label={p.label}
                >
                  <Icon size={Math.round(p.size * 0.32)} strokeWidth={1.2} />
                </Link>
                <span className={styles.planetLabel}>{p.label}</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
