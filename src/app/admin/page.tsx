'use client'

import { FormEvent, useEffect, useState } from 'react'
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
  FileButton,
  Badge,
  Avatar,
  Loader,
  Tooltip,
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { ShieldCheck, Megaphone, Upload, UserCog, Search } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import {
  buildCreatePostFormData,
  getApiErrorMessage,
  useCreatePostMutation,
  useSearchUsersQuery,
  useUpdateUserRoleMutation,
  type UserRole,
} from '@/store/api'
import styles from './page.module.scss'

const ROLE_LABELS: Record<UserRole, string> = {
  USER: 'Пользователь',
  MODERATOR: 'Модератор',
  ADMIN: 'Администратор',
}

const ROLE_BADGE_COLOR: Record<UserRole, string> = {
  USER: 'gray',
  MODERATOR: 'cyan',
  ADMIN: 'red',
}

function RoleAssignmentCard() {
  const { user: currentUser } = useAuth()
  const [query, setQuery] = useState('')
  const { data: results = [], isFetching } = useSearchUsersQuery(query, {
    skip: query.trim().length < 2,
  })
  const [updateRole, { isLoading: assigning }] = useUpdateUserRoleMutation()
  const [pendingId, setPendingId] = useState<number | null>(null)

  const handleSetRole = async (id: number, role: UserRole) => {
    setPendingId(id)
    try {
      await updateRole({ id, role }).unwrap()
      notifications.show({
        title: 'Готово',
        message: `Роль пользователя обновлена: ${ROLE_LABELS[role]}`,
        color: 'green',
      })
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: getApiErrorMessage(err, 'Не удалось изменить роль пользователя'),
        color: 'red',
      })
    } finally {
      setPendingId(null)
    }
  }

  return (
    <Paper p="xl" radius="xl" className={styles.card}>
      <Group gap="sm" mb="md">
        <UserCog size={20} />
        <Title order={3} m={0}>Назначение ролей</Title>
      </Group>
      <Text c="dimmed" size="sm" mb="md">
        Найдите пользователя по нику и назначьте ему роль модератора или администратора.
        Сменить собственную роль нельзя.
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
        <Text c="dimmed" size="sm" ta="center" py="md">
          Никого не найдено
        </Text>
      )}

      <Stack gap="sm">
        {results.map((u) => {
          const role = (u.role ?? 'USER') as UserRole
          const isSelf = currentUser?.id === u.id
          return (
            <Group key={u.id} justify="space-between" wrap="nowrap" p="sm" className={styles.roleRow}>
              <Link href={`/users/${u.id}`} style={{ minWidth: 0, textDecoration: 'none', color: 'inherit' }}>
                <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                  <Avatar src={u.avatar ?? undefined} radius="xl" size="md">
                    {u.username?.[0]?.toUpperCase()}
                  </Avatar>
                  <div style={{ minWidth: 0 }}>
                    <Text fw={600} truncate>{u.username}</Text>
                    <Badge size="sm" variant="light" color={ROLE_BADGE_COLOR[role]}>
                      {ROLE_LABELS[role]}
                    </Badge>
                  </div>
                </Group>
              </Link>

              {isSelf ? (
                <Text c="dimmed" size="xs">это вы</Text>
              ) : (
                <Group gap="xs" wrap="nowrap">
                  <Tooltip label={role === 'MODERATOR' ? 'Нажмите ещё раз, чтобы снять роль' : 'Назначить модератором'}>
                    <Button
                      size="xs"
                      radius="xl"
                      variant={role === 'MODERATOR' ? 'filled' : 'light'}
                      color="cyan"
                      disabled={assigning && pendingId === u.id}
                      onClick={() => handleSetRole(u.id, role === 'MODERATOR' ? 'USER' : 'MODERATOR')}
                    >
                      Модератор
                    </Button>
                  </Tooltip>
                  <Tooltip label={role === 'ADMIN' ? 'Нажмите ещё раз, чтобы снять роль' : 'Назначить администратором'}>
                    <Button
                      size="xs"
                      radius="xl"
                      variant={role === 'ADMIN' ? 'filled' : 'light'}
                      color="red"
                      disabled={assigning && pendingId === u.id}
                      onClick={() => handleSetRole(u.id, role === 'ADMIN' ? 'USER' : 'ADMIN')}
                    >
                      Админ
                    </Button>
                  </Tooltip>
                </Group>
              )}
            </Group>
          )
        })}
      </Stack>
    </Paper>
  )
}

