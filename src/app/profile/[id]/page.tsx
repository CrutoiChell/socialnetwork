'use client'

import { use, useEffect } from 'react'
import { useRouter } from 'next/navigation'

/** Старый роут /profile/[id] — редиректим на канонический /users/[id]. */
export default function LegacyProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  useEffect(() => {
    router.replace(`/users/${id}`)
  }, [id, router])
  return null
}
