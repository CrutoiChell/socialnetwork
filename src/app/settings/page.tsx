'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/** Настройки находятся в профиле — редиректим. */
export default function SettingsPage() {
  const router = useRouter()
  useEffect(() => { router.replace('/profile') }, [router])
  return null
}
