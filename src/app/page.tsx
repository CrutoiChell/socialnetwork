'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { LoadingScreen } from '@/components/LoadingScreen/LoadingScreen'
import { OrbitalSystem } from '@/components/OrbitalSystem/OrbitalSystem'
import { InfoSection } from '@/components/InfoSection/InfoSection'
import styles from './page.module.scss'

export default function Home() {
  const { user, isLoading } = useAuth()
  const [showLoading, setShowLoading] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowLoading(false)
    }, 2000)

    return () => clearTimeout(timer)
  }, [])

  if (showLoading || isLoading) {
    return <LoadingScreen />
  }

  return (
    <>
      <div className={styles.hero}>
        <div className={styles.heroIntro}>
          <h1 className={styles.heroTitle}>Стелар</h1>
          <p className={styles.heroTagline}>Космическая социальная сеть нового поколения</p>
        </div>
        <OrbitalSystem />
        <a href="#info" className={styles.scrollDown} aria-label="Прокрутить вниз">
          <span className={styles.scrollArrow} />
        </a>
      </div>
      <div id="info">
        <InfoSection isAuthenticated={!!user} />
      </div>
    </>
  )
}
