'use client'

import { Skeleton } from '@mantine/core'
import styles from '@/app/chat/page.module.scss'

export function ChatRouteSkeleton() {
  return (
    <div className={styles.page}>
      <Skeleton height={48} width={280} radius={14} />
      <div className={styles.chatContainer}>
        <div className={styles.usersList}>
          <Skeleton height={22} width="55%" mb="lg" />
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} height={44} radius={12} mb="sm" />
          ))}
        </div>
        <div className={styles.chatArea}>
          <Skeleton height={56} />
          <div className={styles.messages}>
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} height={48 + (i % 3) * 16} radius="md" />
            ))}
          </div>
          <div className={styles.inputArea}>
            <Skeleton style={{ flex: 1 }} height={44} radius={12} />
            <Skeleton w={120} height={44} radius={12} />
          </div>
        </div>
      </div>
    </div>
  )
}
