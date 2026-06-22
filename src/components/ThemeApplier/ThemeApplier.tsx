'use client'

import { useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

/** Применяет выбранную пользователем тему через data-attribute на body. */
export function ThemeApplier() {
  const { user } = useAuth()

  useEffect(() => {
    const theme = user?.selectedTheme ?? 'default'
    if (typeof document === 'undefined') return
    document.body.setAttribute('data-theme', theme.toLowerCase())
    return () => {
      document.body.removeAttribute('data-theme')
    }
  }, [user?.selectedTheme])

  return null
}
