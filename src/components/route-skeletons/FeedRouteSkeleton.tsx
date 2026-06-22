'use client'

import { Card, Skeleton, Group, Stack, Container, Paper, Text } from '@mantine/core'
import styles from '@/app/feed/page.module.scss'

/** Высоты фиксированы по индексу — без Math.random (стабильный SSR/гидрация). */
const imageSkeletonHeights = [200, 180, 220, 190, 200, 175, 210, 195, 205]

export function FeedRouteSkeleton() {
  return (
    <div className={`${styles.page} ${styles.visible}`}>
      <Container size="xl" className={styles.container}>
        <Stack gap="lg">
          <Skeleton height={44} radius="xl" />
          <div className={styles.gridLayout}>
            {Array.from({ length: 9 }).map((_, i) => (
              <Card 
                key={`sk-${i}`} 
                className={`${styles.postCard} ${i === 0 ? styles.featuredPost : ''}`}
                p="md" 
                radius="xl"
              >
                <Group mb="md" wrap="nowrap">
                  <Skeleton height={40} circle />
                  <div style={{ flex: 1 }}>
                    <Skeleton height={12} width="60%" mb={6} />
                    <Skeleton height={10} width="40%" />
                  </div>
                </Group>
                {i % 2 === 0 && (
                  <Skeleton
                    height={imageSkeletonHeights[i % imageSkeletonHeights.length]}
                    radius="md"
                    mb="md"
                  />
                )}
                <Skeleton height={60} radius="md" />
                <Skeleton height={20} radius="md" mt="sm" />
              </Card>
            ))}
          </div>
        </Stack>
      </Container>
    </div>
  )
}
