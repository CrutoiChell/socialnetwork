'use client'

import { use, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  Stack, Paper, Text, Avatar, Group, Button, Card, Tabs,
  Badge, Loader, Center, ActionIcon, Divider,
} from '@mantine/core'
import {
  MessageCircle, UserPlus, UserMinus, Heart, Repeat2, FileText, Crown, Cpu,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { notifications } from '@mantine/notifications'
import { useAuth } from '@/contexts/AuthContext'
import {
  useGetUserByIdQuery,
  useGetUserPostsQuery,
  useGetRelationshipQuery,
  useSubscribeMutation,
  useUnsubscribeMutation,
  useLikePostMutation,
  type Post,
} from '@/store/api'
import { UserLevelBadge } from '@/components/UserLevelBadge/UserLevelBadge'
import { getBannerPresetById } from '@/lib/cosmic-rank'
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

export default function UserProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const userId = Number(id)
  const router = useRouter()
  const { user: me } = useAuth()
  const [activeTab, setActiveTab] = useState<string | null>('posts')
  const [localPosts, setLocalPosts] = useState<Post[]>([])

  const { data: profile, isLoading } = useGetUserByIdQuery(userId, { skip: !Number.isFinite(userId) })
  const { data: postsData, isLoading: postsLoading } = useGetUserPostsQuery(
    { userId, page: 1, limit: 30 },
    { skip: !Number.isFinite(userId) },
  )
  const { data: rel } = useGetRelationshipQuery(userId, { skip: !me || me.id === userId })
  const [subscribe, { isLoading: subLoading }] = useSubscribeMutation()
  const [unsubscribe, { isLoading: unsubLoading }] = useUnsubscribeMutation()
  const [likePost] = useLikePostMutation()

  useEffect(() => {
    setLocalPosts(postsData?.posts ?? [])
  }, [postsData])

  const purePosts = useMemo(() => localPosts.filter((p) => !p.parentPost), [localPosts])
  const reposts = useMemo(() => localPosts.filter((p) => !!p.parentPost), [localPosts])
  const likedPosts = useMemo(() => localPosts.filter((p) => p.likedByMe), [localPosts])

  if (isLoading) return <Center mih="60vh"><Loader /></Center>
  if (!profile) {
    return (
      <div className={styles.page}>
        <div className={styles.wrapper}>
          <Paper p="xl" radius="xl">
            <Text c="dimmed" ta="center">Пользователь не найден</Text>
          </Paper>
        </div>
      </div>
    )
  }

  const isSelf = me?.id === userId
  const isFollowing = rel?.isFollowing
  const areFriends = rel?.areFriends
  const canMessage = rel?.canMessage || rel?.areFriends

  const profileLevel = (profile as { level?: number }).level
  const profileIsPremium = (profile as { isPremium?: boolean }).isPremium
  const profileColorStyle = (profile as { selectedColorStyle?: string | null }).selectedColorStyle ?? null
  const profileBanner = (profile as { banner?: string | null }).banner ?? null

  const handleSubscribe = async () => {
    try {
      if (isFollowing) await unsubscribe(userId).unwrap()
      else await subscribe(userId).unwrap()
    } catch {
      notifications.show({ title: 'Ошибка', message: 'Не удалось обновить подписку', color: 'red' })
    }
  }

  const handleLike = async (postId: number) => {
    setLocalPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p
        const wasLiked = !!p.likedByMe
        return { ...p, likedByMe: !wasLiked, likesCount: Math.max(0, (p.likesCount ?? 0) + (wasLiked ? -1 : 1)) }
      }),
    )
    try {
      await likePost(postId).unwrap()
    } catch {
      // optimistic state already applied; rollback handled by RTK on subsequent refetch
    }
  }

  if (isSelf) {
    if (typeof window !== 'undefined') router.replace('/profile')
    return null
  }

  return (
    <div className={styles.page}>
      <div className={styles.wrapper}>
        <div className={styles.split}>
          {/* ── ЛЕВАЯ КОЛОНКА ── */}
          <aside className={styles.leftCol}>
            <Paper p={0} radius="xl" className={styles.profileCard}>
              {(() => {
                const bannerStyle = resolveBannerStyle(profileBanner)
                return bannerStyle ? (
                  <div className={styles.bannerImage} style={bannerStyle} />
                ) : (
                  <div className={styles.banner} />
                )
              })()}

              <motion.div
                className={styles.drone}
                animate={{
                  x: [0, 5, -3, 4, 0],
                  y: [0, -4, 6, -3, 0],
                }}
                transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
              >
                <motion.div
                  className={styles.droneCore}
                  animate={{
                    boxShadow: [
                      '0 0 8px rgba(0, 240, 255, 0.25)',
                      '0 0 18px rgba(0, 240, 255, 0.55), 0 0 8px rgba(168, 85, 247, 0.4)',
                      '0 0 8px rgba(0, 240, 255, 0.25)',
                    ],
                  }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <Cpu size={12} className={styles.droneIcon} />
                </motion.div>

                {[0, 1].map((i) => (
                  <motion.span
                    key={i}
                    className={styles.droneScan}
                    initial={{ scale: 0.6, opacity: 0.45 }}
                    animate={{ scale: [0.6, 1.6, 1.9], opacity: [0.45, 0.16, 0] }}
                    transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.9, ease: 'easeOut' }}
                  />
                ))}
              </motion.div>

              <div className={styles.profileBody}>
                <div className={styles.avatarWrap}>
                  <Avatar
                    src={profile.avatar ?? undefined}
                    size={104}
                    radius="50%"
                    variant="gradient"
                    gradient={{ from: 'blue', to: 'cyan', deg: 45 }}
                    className={styles.avatar}
                  >
                    {profile.username.charAt(0).toUpperCase()}
                  </Avatar>
                </div>

                <div className={styles.usernameLine}>
                  <UserLevelBadge
                    username={profile.username}
                    level={profileLevel}
                    isPremium={profileIsPremium}
                    selectedColorStyle={profileColorStyle}
                  />
                </div>

                {profileIsPremium && (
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
                  <div className={styles.statBtnDisabled}>
                    <Text fw={800} className={styles.statValue}>{profile._count?.posts ?? 0}</Text>
                    <Text size="xs" c="dimmed">Публикации</Text>
                  </div>
                  <div className={styles.statBtnDisabled}>
                    <Text fw={800} className={styles.statValue}>{profile._count?.followers ?? 0}</Text>
                    <Text size="xs" c="dimmed">Подписчики</Text>
                  </div>
                  <div className={styles.statBtnDisabled}>
                    <Text fw={800} className={styles.statValue}>{profile._count?.following ?? 0}</Text>
                    <Text size="xs" c="dimmed">Подписки</Text>
                  </div>
                </div>

                {me && !isSelf && (
                  <Stack gap="xs" mt="md" w="100%">
                    <Button
                      fullWidth
                      radius="xl"
                      variant={isFollowing ? 'light' : 'gradient'}
                      gradient={{ from: 'blue', to: 'cyan', deg: 45 }}
                      leftSection={isFollowing ? <UserMinus size={16} /> : <UserPlus size={16} />}
                      onClick={handleSubscribe}
                      loading={subLoading || unsubLoading}
                    >
                      {areFriends
                        ? 'Вы друзья'
                        : isFollowing
                          ? 'Отписаться'
                          : 'Подписаться'}
                    </Button>
                    {canMessage && (
                      <Button
                        fullWidth
                        radius="xl"
                        variant="light"
                        color="cyan"
                        leftSection={<MessageCircle size={16} />}
                        onClick={() => router.push(`/chat?with=${userId}`)}
                      >
                        Сообщение
                      </Button>
                    )}
                  </Stack>
                )}
              </div>
            </Paper>
          </aside>

          {/* ── ПРАВАЯ КОЛОНКА ── */}
          <section className={styles.rightCol}>
            <Tabs value={activeTab} onChange={setActiveTab} radius="md">
              <Tabs.List grow>
                <Tabs.Tab value="posts" leftSection={<FileText size={14} />}>
                  Посты ({purePosts.length})
                </Tabs.Tab>
                <Tabs.Tab value="reposts" leftSection={<Repeat2 size={14} />}>
                  Репосты ({reposts.length})
                </Tabs.Tab>
                <Tabs.Tab value="likes" leftSection={<Heart size={14} />}>
                  Лайки ({likedPosts.length})
                </Tabs.Tab>
              </Tabs.List>

              <Tabs.Panel value="posts" pt="md">
                {postsLoading ? (
                  <Center py="xl"><Loader /></Center>
                ) : purePosts.length === 0 ? (
                  <Paper p="xl" radius="xl" className={styles.empty}>
                    <Text c="dimmed" ta="center">У этого пользователя пока нет постов</Text>
                  </Paper>
                ) : (
                  <div className={styles.postsGrid}>
                    {purePosts.map((p) => <PostMiniCard key={p.id} post={p} onLike={handleLike} />)}
                  </div>
                )}
              </Tabs.Panel>

              <Tabs.Panel value="reposts" pt="md">
                {postsLoading ? (
                  <Center py="xl"><Loader /></Center>
                ) : reposts.length === 0 ? (
                  <Paper p="xl" radius="xl" className={styles.empty}>
                    <Text c="dimmed" ta="center">Репостов пока нет</Text>
                  </Paper>
                ) : (
                  <div className={styles.postsGrid}>
                    {reposts.map((p) => <PostMiniCard key={p.id} post={p} onLike={handleLike} />)}
                  </div>
                )}
              </Tabs.Panel>

              <Tabs.Panel value="likes" pt="md">
                {postsLoading ? (
                  <Center py="xl"><Loader /></Center>
                ) : likedPosts.length === 0 ? (
                  <Paper p="xl" radius="xl" className={styles.empty}>
                    <Text c="dimmed" ta="center">В этой категории пока нет публикаций</Text>
                  </Paper>
                ) : (
                  <div className={styles.postsGrid}>
                    {likedPosts.map((p) => <PostMiniCard key={p.id} post={p} onLike={handleLike} />)}
                  </div>
                )}
              </Tabs.Panel>
            </Tabs>
          </section>
        </div>
      </div>
    </div>
  )
}
