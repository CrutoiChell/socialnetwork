'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Stack, Paper, Title, Text, Avatar, Group, Button, Card, Center, Loader, Badge,
} from '@mantine/core'
import {
  Bell, Heart, MessageCircle, UserPlus, AtSign, CheckCheck, Repeat2, Sparkles, ShieldAlert, Rocket,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuth } from '@/contexts/AuthContext'
import { useGetNotificationsQuery, useMarkAllNotificationsReadMutation } from '@/store/api'
import styles from './page.module.scss'

type NotifType = 'LIKE' | 'COMMENT' | 'FOLLOW' | 'MENTION' | 'VOTE' | 'REPOST' | string

const TYPE_ICON: Record<string, typeof Heart> = {
  LIKE: Heart,
  COMMENT: MessageCircle,
  FOLLOW: UserPlus,
  MENTION: AtSign,
  VOTE: CheckCheck,
  REPOST: Repeat2,
  WARNING: ShieldAlert,
  BOOST_ENDED: Rocket,
}

const TYPE_TONE: Record<string, string> = {
  LIKE: 'pink',
  COMMENT: 'cyan',
  FOLLOW: 'blue',
  MENTION: 'violet',
  VOTE: 'green',
  REPOST: 'green',
  WARNING: 'orange',
  BOOST_ENDED: 'grape',
}

export default function NotificationsPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const { data, isLoading: loading } = useGetNotificationsQuery(undefined, { skip: !user })
  const [markAll, { isLoading: marking }] = useMarkAllNotificationsReadMutation()

  useEffect(() => {
    if (!isLoading && !user) router.push('/auth')
  }, [user, isLoading, router])

  if (isLoading || !user) return null

  const list = data?.notifications ?? []
  const unreadCount = data?.unreadCount ?? 0
  const hasUnread = unreadCount > 0

  const beaconColor = hasUnread ? '#00f0ff' : '#a855f7'
  const beaconSpeed = hasUnread ? 1.4 : 2.6

  return (
    <div className={styles.page}>
      <div className={styles.wrapper}>
        <Stack gap="lg">
          <Paper p="xl" radius="xl" className={styles.header}>
            <Group justify="space-between" align="center" wrap="nowrap">
              <Group gap="md" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
                <motion.div
                  className={styles.beacon}
                  animate={{ y: [-5, 5, -5] }}
                  transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <motion.div
                    className={styles.beaconCore}
                    animate={{
                      boxShadow: hasUnread
                        ? [
                          `0 0 14px ${beaconColor}66`,
                          `0 0 32px ${beaconColor}cc`,
                          `0 0 14px ${beaconColor}66`,
                        ]
                        : [`0 0 14px ${beaconColor}55`, `0 0 22px ${beaconColor}88`, `0 0 14px ${beaconColor}55`],
                    }}
                    transition={{ duration: beaconSpeed, repeat: Infinity, ease: 'easeInOut' }}
                    style={{
                      background: `linear-gradient(135deg, ${beaconColor}, ${hasUnread ? '#a855f7' : '#6366f1'})`,
                    }}
                  >
                    <Bell size={20} color="#fff" />
                  </motion.div>

                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className={styles.beaconWave}
                      initial={{ scale: 0.55, opacity: hasUnread ? 0.7 : 0.45 }}
                      animate={{
                        scale: [0.55, 1.7, 2.1],
                        opacity: [hasUnread ? 0.7 : 0.45, 0.18, 0],
                      }}
                      transition={{
                        duration: beaconSpeed * 1.4,
                        repeat: Infinity,
                        delay: i * (beaconSpeed * 0.45),
                        ease: 'easeOut',
                      }}
                      style={{ borderColor: beaconColor }}
                    />
                  ))}

                  {hasUnread && (
                    <motion.span
                      className={styles.beaconAlert}
                      animate={{ scale: [0.8, 1.15, 0.8], opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  )}
                </motion.div>

                <div style={{ minWidth: 0 }}>
                  <Title order={1} className={styles.title}>Уведомления</Title>
                  <div className={styles.subRow}>
                    <span className={`${styles.statusBadge} ${hasUnread ? styles.statusBadgeAlert : ''}`}>
                      <Sparkles size={11} />
                      <span>{hasUnread ? `Новых: ${unreadCount}` : 'Все прочитано'}</span>
                    </span>
                  </div>
                </div>
              </Group>

              {hasUnread && (
                <Button
                  className={styles.markAllBtn}
                  leftSection={<CheckCheck size={16} />}
                  loading={marking}
                  onClick={() => markAll()}
                >
                  Прочитать всё
                </Button>
              )}
            </Group>
          </Paper>

          {loading ? (
            <Center py="xl"><Loader /></Center>
          ) : list.length === 0 ? (
            <Paper p="xl" radius="xl" className={styles.empty}>
              <motion.div
                className={styles.emptyHero}
                animate={{ y: [-5, 5, -5] }}
                transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
              >
                <Bell size={40} />
                {[0, 1].map((i) => (
                  <motion.span
                    key={i}
                    className={styles.emptyHeroWave}
                    initial={{ scale: 0.6, opacity: 0.45 }}
                    animate={{ scale: [0.6, 1.6, 2], opacity: [0.45, 0.12, 0] }}
                    transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.9, ease: 'easeOut' }}
                  />
                ))}
              </motion.div>
              <Text c="dimmed" ta="center" mt="md">Эфир тих</Text>
              <Text c="dimmed" ta="center" size="xs" mt={4}>
                Здесь появятся лайки, комментарии и подписки
              </Text>
            </Paper>
          ) : (
            <Stack gap="sm">
              {list.map((n) => {
                const Icon = TYPE_ICON[n.type] ?? Bell
                const tone = TYPE_TONE[n.type] ?? 'cyan'
                const message = n.message ?? `${n.sender?.username ?? 'Пользователь'} — ${n.type}`
                const link = n.type === 'BOOST_ENDED' && n.entityId
                  ? `/posts/${n.entityId}`
                  : `/users/${n.senderId}`
                return (
                  <Card
                    key={n.id}
                    component={Link}
                    href={link}
                    p="md"
                    radius="lg"
                    className={`${styles.notif} ${!n.isRead ? styles.unread : ''} ${styles[`tone_${tone}`] ?? ''}`}
                  >
                    <Group gap="md" wrap="nowrap" style={{ minWidth: 0 }}>
                      <Avatar src={n.sender?.avatar ?? undefined} size="md" radius="xl" color="blue">
                        {n.sender?.username?.charAt(0).toUpperCase() ?? '?'}
                      </Avatar>

                      <div className={styles.notifBody}>
                        <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
                          <span className={`${styles.typeIconWrap} ${styles[`typeIcon_${tone}`] ?? ''}`}>
                            <Icon size={14} className={styles.typeIcon} />
                          </span>
                          <Text size="sm" lineClamp={2} className={styles.notifText}>
                            {message}
                          </Text>
                          {!n.isRead && (
                            <Badge size="xs" variant="dot" className={styles.unreadDot}>
                              new
                            </Badge>
                          )}
                        </Group>
                        <Text size="xs" c="dimmed" mt={4}>
                          {new Date(n.createdAt).toLocaleString('ru-RU')}
                        </Text>
                      </div>
                    </Group>
                  </Card>
                )
              })}
            </Stack>
          )}
        </Stack>
      </div>
    </div>
  )
}