export default function AdminPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  const [content, setContent] = useState('')
  const [adTargetUrl, setAdTargetUrl] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const [createPost, { isLoading: creating }] = useCreatePostMutation()

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace('/auth')
      return
    }
    if (user.role !== 'ADMIN') {
      router.replace('/feed')
    }
  }, [user, isLoading, router])

  if (isLoading || !user || user.role !== 'ADMIN') return null

  const handleCreateAd = async (e: FormEvent) => {
    e.preventDefault()
    const text = content.trim()
    const url = adTargetUrl.trim()
    if (!text || !url) {
      notifications.show({
        title: 'Заполни поля',
        message: 'Текст и ссылка перехода обязательны',
        color: 'yellow',
      })
      return
    }
    try {
      const fd = buildCreatePostFormData({
        content: text,
        files: image ? [image] : undefined,
        isAd: true,
        adTargetUrl: url,
      })
      await createPost(fd).unwrap()
      notifications.show({
        title: 'Готово',
        message: 'Рекламный пост опубликован',
        color: 'green',
      })
      setContent('')
      setAdTargetUrl('')
      setImage(null)
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: getApiErrorMessage(err, 'Не удалось создать рекламный пост'),
        color: 'red',
      })
    }
  }

  return (
    <div className={styles.page}>
      <Container size="md" py="xl">
        <Stack gap="lg">
          <Paper p="xl" radius="xl" className={styles.header}>
            <Group gap="md" align="center">
              <ShieldCheck size={28} />
              <div style={{ flex: 1 }}>
                <Title order={2} className={styles.title}>Панель администратора</Title>
                <Text c="dimmed" size="sm">Управление рекламой, ролями и модерацией платформы.</Text>
              </div>
              <Badge size="lg" color="red" variant="light">ADMIN</Badge>
            </Group>
          </Paper>

          <Paper p="xl" radius="xl" className={styles.card}>
            <Group gap="sm" mb="md">
              <Megaphone size={20} />
              <Title order={3} m={0}>Создать рекламный пост</Title>
            </Group>

            <form onSubmit={handleCreateAd}>
              <Stack gap="md">
                <Textarea
                  label="Текст объявления"
                  placeholder="Что увидят пользователи в ленте"
                  autosize
                  minRows={3}
                  value={content}
                  onChange={(e) => setContent(e.currentTarget.value)}
                  required
                />

                <TextInput
                  label="Ссылка перехода (adTargetUrl)"
                  placeholder="https://example.com/landing"
                  value={adTargetUrl}
                  onChange={(e) => setAdTargetUrl(e.currentTarget.value)}
                  required
                />

                <Group gap="sm" wrap="nowrap">
                  <FileButton onChange={setImage} accept="image/png,image/jpeg,image/gif,image/webp">
                    {(props) => (
                      <Button {...props} variant="light" leftSection={<Upload size={16} />}>
                        {image ? 'Заменить картинку' : 'Загрузить картинку'}
                      </Button>
                    )}
                  </FileButton>
                  {image && (
                    <Text size="sm" c="dimmed" truncate>
                      {image.name}
                    </Text>
                  )}
                </Group>

                <Group justify="flex-end">
                  <Button
                    type="submit"
                    radius="xl"
                    loading={creating}
                    variant="gradient"
                    gradient={{ from: 'orange', to: 'red', deg: 45 }}
                  >
                    Опубликовать рекламу
                  </Button>
                </Group>
              </Stack>
            </form>
          </Paper>

          <RoleAssignmentCard />
        </Stack>
      </Container>
    </div>
  )
}
