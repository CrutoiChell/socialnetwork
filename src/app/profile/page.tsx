'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  Stack, Paper, Text, Avatar, Group, Badge, FileButton, ActionIcon,
  TextInput, Tabs, Card, Center, Loader, Divider, Button, Modal, ScrollArea,
} from '@mantine/core'
import {
  Heart, MessageCircle, Repeat2, FileText, Crown, Camera, Settings as SettingsIcon,
  Users, UserPlus, Save, Lock, Cpu, Check, Image as ImageLucide,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { notifications } from '@mantine/notifications'
import { useAuth } from '@/contexts/AuthContext'
import {
  getApiErrorMessage,
  useChangeUsernameMutation,
  useUploadAvatarMutation,
  useUploadBannerMutation,
  useSetBannerUrlMutation,
  useRemoveBannerMutation,
  useGetUserPostsQuery,
  useGetMyLikedPostsQuery,
  useGetSocialBundleQuery,
  useLikePostMutation,
  useUnsubscribeMutation,
  type Post,
  type User,
} from '@/store/api'
import { UserLevelBadge } from '@/components/UserLevelBadge/UserLevelBadge'
import { LevelProgress } from '@/components/UserLevelBadge/LevelProgress'
import { PremiumCustomization } from '@/components/PremiumCustomization/PremiumCustomization'
import { BANNER_PRESETS, isBannerUnlocked, getBannerPresetById } from '@/lib/cosmic-rank'
import styles from './page.module.scss'

function resolveBannerStyle(banner?: string | null): React.CSSProperties | null {
  if (!banner) return null
  if (banner.startsWith('preset:')) {
    const id = banner.slice('preset:'.length)
    const preset = getBannerPresetById(id)
    if (!preset) return null
    return {
      backgroundImage: preset.preview,
      backgroundSize: preset.shimmer ? '200% 200%' : 'cover',
      backgroundPosition: 'center',
      animation: preset.shimmer ? 'bannerShimmer 6s ease infinite' : undefined,
    }
  }
  return {
    backgroundImage: `url(${banner})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  }
}

function PostMiniCard({ post, onLike }: { post: Post; onLike: (id: number) => void }) {
  const router = useRouter()
  const isRepost = !!post.parentPost
  const previewMedia = post.medias?.[0] ?? post.parentPost?.medias?.[0]

  return (
    <Card
      className={styles.postCard}
      p="md"
      radius="lg"
      onClick={(e) => {
        const t = e.target as HTMLElement
        if (t.closest('button, a')) return
        router.push(`/posts/${post.id}`)
      }}
    >
      <Group mb="xs" wrap="nowrap" gap="xs">
        <Avatar src={post.author.avatar ?? undefined} size="sm" radius="xl" color="blue">
          {post.author.username.charAt(0).toUpperCase()}
        </Avatar>
        <Text
          size="xs"
          fw={700}
          component={Link}
          href={`/users/${post.author.id}`}
          onClick={(e) => e.stopPropagation()}
          className={`${styles.authorLink} cosmic-name cosmic-name--${post.author.selectedColorStyle ?? 'tier-junk'}`}
        >
          @{post.author.username}
        </Text>
        {isRepost && <Repeat2 size={12} className={styles.repostIcon} />}
        <Text size="xs" c="dimmed" ml="auto">
          {new Date(post.createdAt).toLocaleDateString('ru-RU')}
        </Text>
      </Group>

      {previewMedia && (
        <div className={styles.miniImageWrap}>
          {previewMedia.type === 'VIDEO' ? (
            <video src={previewMedia.url} className={styles.miniImage} muted />
          ) : (
            <Image src={previewMedia.url} alt="" fill className={styles.miniImage} />
          )}
        </div>
      )}

      {!previewMedia && post.embedUrl && (
        <div className={styles.miniEmbedWrap} onClick={(e) => e.stopPropagation()}>
          <iframe
            src={post.embedUrl}
            className={styles.miniEmbedFrame}
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}

      <Text size="sm" lineClamp={3} mt="xs" className={styles.miniContent}>
        {post.content || (isRepost ? `Репост поста @${post.parentPost?.author.username}` : '')}
      </Text>

      <Divider my="xs" />

      <Group gap="md">
        <Group gap={4}>
          <ActionIcon
            variant="subtle"
            size="sm"
            className={post.likedByMe ? styles.liked : ''}
            onClick={(e) => {
              e.stopPropagation()
              onLike(post.id)
            }}
          >
            <Heart size={14} fill={post.likedByMe ? 'currentColor' : 'none'} />
          </ActionIcon>
          <Text size="xs" fw={600}>{post.likesCount ?? 0}</Text>
        </Group>
        <Group gap={4}>
          <MessageCircle size={14} />
          <Text size="xs" fw={600}>{post.commentsCount ?? 0}</Text>
        </Group>
      </Group>
    </Card>
  )
}

function UserListRow({
  user,
  actionLabel,
  actionColor = 'gray',
  onAction,
  onClose,
}: {
  user: Pick<User, 'id' | 'username' | 'avatar' | 'level' | 'isPremium' | 'selectedColorStyle'>
  actionLabel?: string
  actionColor?: 'gray' | 'red'
  onAction?: () => void
  onClose: () => void
}) {
  const router = useRouter()
  const goToProfile = () => {
    onClose()
    router.push(`/users/${user.id}`)
  }
  return (
    <div className={styles.userRow}>
      <Avatar
        src={user.avatar ?? undefined}
        size="md"
        radius="xl"
        color="blue"
        className={styles.userRowAvatar}
      >
        {user.username.charAt(0).toUpperCase()}
      </Avatar>
      <div className={styles.userRowInfo}>
        <UserLevelBadge
          username={user.username}
          level={user.level}
          isPremium={user.isPremium}
          selectedColorStyle={user.selectedColorStyle}
          hideBadge
        />
        {user.isPremium && (
          <Badge size="xs" variant="light" color="yellow" mt={2}>Premium</Badge>
        )}
      </div>
      <Group gap="xs" wrap="nowrap" className={styles.userRowActions}>
        <Button
          size="xs"
          radius="md"
          className={styles.profileBtn}
          onClick={goToProfile}
        >
          Профиль
        </Button>
        {actionLabel && onAction && (
          <Button
            size="xs"
            radius="md"
            className={`${styles.actionBtn} ${actionColor === 'red' ? styles.actionBtnDanger : ''}`}
            onClick={onAction}
          >
            {actionLabel}
          </Button>
        )}
      </Group>
    </div>
  )
}

function PremiumPromoModal({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const router = useRouter()
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      radius="xl"
      centered
      size="md"
      padding="xl"
      title={null}
      classNames={{
        content: styles.modalContent,
        body: styles.modalBody,
        header: styles.modalHeader,
        overlay: styles.modalOverlay,
        close: styles.modalClose,
      }}
    >
      <Stack gap="lg">
        <div className={styles.premiumModalBanner}>
          <div className={styles.premiumModalTitle}>
            Для этого действия необходим Stelar Premium
          </div>
          <ul className={styles.premiumFeatureList}>
            <li>Кастомный баннер профиля — загрузи своё изображение</li>
            <li>GIF-аватары и анимированные неоновые цвета никнейма</li>
            <li>Эксклюзивные темы оформления: Nebula, Supernova</li>
            <li>Увеличенный лимит загрузки медиа до 30 МБ</li>
            <li>Буст постов и приоритет в ленте</li>
          </ul>
        </div>
        <Group justify="flex-end" gap="sm">
          <Button variant="subtle" className={styles.modalSecondaryBtn} onClick={onClose}>
            Закрыть
          </Button>
          <Button
            className={styles.premiumPrimaryBtn}
            leftSection={<Crown size={16} />}
            onClick={() => { onClose(); router.push('/premium') }}
          >
            Узнать подробнее и подключить
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default function ProfilePage() {
  const router = useRouter()
  const { user, login, isLoading } = useAuth()
  const resetRef = useRef<() => void>(null)

  const [activeTab, setActiveTab] = useState<string | null>('posts')
  const [localPosts, setLocalPosts] = useState<Post[]>([])
  const [localReposts, setLocalReposts] = useState<Post[]>([])
  const [localLiked, setLocalLiked] = useState<Post[]>([])

  const [friendsModalOpen, setFriendsModalOpen] = useState(false)
  const [followersModalOpen, setFollowersModalOpen] = useState(false)
  const [premiumModalOpen, setPremiumModalOpen] = useState(false)
  const [settingsUsername, setSettingsUsername] = useState('')

  const { data: social } = useGetSocialBundleQuery(undefined, { skip: !user })
  const { data: postsData, isLoading: postsLoading } = useGetUserPostsQuery(
    { userId: user?.id ?? 0, page: 1, limit: 30 },
    { skip: !user },
  )
  const { data: likedData, isLoading: likedLoading } = useGetMyLikedPostsQuery(
    { page: 1, limit: 30 },
    { skip: !user },
  )

  const [uploadAvatar, { isLoading: uploading }] = useUploadAvatarMutation()
  const [uploadBanner, { isLoading: uploadingBanner }] = useUploadBannerMutation()
  const [setBannerUrl, { isLoading: settingBannerPreset }] = useSetBannerUrlMutation()
  const [removeBanner, { isLoading: removingBanner }] = useRemoveBannerMutation()
  const [changeUsername, { isLoading: changingName }] = useChangeUsernameMutation()
  const [likePost] = useLikePostMutation()
  const [unsubscribe] = useUnsubscribeMutation()

  useEffect(() => {
    if (!isLoading && !user) router.push('/auth')
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) setSettingsUsername(user.username)
  }, [user?.username])

  useEffect(() => {
    const all = postsData?.posts ?? []
    setLocalPosts(all.filter((p) => !p.parentPost))
    setLocalReposts(all.filter((p) => !!p.parentPost))
  }, [postsData])

  useEffect(() => {
    setLocalLiked(likedData?.posts ?? [])
  }, [likedData])

  const friends = social?.friends ?? []
  const followers = social?.followers ?? []
  const following = social?.following ?? []

  const handleAvatarUpload = async (file: File | null) => {
    if (!file || !user) return
    if (!user.isPremium) {
      const maxSize = 15 * 1024 * 1024
      if (file.size > maxSize) {
        notifications.show({
          title: 'Файл слишком большой',
          message: 'Максимум 15 МБ. С Premium лимит выше — 30 МБ.',
          color: 'red',
        })
        return
      }
    }
    const isGif = /\.gif$/i.test(file.name) || file.type === 'image/gif'
    if (isGif && !user.isPremium) {
      notifications.show({
        title: 'Premium нужен',
        message: 'GIF-аватары доступны только для Premium-пользователей',
        color: 'yellow',
      })
      return
    }
    try {
      const result = await uploadAvatar(file).unwrap()
      notifications.show({ title: 'Готово', message: 'Аватар обновлён', color: 'teal' })
      if (result.user) {
        login({ ...user, ...result.user }, localStorage.getItem('token') ?? '')
      }
      resetRef.current?.()
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: getApiErrorMessage(err, 'Не удалось загрузить аватар'),
        color: 'red',
      })
    }
  }

  const handleSaveUsername = async () => {
    if (!user) return
    const username = settingsUsername.trim()
    if (!username || username === user.username) {
      notifications.show({ title: 'Без изменений', message: 'Никнейм не изменился', color: 'gray' })
      return
    }
    try {
      const updated = await changeUsername(username).unwrap()
      const token = localStorage.getItem('token') ?? ''
      login({ ...user, ...updated, username: updated.username ?? username }, token)
      notifications.show({
        title: 'Готово',
        message: `Никнейм обновлён на @${updated.username ?? username}`,
        color: 'teal',
      })
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: getApiErrorMessage(err, 'Не удалось сменить никнейм'),
        color: 'red',
      })
    }
  }

  const handleLike = async (postId: number) => {
    const upd = (list: Post[]) =>
      list.map((p) => {
        if (p.id !== postId) return p
        const wasLiked = !!p.likedByMe
        return {
          ...p,
          likedByMe: !wasLiked,
          likesCount: Math.max(0, (p.likesCount ?? 0) + (wasLiked ? -1 : 1)),
        }
      })
    setLocalPosts(upd)
    setLocalReposts(upd)
    setLocalLiked(upd)
    try {
      await likePost(postId).unwrap()
    } catch {
      setLocalPosts(upd)
      setLocalReposts(upd)
      setLocalLiked(upd)
    }
  }

  const handleUnsubscribe = async (userId: number) => {
    try {
      await unsubscribe(userId).unwrap()
      notifications.show({ title: 'Отписались', message: 'Пользователь убран из подписок', color: 'gray' })
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: getApiErrorMessage(err, 'Не удалось отписаться'),
        color: 'red',
      })
    }
  }

  const handleBannerUploadAttempt = async (file: File | null) => {
    if (!file) return
    if (!user?.isPremium) {
      setPremiumModalOpen(true)
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      notifications.show({
        title: 'Файл слишком большой',
        message: 'Максимум 10 МБ для баннера',
        color: 'red',
      })
      return
    }
    try {
      const result = await uploadBanner(file).unwrap()
      const token = localStorage.getItem('token') ?? ''
      login({ ...user, ...result.user }, token)
      notifications.show({ title: 'Готово', message: 'Баннер обновлён', color: 'teal' })
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: getApiErrorMessage(err, 'Не удалось загрузить баннер'),
        color: 'red',
      })
    }
  }

  const handleRemoveBanner = async () => {
    if (!user) return
    try {
      const result = await removeBanner().unwrap()
      const token = localStorage.getItem('token') ?? ''
      login({ ...user, ...result.user }, token)
      notifications.show({ title: 'Готово', message: 'Баннер сброшен', color: 'gray' })
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: getApiErrorMessage(err, 'Не удалось убрать баннер'),
        color: 'red',
      })
    }
  }

  const handlePickBannerPreset = async (presetId: string) => {
    if (!user) return
    const preset = getBannerPresetById(presetId)
    if (!preset) return
    const lvl = user.level ?? 0
    const isPremium = !!user.isPremium
    if (!isBannerUnlocked(preset, lvl, isPremium)) {
      if (preset.premiumOnly && !isPremium) {
        setPremiumModalOpen(true)
        return
      }
      notifications.show({
        title: 'Баннер заблокирован',
        message: `Открывается на уровне ${preset.minLevel}`,
        color: 'yellow',
      })
      return
    }
    try {
      const result = await setBannerUrl(`preset:${preset.id}`).unwrap()
      const token = localStorage.getItem('token') ?? ''
      login({ ...user, ...result.user }, token)
      notifications.show({ title: 'Готово', message: `Баннер: ${preset.name}`, color: 'teal' })
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: getApiErrorMessage(err, 'Не удалось установить баннер'),
        color: 'red',
      })
    }
  }

  if (isLoading || !user) return null

  const totalPosts = localPosts.length + localReposts.length
  const userXp = user.xp ?? 0
  const droneIntensity = Math.min(1, 0.35 + userXp / 2000)
  const droneSpeed = Math.max(1.4, 3 - droneIntensity * 1.4)
  const droneOrbitX = 4 + droneIntensity * 4
  const droneOrbitY = 3 + droneIntensity * 4

  return (
    <div className={styles.page}>
      <div className={styles.wrapper}>
        <div className={styles.split}>
          {/* ── ЛЕВАЯ КОЛОНКА: ИНФО-ПАНЕЛЬ ── */}
          <aside className={styles.leftCol}>
            <Paper p={0} radius="xl" className={styles.profileCard}>
              {(() => {
                const bannerStyle = resolveBannerStyle(user.banner)
                return bannerStyle ? (
                  <div className={styles.bannerImage} style={bannerStyle} />
                ) : (
                  <div className={styles.banner} />
                )
              })()}

              <motion.div
                className={styles.drone}
                animate={{
                  x: [0, droneOrbitX, -droneOrbitX * 0.6, droneOrbitX * 0.4, 0],
                  y: [0, -droneOrbitY * 0.7, droneOrbitY, -droneOrbitY * 0.4, 0],
                }}
                transition={{ duration: droneSpeed * 4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <motion.div
                  className={styles.droneCore}
                  animate={{
                    boxShadow: [
                      `0 0 10px rgba(0, 240, 255, ${0.3 * droneIntensity})`,
                      `0 0 22px rgba(0, 240, 255, ${0.7 * droneIntensity}), 0 0 8px rgba(168, 85, 247, ${0.5 * droneIntensity})`,
                      `0 0 10px rgba(0, 240, 255, ${0.3 * droneIntensity})`,
                    ],
                  }}
                  transition={{ duration: droneSpeed, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <Cpu size={12} className={styles.droneIcon} />
                </motion.div>

                {[0, 1].map((i) => (
                  <motion.span
                    key={i}
                    className={styles.droneScan}
                    initial={{ scale: 0.6, opacity: 0.5 * droneIntensity }}
                    animate={{
                      scale: [0.6, 1.6, 1.9],
                      opacity: [0.5 * droneIntensity, 0.18 * droneIntensity, 0],
                    }}
                    transition={{
                      duration: droneSpeed * 1.4,
                      repeat: Infinity,
                      delay: i * (droneSpeed * 0.5),
                      ease: 'easeOut',
                    }}
                  />
                ))}
              </motion.div>

              <div className={styles.profileBody}>
                <div className={styles.avatarWrap}>
                  <Avatar
                    src={user.avatar ?? undefined}
                    size={104}
                    radius="50%"
                    variant="gradient"
                    gradient={{ from: 'blue', to: 'cyan', deg: 45 }}
                    className={styles.avatar}
                  >
                    {user.username.charAt(0).toUpperCase()}
                  </Avatar>
                  <FileButton
                    resetRef={resetRef}
                    onChange={handleAvatarUpload}
                    accept="image/png,image/jpeg,image/gif,image/webp"
                    disabled={uploading}
                  >
                    {(props) => (
                      <ActionIcon
                        {...props}
                        size="md"
                        radius="xl"
                        variant="filled"
                        color="blue"
                        className={styles.avatarUpload}
                        loading={uploading}
                      >
                        <Camera size={14} />
                      </ActionIcon>
                    )}
                  </FileButton>
                </div>

                <div className={styles.usernameLine}>
                  <UserLevelBadge
                    username={user.username}
                    level={user.level}
                    isPremium={user.isPremium}
                    selectedColorStyle={user.selectedColorStyle}
                  />
                </div>

                <Text size="xs" c="dimmed" mt={4} ta="center" truncate>
                  {user.email}
                </Text>

                {user.isPremium && (
                  <Badge
                    mt="xs"
                    size="sm"
                    variant="gradient"
                    gradient={{ from: 'yellow', to: 'orange' }}
                    leftSection={<Crown size={10} />}
                  >
                    Premium
                  </Badge>
                )}

                <div className={styles.statsGrid}>
                  <button type="button" className={styles.statBtn} onClick={() => setFriendsModalOpen(true)}>
                    <Text fw={800} className={styles.statValue}>{friends.length}</Text>
                    <Text size="xs" c="dimmed">Друзья</Text>
                  </button>
                  <button type="button" className={styles.statBtn} onClick={() => setFollowersModalOpen(true)}>
                    <Text fw={800} className={styles.statValue}>{followers.length}</Text>
                    <Text size="xs" c="dimmed">Подписчики</Text>
                  </button>
                  <div className={styles.statBtnDisabled}>
                    <Text fw={800} className={styles.statValue}>{totalPosts}</Text>
                    <Text size="xs" c="dimmed">Публикации</Text>
                  </div>
                </div>

                <div className={styles.levelWrap}>
                  <LevelProgress level={user.level ?? 0} xp={user.xp ?? 0} />
                </div>

                {!user.isPremium && (
                  <Button
                    component={Link}
                    href="/premium"
                    size="sm"
                    radius="xl"
                    fullWidth
                    mt="md"
                    variant="gradient"
                    gradient={{ from: 'yellow', to: 'orange' }}
                    leftSection={<Crown size={14} />}
                  >
                    Открыть Premium
                  </Button>
                )}
              </div>
            </Paper>
          </aside>

          {/* ── ПРАВАЯ КОЛОНКА: ВКЛАДКИ КОНТЕНТА ── */}
          <section className={styles.rightCol}>
            <Tabs value={activeTab} onChange={setActiveTab} radius="md">
              <Tabs.List grow>
                <Tabs.Tab value="posts" leftSection={<FileText size={14} />}>
                  Посты ({localPosts.length})
                </Tabs.Tab>
                <Tabs.Tab value="reposts" leftSection={<Repeat2 size={14} />}>
                  Репосты ({localReposts.length})
                </Tabs.Tab>
                <Tabs.Tab value="likes" leftSection={<Heart size={14} />}>
                  Лайки ({localLiked.length})
                </Tabs.Tab>
                <Tabs.Tab value="settings" leftSection={<SettingsIcon size={14} />}>
                  Настройки
                </Tabs.Tab>
              </Tabs.List>

              <Tabs.Panel value="posts" pt="md">
                {postsLoading ? (
                  <Center py="xl"><Loader /></Center>
                ) : localPosts.length === 0 ? (
                  <Paper p="xl" radius="xl" className={styles.empty}>
                    <Text c="dimmed" ta="center">Ещё нет постов</Text>
                    <Button
                      mt="md"
                      component={Link}
                      href="/posts/new"
                      variant="light"
                      style={{ display: 'block', margin: '1rem auto 0' }}
                    >
                      Создать первый
                    </Button>
                  </Paper>
                ) : (
                  <div className={styles.postsGrid}>
                    {localPosts.map((p) => <PostMiniCard key={p.id} post={p} onLike={handleLike} />)}
                  </div>
                )}
              </Tabs.Panel>

              <Tabs.Panel value="reposts" pt="md">
                {postsLoading ? (
                  <Center py="xl"><Loader /></Center>
                ) : localReposts.length === 0 ? (
                  <Paper p="xl" radius="xl" className={styles.empty}>
                    <Text c="dimmed" ta="center">Репостов пока нет</Text>
                  </Paper>
                ) : (
                  <div className={styles.postsGrid}>
                    {localReposts.map((p) => <PostMiniCard key={p.id} post={p} onLike={handleLike} />)}
                  </div>
                )}
              </Tabs.Panel>

              <Tabs.Panel value="likes" pt="md">
                {likedLoading ? (
                  <Center py="xl"><Loader /></Center>
                ) : localLiked.length === 0 ? (
                  <Paper p="xl" radius="xl" className={styles.empty}>
                    <Text c="dimmed" ta="center">Ничего не лайкнул(а)</Text>
                  </Paper>
                ) : (
                  <div className={styles.postsGrid}>
                    {localLiked.map((p) => <PostMiniCard key={p.id} post={p} onLike={handleLike} />)}
                  </div>
                )}
              </Tabs.Panel>

              <Tabs.Panel value="settings" pt="md">
                <Stack gap="md">
                  <Paper p="lg" radius="xl" className={styles.settingsBlock}>
                    <Text fw={700} size="md" mb="xs">Никнейм</Text>
                    <Text size="xs" c="dimmed" mb="md">
                      Кулдаун смены: {user.isPremium ? '3 дня' : '30 дней'}.
                    </Text>
                    <Group gap="sm" wrap="nowrap" align="flex-end">
                      <TextInput
                        label="Новый ник"
                        value={settingsUsername}
                        onChange={(e) => setSettingsUsername(e.currentTarget.value)}
                        placeholder="Введите никнейм"
                        radius="md"
                        style={{ flex: 1 }}
                      />
                      <Button
                        loading={changingName}
                        onClick={handleSaveUsername}
                        leftSection={<Save size={14} />}
                        radius="md"
                        variant="gradient"
                        gradient={{ from: 'blue', to: 'cyan', deg: 45 }}
                      >
                        Сохранить
                      </Button>
                    </Group>
                  </Paper>

                  <Paper p="lg" radius="xl" className={styles.settingsBlock}>
                    <Group justify="space-between" mb="xs" wrap="nowrap">
                      <Text fw={700} size="md">Баннер профиля</Text>
                      {!user.isPremium && (
                        <Badge size="xs" variant="light" color="violet" leftSection={<Crown size={10} />}>
                          Premium
                        </Badge>
                      )}
                    </Group>
                    <Text size="xs" c="dimmed" mb="md">
                      {user.isPremium
                        ? 'Загрузи своё изображение для шапки профиля. До 10 МБ.'
                        : 'Кастомные баннеры доступны только в Stelar Premium.'}
                    </Text>

                    {user.isPremium ? (
                      <Stack gap="sm">
                        <FileButton onChange={handleBannerUploadAttempt} accept="image/png,image/jpeg,image/webp,image/gif">
                          {(props) => (
                            <div {...props} className={styles.bannerEditor} role="button" tabIndex={0}>
                              {(() => {
                                const bannerStyle = resolveBannerStyle(user.banner)
                                return bannerStyle ? (
                                  <div
                                    className={styles.bannerEditorPreview}
                                    style={{ ...bannerStyle, animation: 'none' }}
                                  />
                                ) : (
                                  <div className={styles.bannerEditorPreview} />
                                )
                              })()}
                              <div className={styles.bannerLockOverlay} style={{ background: 'rgba(0,0,0,0.4)' }}>
                                <Camera size={20} />
                                <Text size="xs" fw={600}>
                                  {uploadingBanner ? 'Загрузка...' : user.banner ? 'Заменить баннер' : 'Загрузить баннер'}
                                </Text>
                              </div>
                            </div>
                          )}
                        </FileButton>
                        {user.banner && (
                          <Button
                            variant="subtle"
                            color="red"
                            size="xs"
                            radius="md"
                            onClick={handleRemoveBanner}
                            loading={removingBanner}
                          >
                            Сбросить баннер
                          </Button>
                        )}
                      </Stack>
                    ) : (
                      <div
                        className={`${styles.bannerEditor} ${styles.bannerEditorLocked}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => setPremiumModalOpen(true)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setPremiumModalOpen(true)
                          }
                        }}
                      >
                        <div className={styles.bannerEditorPreview} />
                        <div className={styles.bannerLockOverlay}>
                          <Lock size={20} />
                          <span className={styles.bannerLockBadge}>
                            <Crown size={10} /> Premium
                          </span>
                        </div>
                      </div>
                    )}

                    <Group gap={6} mt="md" mb="xs">
                      <ImageLucide size={14} className={styles.presetSectionIcon} />
                      <Text fw={700} size="sm">Готовые пресеты</Text>
                    </Group>
                    <Text size="xs" c="dimmed" mb="sm">
                      Пресеты разблокируются по уровню или с Premium.
                    </Text>
                    <div className={styles.bannerPresetsGrid}>
                      {BANNER_PRESETS.map((preset) => {
                        const lvl = user.level ?? 0
                        const unlocked = isBannerUnlocked(preset, lvl, !!user.isPremium)
                        const isActive = user.banner === `preset:${preset.id}`
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            className={`${styles.bannerPresetCard} ${isActive ? styles.bannerPresetCardActive : ''} ${!unlocked ? styles.bannerPresetCardLocked : ''}`}
                            onClick={() => handlePickBannerPreset(preset.id)}
                            disabled={settingBannerPreset}
                          >
                            <div
                              className={`${styles.bannerPresetPreview} ${preset.shimmer ? styles.bannerPresetShimmer : ''}`}
                              style={{ backgroundImage: preset.preview }}
                            />
                            {!unlocked && (
                              <div className={styles.bannerPresetLockOverlay}>
                                <Lock size={16} />
                                <span className={styles.bannerPresetLockText}>
                                  {preset.premiumOnly ? 'Premium' : `LVL ${preset.minLevel}+`}
                                </span>
                              </div>
                            )}
                            {unlocked && isActive && (
                              <div className={styles.bannerPresetCheck}>
                                <Check size={14} />
                              </div>
                            )}
                            <div className={styles.bannerPresetMeta}>
                              <Text size="xs" fw={700} className={styles.bannerPresetName} truncate>
                                {preset.name}
                              </Text>
                              <Text size="9px" c="dimmed" className={styles.bannerPresetDesc} truncate>
                                {preset.description}
                              </Text>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </Paper>

                  <PremiumCustomization />
                </Stack>
              </Tabs.Panel>
            </Tabs>
          </section>
        </div>
      </div>

      {/* ── МОДАЛКА: ДРУЗЬЯ ── */}
      <Modal
        opened={friendsModalOpen}
        onClose={() => setFriendsModalOpen(false)}
        title={
          <Group gap="xs">
            <Users size={18} />
            <Text fw={700}>Друзья ({friends.length})</Text>
          </Group>
        }
        radius="xl"
        size="md"
        centered
        classNames={{
          content: styles.modalContent,
          body: styles.modalBody,
          header: styles.modalHeader,
          overlay: styles.modalOverlay,
          close: styles.modalClose,
          title: styles.modalTitle,
        }}
      >
        {friends.length === 0 ? (
          <Text c="dimmed" ta="center" py="xl">Здесь пока никого нет</Text>
        ) : (
          <ScrollArea h={420} type="auto">
            <Stack gap="xs">
              {friends.map((f) => (
                <UserListRow key={f.id} user={f} onClose={() => setFriendsModalOpen(false)} />
              ))}
            </Stack>
          </ScrollArea>
        )}
      </Modal>

      {/* ── МОДАЛКА: ПОДПИСЧИКИ ── */}
      <Modal
        opened={followersModalOpen}
        onClose={() => setFollowersModalOpen(false)}
        title={
          <Group gap="xs">
            <UserPlus size={18} />
            <Text fw={700}>Подписчики ({followers.length})</Text>
          </Group>
        }
        radius="xl"
        size="md"
        centered
        classNames={{
          content: styles.modalContent,
          body: styles.modalBody,
          header: styles.modalHeader,
          overlay: styles.modalOverlay,
          close: styles.modalClose,
          title: styles.modalTitle,
        }}
      >
        {followers.length === 0 ? (
          <Text c="dimmed" ta="center" py="xl">Здесь пока никого нет</Text>
        ) : (
          <ScrollArea h={420} type="auto">
            <Stack gap="xs">
              {followers.map((f) => {
                const isMutual = following.some((g) => g.id === f.id)
                return (
                  <UserListRow
                    key={f.id}
                    user={f}
                    actionLabel={isMutual ? 'Отписаться' : undefined}
                    actionColor="red"
                    onAction={isMutual ? () => handleUnsubscribe(f.id) : undefined}
                    onClose={() => setFollowersModalOpen(false)}
                  />
                )
              })}
            </Stack>
          </ScrollArea>
        )}
      </Modal>

      <PremiumPromoModal opened={premiumModalOpen} onClose={() => setPremiumModalOpen(false)} />
    </div>
  )
}
