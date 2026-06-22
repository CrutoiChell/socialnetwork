'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import {
  useBoostPostMutation,
  useDeleteOwnPostMutation,
  useGetPostsQuery,
  useGetSocialBundleQuery,
  useLikePostMutation,
  useToggleBookmarkMutation,
  useRepostPostMutation,
  type Post,
  type Poll,
} from '@/store/api'
import {
  Container, Card, Text, Avatar, Group, Stack, ActionIcon, TextInput, Button,
  Paper, Divider, Modal, Loader, Center, Textarea, SegmentedControl, Image as MImage,
} from '@mantine/core'
import {
  Heart, MessageCircle, Search, Rocket, Bookmark, Repeat2, Trash2, X,
  ChevronLeft, ChevronRight, Share2, Orbit, Radio, Satellite,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { notifications } from '@mantine/notifications'
import { FeedRouteSkeleton } from '@/components/route-skeletons/FeedRouteSkeleton'
import { UserLevelBadge } from '@/components/UserLevelBadge/UserLevelBadge'
import { PollWidget } from '@/components/Poll/PollWidget'
import styles from './page.module.scss'

function PostMediaSlider({ medias, alt, onClickImage }: {
  medias: NonNullable<Post['medias']>
  alt: string
  onClickImage: (url: string) => void
}) {
  const [idx, setIdx] = useState(0)
  if (medias.length === 0) return null
  const current = medias[idx]
  const isVideo = current.type === 'VIDEO'
  const prev = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation()
    setIdx((i) => (i - 1 + medias.length) % medias.length)
  }
  const next = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation()
    setIdx((i) => (i + 1) % medias.length)
  }

  return (
    <div className={styles.postImageWrap}>
      {isVideo ? (
        <video
          src={current.url}
          controls
          playsInline
          className={styles.postMediaNatural}
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <img
          src={current.url}
          alt={alt}
          className={styles.postMediaNatural}
          loading="lazy"
          onClick={(e) => { e.stopPropagation(); onClickImage(current.url) }}
        />
      )}
      {medias.length > 1 && (
        <>
          <button type="button" className={`${styles.sliderArrow} ${styles.sliderPrev}`} onClick={prev} aria-label="Назад">
            <ChevronLeft size={18} />
          </button>
          <button type="button" className={`${styles.sliderArrow} ${styles.sliderNext}`} onClick={next} aria-label="Вперёд">
            <ChevronRight size={18} />
          </button>
          <div className={styles.sliderDots}>
            {medias.map((_, i) => (
              <span key={i} className={`${styles.sliderDot} ${i === idx ? styles.sliderDotActive : ''}`} />
            ))}
          </div>
          <div className={styles.sliderCounter}>{idx + 1} / {medias.length}</div>
        </>
      )}
    </div>
  )
}

