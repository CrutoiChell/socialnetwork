'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Container,
  Stack,
  Title,
  Paper,
  Text,
  TextInput,
  Textarea,
  Button,
  Group,
  Badge,
  Avatar,
  SegmentedControl,
  Loader,
  ActionIcon,
  Tooltip,
  Modal,
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { modals } from '@mantine/modals'
import { ShieldAlert, Search, Trash2, Ban, ShieldCheck, MessageSquareWarning, FileText } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import {
  getApiErrorMessage,
  useGetPostsQuery,
  useDeletePostModeratedMutation,
  useSearchUsersQuery,
  useBlockUserMutation,
  useUnblockUserMutation,
  useWarnUserMutation,
  type Post,
} from '@/store/api'
import styles from './page.module.scss'

const BLOCK_DURATIONS = [
  { label: '1 час', value: '1' },
  { label: '1 день', value: '24' },
  { label: '3 дня', value: '72' },
  { label: '7 дней', value: '168' },
  { label: 'Навсегда', value: 'permanent' },
]

function formatDate(iso: string | null | undefined) {
  if (!iso) return null
  try {
    return new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return null
  }
}

function ModerationFeedCard() {
  const [pageIndex, setPageIndex] = useState(1)
  const [allPosts, setAllPosts] = useState<Post[]>([])
  const [hasMore, setHasMore] = useState(true)
  const observerTarget = useRef<HTMLDivElement>(null)

  const { data, isFetching } = useGetPostsQuery({ page: pageIndex, limit: 20 })
  const [deletePost, { isLoading: deleting }] = useDeletePostModeratedMutation()
  const [pendingId, setPendingId] = useState<number | null>(null)

  useEffect(() => {
    if (!data) return
    const { posts: batch, hasMore: more, page: respPage } = data
    setAllPosts((prev) => {
      if (respPage === 1) return batch
      const seen = new Set(prev.map((p) => p.id))
      return [...prev, ...batch.filter((p) => !seen.has(p.id))]
    })
    setHasMore(more)
  }, [data])

  useEffect(() => {
    const el = observerTarget.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !isFetching) {
          setPageIndex((p) => p + 1)
        }
      },
      { threshold: 0.1, rootMargin: '160px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasMore, isFetching])

  const handleDelete = (postId: number, author: string) => {
    modals.openConfirmModal({
      title: 'Удалить публикацию',
      centered: true,
      children: (
        <Text size="sm">
          Удалить пост пользователя <b>@{author}</b>? Действие необратимо.
        </Text>
      ),
      labels: { confirm: 'Удалить', cancel: 'Отмена' },
      confirmProps: { color: 'red' },
      onConfirm: async () => {
        setPendingId(postId)
        try {
          await deletePost(postId).unwrap()
          setAllPosts((prev) => prev.filter((p) => p.id !== postId))
          notifications.show({ title: 'Готово', message: 'Публикация удалена', color: 'green' })
        } catch (err) {
          notifications.show({
            title: 'Ошибка',
            message: getApiErrorMessage(err, 'Не удалось удалить публикацию'),
            color: 'red',
          })
        } finally {
          setPendingId(null)
        }
      },
    })
  }

  return (
    <Paper p="xl" radius="xl" className={styles.card}>
      <Group gap="sm" mb="md">
        <FileText size={20} />
        <Title order={3} m={0}>Лента публикаций</Title>
      </Group>
      <Text c="dimmed" size="sm" mb="md">
        Просматривайте общую ленту и удаляйте контент, нарушающий правила платформы.
      </Text>

      {!isFetching && allPosts.length === 0 && (
        <Text c="dimmed" size="sm" ta="center" py="md">Публикаций пока нет</Text>
      )}

      <Stack gap="sm">
        {allPosts.map((post) => {
          const media = post.medias?.[0]
          return (
            <Group key={post.id} justify="space-between" wrap="nowrap" p="sm" className={styles.row}>
              <Link
                href={`/posts/${post.id}`}
                style={{ minWidth: 0, flex: 1, textDecoration: 'none', color: 'inherit' }}
              >
                <Group gap="sm" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
                  <Avatar src={post.author.avatar ?? undefined} radius="xl" size="md">
                    {post.author.username?.[0]?.toUpperCase()}
                  </Avatar>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <Group gap={6}>
                      <Text fw={600} size="sm">@{post.author.username}</Text>
                      {post.isAd && <Badge size="xs" color="orange" variant="light">Реклама</Badge>}
                      {media && (
                        <Badge size="xs" color="cyan" variant="light">
                          {media.type === 'VIDEO' ? 'Видео' : 'Изображение'}
                          {(post.medias?.length ?? 0) > 1 ? ` ×${post.medias?.length}` : ''}
                        </Badge>
                      )}
                    </Group>
                    <Text size="sm" c="dimmed" truncate>
                      {post.content || '(без текста)'}
                    </Text>
                  </div>
                </Group>
              </Link>
              <Tooltip label="Удалить публикацию">
                <ActionIcon
                  color="red"
                  variant="light"
                  radius="xl"
                  size="lg"
                  loading={deleting && pendingId === post.id}
                  onClick={() => handleDelete(post.id, post.author.username)}
                >
                  <Trash2 size={16} />
                </ActionIcon>
              </Tooltip>
            </Group>
          )
        })}
      </Stack>

      {hasMore && <div ref={observerTarget} style={{ height: 1 }} />}
      {isFetching && (
        <Group justify="center" py="md">
          <Loader size="sm" />
        </Group>
      )}
      {!hasMore && allPosts.length > 0 && (
        <Text c="dimmed" size="xs" ta="center" py="sm">Это все публикации</Text>
      )}
    </Paper>
  )
}

function UserModerationCard() {
  const { user: currentUser } = useAuth()
  const [query, setQuery] = useState('')
  const { data: results = [], isFetching } = useSearchUsersQuery(query, {
    skip: query.trim().length < 2,
  })
  const [blockUser, { isLoading: blocking }] = useBlockUserMutation()
  const [unblockUser, { isLoading: unblocking }] = useUnblockUserMutation()
  const [warnUser, { isLoading: warning }] = useWarnUserMutation()
  const [pendingId, setPendingId] = useState<number | null>(null)

  const [blockTarget, setBlockTarget] = useState<{ id: number; username: string } | null>(null)
  const [blockDuration, setBlockDuration] = useState('permanent')

  const [warnTarget, setWarnTarget] = useState<{ id: number; username: string } | null>(null)
  const [warnMessage, setWarnMessage] = useState('')

  const openBlockModal = (id: number, username: string) => {
    setBlockDuration('permanent')
    setBlockTarget({ id, username })
  }

  const submitBlock = async () => {
    if (!blockTarget) return
    const hours = blockDuration === 'permanent' ? undefined : Number(blockDuration)
    setPendingId(blockTarget.id)
    try {
      await blockUser({ id: blockTarget.id, hours }).unwrap()
      notifications.show({
        title: 'Готово',
        message: hours
          ? `@${blockTarget.username} заблокирован на ${BLOCK_DURATIONS.find((d) => d.value === blockDuration)?.label.toLowerCase()}`
          : `@${blockTarget.username} заблокирован навсегда`,
        color: 'green',
      })
      setBlockTarget(null)
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: getApiErrorMessage(err, 'Не удалось заблокировать пользователя'),
        color: 'red',
      })
    } finally {
      setPendingId(null)
    }
  }

  const handleUnblock = (id: number, username: string) => {
    modals.openConfirmModal({
      title: 'Снять блокировку',
      centered: true,
      children: (
        <Text size="sm">
          Разблокировать <b>@{username}</b>? Пользователь снова получит доступ к платформе.
        </Text>
      ),
      labels: { confirm: 'Разблокировать', cancel: 'Отмена' },
      confirmProps: { color: 'teal' },
      onConfirm: async () => {
        setPendingId(id)
        try {
          await unblockUser(id).unwrap()
          notifications.show({ title: 'Готово', message: `@${username} разблокирован`, color: 'green' })
        } catch (err) {
          notifications.show({
            title: 'Ошибка',
            message: getApiErrorMessage(err, 'Не удалось разблокировать пользователя'),
            color: 'red',
          })
        } finally {
          setPendingId(null)
        }
      },
    })
  }

  const openWarnModal = (id: number, username: string) => {
    setWarnMessage('')
    setWarnTarget({ id, username })
  }

  const submitWarn = async () => {
    if (!warnTarget) return
    const text = warnMessage.trim()
    if (text.length < 3) return
    setPendingId(warnTarget.id)
    try {
      await warnUser({ id: warnTarget.id, message: text }).unwrap()
      notifications.show({ title: 'Готово', message: `Предупреждение отправлено @${warnTarget.username}`, color: 'green' })
      setWarnTarget(null)
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: getApiErrorMessage(err, 'Не удалось отправить предупреждение'),
        color: 'red',
      })
    } finally {
      setPendingId(null)
    }
  }

  return (
    <Paper p="xl" radius="xl" className={styles.card}>
      <Group gap="sm" mb="md">
        <Ban size={20} />
        <Title order={3} m={0}>Модерация пользователей</Title>
      </Group>
      <Text c="dimmed" size="sm" mb="md">
        Найдите пользователя по нику — посмотрите профиль, отправьте предупреждение или заблокируйте доступ.
        Администраторов заблокировать нельзя.
      </Text>

      <TextInput
        placeholder="Введите никнейм (минимум 2 символа)"
        leftSection={<Search size={16} />}
        value={query}
        onChange={(e) => setQuery(e.currentTarget.value)}
        mb="md"
      />

      {isFetching && (
        <Group justify="center" py="md">
          <Loader size="sm" />
        </Group>
      )}

      {!isFetching && query.trim().length >= 2 && results.length === 0 && (
        <Text c="dimmed" size="sm" ta="center" py="md">Никого не найдено</Text>
      )}

      <Stack gap="sm">
        {results.map((u) => {
          const isSelf = currentUser?.id === u.id
          const isAdmin = u.role === 'ADMIN'
          const isBlocked = !!u.isBlocked
          const blockedUntilLabel = formatDate(u.blockedUntil)
          return (
            <Group key={u.id} justify="space-between" wrap="nowrap" p="sm" className={styles.row}>
              <Link href={`/users/${u.id}`} style={{ minWidth: 0, textDecoration: 'none', color: 'inherit' }}>
                <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                  <Avatar src={u.avatar ?? undefined} radius="xl" size="md">
                    {u.username?.[0]?.toUpperCase()}
                  </Avatar>
                  <div style={{ minWidth: 0 }}>
                    <Text fw={600} truncate>@{u.username}</Text>
                    <Group gap={6}>
                      {u.role && u.role !== 'USER' && (
                        <Badge size="xs" variant="light" color={isAdmin ? 'red' : 'cyan'}>
                          {isAdmin ? 'Администратор' : 'Модератор'}
                        </Badge>
                      )}
                      {isBlocked && (
                        <Badge size="xs" variant="light" color="red">
                          {blockedUntilLabel ? `Заблокирован до ${blockedUntilLabel}` : 'Заблокирован'}
                        </Badge>
                      )}
                    </Group>
                  </div>
                </Group>
              </Link>

              {isSelf ? (
                <Text c="dimmed" size="xs">это вы</Text>
              ) : isAdmin ? (
                <Text c="dimmed" size="xs">недоступно для админов</Text>
              ) : (
                <Group gap="xs" wrap="nowrap">
                  <Tooltip label="Отправить предупреждение">
                    <ActionIcon
                      color="orange"
                      variant="light"
                      radius="xl"
                      size="lg"
                      onClick={() => openWarnModal(u.id, u.username)}
                    >
                      <MessageSquareWarning size={16} />
                    </ActionIcon>
                  </Tooltip>
                  {isBlocked ? (
                    <Button
                      size="xs"
                      color="teal"
                      variant="light"
                      radius="xl"
                      loading={unblocking && pendingId === u.id}
                      onClick={() => handleUnblock(u.id, u.username)}
                    >
                      Разблокировать
                    </Button>
                  ) : (
                    <Button
                      size="xs"
                      color="red"
                      variant="light"
                      radius="xl"
                      loading={blocking && pendingId === u.id}
                      leftSection={<Ban size={14} />}
                      onClick={() => openBlockModal(u.id, u.username)}
                    >
                      Заблокировать
                    </Button>
                  )}
                </Group>
              )}
            </Group>
          )
        })}
      </Stack>

      <Modal
        opened={!!blockTarget}
        onClose={() => setBlockTarget(null)}
        title={`Заблокировать @${blockTarget?.username ?? ''}`}
        centered
        radius="lg"
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">Выберите срок блокировки</Text>
          <SegmentedControl
            fullWidth
            value={blockDuration}
            onChange={setBlockDuration}
            data={BLOCK_DURATIONS}
          />
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setBlockTarget(null)}>Отмена</Button>
            <Button color="red" loading={blocking} onClick={submitBlock}>Заблокировать</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={!!warnTarget}
        onClose={() => setWarnTarget(null)}
        title={`Предупреждение для @${warnTarget?.username ?? ''}`}
        centered
        radius="lg"
      >
        <Stack gap="md">
          <Textarea
            label="Текст предупреждения"
            placeholder="Опишите нарушение и что нужно исправить — пользователь увидит это в уведомлениях"
            autosize
            minRows={3}
            maxLength={500}
            value={warnMessage}
            onChange={(e) => setWarnMessage(e.currentTarget.value)}
          />
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setWarnTarget(null)}>Отмена</Button>
            <Button
              color="orange"
              loading={warning}
              disabled={warnMessage.trim().length < 3}
              onClick={submitWarn}
            >
              Отправить
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Paper>
  )
}

export default function ModeratorPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace('/auth')
      return
    }
    if (user.role !== 'ADMIN' && user.role !== 'MODERATOR') {
      router.replace('/feed')
    }
  }, [user, isLoading, router])

  if (isLoading || !user || (user.role !== 'ADMIN' && user.role !== 'MODERATOR')) return null

  return (
    <div className={styles.page}>
      <Container size="md" py="xl">
        <Stack gap="lg">
          <Paper p="xl" radius="xl" className={styles.header}>
            <Group gap="md" align="center">
              <ShieldAlert size={28} />
              <div style={{ flex: 1 }}>
                <Title order={2} className={styles.title}>Панель модерации</Title>
                <Text c="dimmed" size="sm">Контроль контента и соблюдение правил платформы.</Text>
              </div>
              <Badge size="lg" color="cyan" variant="light" leftSection={<ShieldCheck size={14} />}>
                {user.role}
              </Badge>
            </Group>
          </Paper>

          <ModerationFeedCard />
          <UserModerationCard />
        </Stack>
      </Container>
    </div>
  )
}