export default function FeedPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [searchValue, setSearchValue] = useState('')
  const [feedFilter, setFeedFilter] = useState<'recommended' | 'popular' | 'friends' | 'subscriptions'>('recommended')
  const [repostOpen, setRepostOpen] = useState(false)
  const [repostTarget, setRepostTarget] = useState<Post | null>(null)
  const [repostComment, setRepostComment] = useState('')
  const [feedPageIndex, setFeedPageIndex] = useState(1)
  const [allPosts, setAllPosts] = useState<Post[]>([])
  const [hasMore, setHasMore] = useState(true)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxImage, setLightboxImage] = useState<string | null>(null)
  const [premiumModalOpen, setPremiumModalOpen] = useState(false)
  const observerTarget = useRef<HTMLDivElement>(null)

  const { data: feedPage, isLoading: postsLoading, isFetching } = useGetPostsQuery(
    { page: feedPageIndex, limit: 20 },
    { skip: !user },
  )
  const { data: social } = useGetSocialBundleQuery(undefined, { skip: !user })
  const [likePost] = useLikePostMutation()
  const [boostPost, { isLoading: boosting }] = useBoostPostMutation()
  const [toggleBookmark] = useToggleBookmarkMutation()
  const [repostPost, { isLoading: reposting }] = useRepostPostMutation()
  const [deleteOwnPost] = useDeleteOwnPostMutation()

  const handleLike = async (postId: number) => {
    setAllPosts((prev) => prev.map((p) => {
      if (p.id !== postId) return p
      const wasLiked = !!p.likedByMe
      return { ...p, likedByMe: !wasLiked, likesCount: Math.max(0, (p.likesCount ?? 0) + (wasLiked ? -1 : 1)) }
    }))
    try { await likePost(postId).unwrap() } catch {
      setAllPosts((prev) => prev.map((p) => {
        if (p.id !== postId) return p
        const wasLiked = !!p.likedByMe
        return { ...p, likedByMe: !wasLiked, likesCount: Math.max(0, (p.likesCount ?? 0) + (wasLiked ? -1 : 1)) }
      }))
    }
  }

  const handleBookmark = async (postId: number) => {
    const prev = allPosts.find((p) => p.id === postId)?.bookmarkedByMe ?? false
    setAllPosts((cur) => cur.map((p) => (p.id === postId ? { ...p, bookmarkedByMe: !prev } : p)))
    try { await toggleBookmark(postId).unwrap() } catch {
      setAllPosts((cur) => cur.map((p) => (p.id === postId ? { ...p, bookmarkedByMe: prev } : p)))
    }
  }

  const handleBoost = async (postId: number) => {
    if (!user?.isPremium) {
      setPremiumModalOpen(true)
      return
    }
    setAllPosts((prev) => {
      const idx = prev.findIndex((p) => p.id === postId)
      if (idx === -1) return prev
      const updated = { ...prev[idx], isBoosted: true }
      const rest = prev.filter((p) => p.id !== postId)
      return [updated, ...rest]
    })
    try {
      const res = await boostPost(postId).unwrap()
      notifications.show({ title: 'Пост в топе', message: `Осталось бустов: ${res.boostTokensLeft}`, color: 'blue' })
    } catch (err) {
      setAllPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, isBoosted: false } : p)))
      const msg = (err as { data?: { message?: string } })?.data?.message ?? 'Не удалось забустить'
      notifications.show({ title: 'Ошибка', message: msg, color: 'red' })
    }
  }

  const handleDelete = async (postId: number) => {
    const prev = allPosts
    setAllPosts((cur) => cur.filter((p) => p.id !== postId))
    try { await deleteOwnPost(postId).unwrap() } catch { setAllPosts(prev) }
  }

  const openRepost = (post: Post) => { setRepostTarget(post); setRepostComment(''); setRepostOpen(true) }

  const submitRepost = async () => {
    if (!repostTarget) return
    try {
      await repostPost({ postId: repostTarget.id, content: repostComment.trim() }).unwrap()
      setRepostOpen(false)
      setRepostTarget(null)
      setRepostComment('')
      notifications.show({ title: 'Готово', message: 'Репост опубликован', color: 'teal' })
      window.location.href = '/feed'
    } catch {
      notifications.show({ title: 'Ошибка', message: 'Не удалось сделать репост', color: 'red' })
    }
  }

  const handlePollChange = (postId: number, poll: Poll) => {
    setAllPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, poll } : p)))
  }

  const handleShare = async (e: React.MouseEvent, post: Post) => {
    e.preventDefault()
    e.stopPropagation()
    const url = `${window.location.origin}/posts/${post.id}`
    const shareData = {
      title: `Пост от @${post.author.username}`,
      text: post.content?.slice(0, 100) ?? '',
      url,
    }
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share(shareData)
        return
      }
    } catch {}
    try {
      await navigator.clipboard.writeText(url)
      notifications.show({
        title: 'Ссылка скопирована',
        message: 'Поделись постом с друзьями',
        color: 'cyan',
      })
    } catch {
      notifications.show({
        title: 'Не удалось',
        message: 'Скопируй ссылку вручную',
        color: 'red',
      })
    }
  }

  useEffect(() => {
    if (!user) { setFeedPageIndex(1); setAllPosts([]); setHasMore(true) }
  }, [user])

  useEffect(() => {
    if (!feedPage) return
    const { posts: batch, hasMore: more, page: respPage } = feedPage
    setAllPosts((prev) => {
      if (respPage === 1) return batch
      const seen = new Set(prev.map((p) => p.id))
      return [...prev, ...batch.filter((p) => !seen.has(p.id))]
    })
    setHasMore(more)
  }, [feedPage])

  useEffect(() => {
    const el = observerTarget.current
    if (!el || !user) return
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting
        if (!visible || !hasMore || isFetching || searchValue.trim()) return
        setFeedPageIndex((p) => p + 1)
      },
      { threshold: 0.1, rootMargin: '120px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasMore, isFetching, user, searchValue])

  useEffect(() => {
    if (!isLoading && !user) router.push('/auth')
  }, [user, isLoading, router])

  const filteredPosts = useMemo(() => {
    let base = allPosts
    const friendIds = new Set((social?.friends ?? []).map((u) => u.id))
    const followingIds = new Set((social?.following ?? []).map((u) => u.id))

    if (feedFilter === 'popular') {
      base = [...allPosts].sort((a, b) => {
        const aScore = (a.likesCount ?? 0) + (a.commentsCount ?? 0) * 2
        const bScore = (b.likesCount ?? 0) + (b.commentsCount ?? 0) * 2
        return bScore - aScore
      })
    } else if (feedFilter === 'friends') {
      base = allPosts.filter((p) => friendIds.has(p.author.id))
    } else if (feedFilter === 'subscriptions') {
      base = allPosts.filter((p) => followingIds.has(p.author.id))
    }

    if (!searchValue.trim()) return base
    const q = searchValue.toLowerCase()
    return base.filter((p) =>
      p.content.toLowerCase().includes(q) || p.author.username.toLowerCase().includes(q),
    )
  }, [allPosts, searchValue, feedFilter, social])

  if (isLoading) return <FeedRouteSkeleton />
  if (!user) return null

  const goToPost = (postId: number) => router.push(`/posts/${postId}`)

  function renderPostCard(
    post: Post,
    isAd: boolean,
    medias: NonNullable<Post['medias']>,
    isOwn: boolean,
  ) {
    const cardInner = (
      <Card
        key={post.id}
        className={`${styles.postCard} ${isAd ? styles.postCardAd : ''} ${post.isBoosted ? styles.postCardBoosted : ''}`}
        p="md" radius="xl"
        onClick={(e) => {
          const t = e.target as HTMLElement
          if (t.closest('button, a, input, textarea, [role="button"]')) return
          if (!isAd) goToPost(post.id)
        }}
      >
        {!isAd && (
          <Group mb="sm" wrap="nowrap" className={styles.userInfo}>
            <Avatar src={post.author.avatar ?? undefined} size="md" radius="xl"
              component={Link} href={`/users/${post.author.id}`} color="blue">
              {post.author.username.charAt(0).toUpperCase()}
            </Avatar>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Link href={`/users/${post.author.id}`} className={styles.authorLink}>
                <UserLevelBadge
                  username={post.author.username}
                  level={post.author.level}
                  isPremium={post.author.isPremium}
                  selectedColorStyle={post.author.selectedColorStyle}
                  hideBadge
                />
              </Link>
              <Text size="xs" c="dimmed">
                {new Date(post.createdAt).toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
              </Text>
            </div>
            {post.isBoosted && (
              <span className={styles.boostBadge}><Rocket size={12} /></span>
            )}
            {isOwn && (
              <ActionIcon variant="subtle" color="red" size="sm"
                onClick={(e) => { e.stopPropagation(); if (confirm('Удалить пост?')) void handleDelete(post.id) }}>
                <Trash2 size={14} />
              </ActionIcon>
            )}
          </Group>
        )}

        {isAd && <div className={styles.adLabel}>Реклама</div>}

        {medias.length > 0 && (
          <PostMediaSlider medias={medias} alt={isAd ? 'Реклама' : `Фото: ${post.author.username}`}
            onClickImage={(url) => { setLightboxImage(url); setLightboxOpen(true) }} />
        )}

        {post.embedUrl && (
          <div className={styles.embedWrap} onClick={(e) => e.stopPropagation()}>
            <iframe src={post.embedUrl} className={styles.embedFrame}
              allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
          </div>
        )}

        {post.parentPost && (
          <Paper p="sm" radius="md" mt="sm" className={styles.repostInner}
            onClick={(e) => { e.stopPropagation(); router.push(`/posts/${post.parentPost?.id}`) }}>
            <Text size="xs" c="dimmed" mb="xs">
              <Repeat2 size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Репост
            </Text>
            <Group gap="xs" mb="xs">
              <Avatar src={post.parentPost.author.avatar ?? undefined} size="sm" radius="xl">
                {post.parentPost.author.username.charAt(0).toUpperCase()}
              </Avatar>
              <UserLevelBadge
                username={post.parentPost.author.username}
                level={post.parentPost.author.level}
                isPremium={post.parentPost.author.isPremium}
                selectedColorStyle={post.parentPost.author.selectedColorStyle}
                hideBadge
                size="xs"
              />
            </Group>
            {(post.parentPost.medias?.length ?? 0) > 0 && post.parentPost.medias?.[0] && (
              <div className={styles.repostMediaWrap}>
                {post.parentPost.medias[0].type === 'VIDEO' ? (
                  <video src={post.parentPost.medias[0].url} className={styles.postMediaNatural} muted playsInline />
                ) : (
                  <img src={post.parentPost.medias[0].url} alt="" className={styles.postMediaNatural} loading="lazy" />
                )}
              </div>
            )}
            {post.parentPost.content && (
              <Text size="sm" lineClamp={3} mt="xs">{post.parentPost.content}</Text>
            )}
          </Paper>
        )}

        {post.content && (
          <Text size="sm" mt="sm" className={styles.postContent}>
            {post.content}
          </Text>
        )}

        {post.poll && (
          <PollWidget postId={post.id} poll={post.poll}
            onPollChange={(p) => handlePollChange(post.id, p)} />
        )}

        {!isAd && (
          <>
            <Divider my="sm" />
            <Group justify="space-between" className={styles.actions}>
              <Group gap="xs">
                <Group gap={2}>
                  <ActionIcon variant="subtle" size="md"
                    className={`${styles.actionBtn} ${post.likedByMe ? styles.actionBtnLiked : ''}`}
                    onClick={(e) => { e.stopPropagation(); void handleLike(post.id) }}
                    radius="xl">
                    <Heart size={16} fill={post.likedByMe ? 'currentColor' : 'none'} />
                  </ActionIcon>
                  <Text size="xs" fw={600}>{post.likesCount ?? 0}</Text>
                </Group>
                <Group gap={2}>
                  <ActionIcon variant="subtle" size="md" className={styles.actionBtn}
                    onClick={(e) => { e.stopPropagation(); goToPost(post.id) }} radius="xl">
                    <MessageCircle size={16} />
                  </ActionIcon>
                  <Text size="xs" fw={600}>{post.commentsCount ?? 0}</Text>
                </Group>
                <ActionIcon variant="subtle" size="md" className={styles.actionBtn}
                  onClick={(e) => { e.stopPropagation(); openRepost(post) }} radius="xl">
                  <Repeat2 size={16} />
                </ActionIcon>
                <ActionIcon variant="subtle" size="md"
                  className={`${styles.actionBtn} ${post.bookmarkedByMe ? styles.actionBtnBookmarked : ''}`}
                  onClick={(e) => { e.stopPropagation(); void handleBookmark(post.id) }} radius="xl">
                  <Bookmark size={16} fill={post.bookmarkedByMe ? 'currentColor' : 'none'} />
                </ActionIcon>
                <ActionIcon variant="subtle" size="md" className={styles.actionBtn}
                  onClick={(e) => handleShare(e, post)} radius="xl" title="Поделиться">
                  <Share2 size={16} />
                </ActionIcon>
                {isOwn && !post.isBoosted && (
                  <ActionIcon variant="subtle" size="md" className={styles.actionBtn}
                    onClick={(e) => { e.stopPropagation(); void handleBoost(post.id) }}
                    radius="xl" loading={boosting} title="Забустить">
                    <Rocket size={16} />
                  </ActionIcon>
                )}
              </Group>
            </Group>
          </>
        )}
      </Card>
    )

    if (isAd && post.adTargetUrl) {
      return (
        <a key={post.id} href={post.adTargetUrl} target="_blank" rel="noreferrer"
          className={`${styles.adLink} ${styles.cardWrap}`}>
          {cardInner}
        </a>
      )
    }
    return <div key={post.id} className={styles.cardWrap}>{cardInner}</div>
  }

  return (
    <div className={`${styles.page} ${styles.visible}`}>
      <Container size="xl" className={styles.container}>
        <Stack gap="lg">
          <Paper className={styles.header} p="xl" radius="xl">
            <div className={styles.headerInner}>
              <motion.div
                className={styles.signalReceiver}
                animate={{ y: [-6, 6, -6] }}
                transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <motion.div
                  className={styles.signalOrbit}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
                >
                  <Orbit size={56} className={styles.signalOrbitIcon} />
                </motion.div>

                <div className={styles.signalCore}>
                  <Satellite size={20} className={styles.signalSatellite} />
                </div>

                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className={styles.signalRing}
                    initial={{ scale: 0.6, opacity: 0.55 }}
                    animate={{ scale: [0.6, 1.6, 1.9], opacity: [0.55, 0.18, 0] }}
                    transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8, ease: 'easeOut' }}
                  />
                ))}

                <motion.div
                  className={styles.signalDot}
                  animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                />
              </motion.div>

              <div className={styles.headerTextCol}>
                <div className={styles.titleRow}>
                  <Text className={styles.title}>ЛЕНТА</Text>
                  <span className={styles.titleBadge}>
                    <Radio size={11} />
                    <span>Signal Receiver</span>
                  </span>
                </div>
                <Text className={styles.headerSub}>
                  Приёмник сигналов космической ленты — улавливает свежие посты в реальном времени
                </Text>
                <TextInput
                  placeholder="Поиск по ленте..."
                  leftSection={<Search size={18} />}
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.currentTarget.value)}
                  radius="xl"
                  size="md"
                  className={styles.searchInput}
                />
              </div>
            </div>
          </Paper>

          <SegmentedControl
            value={feedFilter}
            onChange={(v) => setFeedFilter(v as typeof feedFilter)}
            radius="xl"
            fullWidth
            className={styles.feedFilter}
            data={[
              { label: 'Рекомендации', value: 'recommended' },
              { label: 'Популярное', value: 'popular' },
              { label: 'Друзья', value: 'friends' },
              { label: 'Подписки', value: 'subscriptions' },
            ]}
          />

          {postsLoading ? <FeedRouteSkeleton /> : (
            <div className={styles.masonry}>
              {filteredPosts.map((post) => {
                const isAd = !!post.isAd
                const medias = post.medias ?? []
                const isOwn = user.id === post.author.id
                return renderPostCard(post, isAd, medias, isOwn)
              })}
            </div>
          )}

          {hasMore && !searchValue && feedFilter === 'recommended' && (
            <div ref={observerTarget} className={styles.loadingTrigger}>
              {isFetching && <Center py="xl"><Loader size="md" /></Center>}
            </div>
          )}

          {filteredPosts.length === 0 && !postsLoading && (
            <Paper p="xl" radius="xl" className={styles.emptyState}>
              <Text c="dimmed" ta="center" size="lg">
                {searchValue
                  ? 'Ничего не найдено'
                  : feedFilter === 'friends'
                    ? 'У ваших друзей пока нет публикаций в этой ленте'
                    : feedFilter === 'subscriptions'
                      ? 'У авторов, на которых вы подписаны, пока нет публикаций'
                      : 'Постов пока нет'}
              </Text>
            </Paper>
          )}
        </Stack>
      </Container>

      <Modal opened={lightboxOpen} onClose={() => setLightboxOpen(false)} size="auto" padding={0}
        withCloseButton={false} centered classNames={{ content: styles.lightbox, body: styles.lightboxBody }}>
        <div className={styles.lightboxWrap}>
          <ActionIcon
            className={styles.lightboxClose}
            onClick={() => setLightboxOpen(false)}
            size="lg" radius="xl" variant="filled" color="dark">
            <X size={20} />
          </ActionIcon>
          {lightboxImage && (
            <MImage src={lightboxImage} alt="Полное изображение" className={styles.lightboxImage} />
          )}
        </div>
      </Modal>

      <Modal opened={repostOpen} onClose={() => setRepostOpen(false)} title="Репост" radius="xl" centered>
        <Stack gap="md">
          <Textarea placeholder="Добавить комментарий (опционально)..." autosize minRows={3}
            value={repostComment} onChange={(e) => setRepostComment(e.currentTarget.value)} />
          {repostTarget && (
            <Paper p="sm" radius="md" className={styles.repostInner}>
              <Group gap="xs" mb="xs">
                <Avatar src={repostTarget.author.avatar ?? undefined} size="sm" radius="xl">
                  {repostTarget.author.username.charAt(0).toUpperCase()}
                </Avatar>
                <Text size="xs" fw={700}>@{repostTarget.author.username}</Text>
              </Group>
              <Text size="sm" lineClamp={3}>{repostTarget.content}</Text>
            </Paper>
          )}
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setRepostOpen(false)}>Отмена</Button>
            <Button loading={reposting} variant="gradient" gradient={{ from: 'blue', to: 'cyan', deg: 45 }}
              onClick={() => void submitRepost()}>Опубликовать</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={premiumModalOpen}
        onClose={() => setPremiumModalOpen(false)}
        radius="xl"
        centered
        size="md"
        padding="xl"
        title={null}
      >
        <Stack gap="lg">
          <div className={styles.premiumModalBanner}>
            <div className={styles.premiumModalTitle}>
              Для этого действия необходим Stelar Premium
            </div>
            <ul className={styles.premiumFeatureList}>
              <li>Космическая кастомизация профиля — уникальные цвета и стили никнейма</li>
              <li>Анимированные неоновые цвета никнейма (NEBULA, SUPERNOVA и другие)</li>
              <li>Эксклюзивные темы оформления: DEFAULT, NEBULA, SUPERNOVA</li>
              <li>Увеличенный лимит загрузки медиа до 30 МБ</li>
              <li>Буст постов — поднимай свои публикации в топ ленты</li>
            </ul>
          </div>
          <Group justify="flex-end" gap="sm">
            <Button variant="subtle" onClick={() => setPremiumModalOpen(false)}>Закрыть</Button>
            <Button
              variant="gradient"
              gradient={{ from: 'violet', to: 'cyan', deg: 45 }}
              onClick={() => { setPremiumModalOpen(false); router.push('/premium') }}
            >
              Узнать подробнее и подключить
            </Button>
          </Group>
        </Stack>
      </Modal>
    </div>
  )
}
