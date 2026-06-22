'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  Stack, Paper, Title, Text, Avatar, Group, ActionIcon, Card, Center, Loader, Divider, Modal,
} from '@mantine/core'
import {
  Heart, MessageCircle, Bookmark, ChevronLeft, ChevronRight, X, Eye,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/contexts/AuthContext'
import {
  useGetBookmarksQuery, useLikePostMutation, useToggleBookmarkMutation, type Post,
} from '@/store/api'
import { UserLevelBadge } from '@/components/UserLevelBadge/UserLevelBadge'
import { PollWidget } from '@/components/Poll/PollWidget'
import styles from './page.module.scss'

function MediaSlider({ medias, onClickImage }: {
  medias: NonNullable<Post['medias']>
  onClickImage: (url: string) => void
}) {
  const [idx, setIdx] = useState(0)
  if (medias.length === 0) return null
  const current = medias[idx]
  const isVideo = current.type === 'VIDEO'
  return (
    <div className={styles.postImageWrap}>
      {isVideo ? (
        <video src={current.url} controls className={styles.postImage} />
      ) : (
        <Image src={current.url} alt="" fill className={styles.postImage}
          onClick={(e) => { e.stopPropagation(); onClickImage(current.url) }}
          style={{ cursor: 'zoom-in' }} />
      )}
      {medias.length > 1 && (
        <>
          <button type="button" className={`${styles.sliderArrow} ${styles.sliderPrev}`}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIdx((i) => (i - 1 + medias.length) % medias.length) }}>
            <ChevronLeft size={18} />
          </button>
          <button type="button" className={`${styles.sliderArrow} ${styles.sliderNext}`}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIdx((i) => (i + 1) % medias.length) }}>
            <ChevronRight size={18} />
          </button>
          <div className={styles.sliderCounter}>{idx + 1} / {medias.length}</div>
        </>
      )}
    </div>
  )
}

export default function BookmarksPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const { data, isLoading: loading } = useGetBookmarksQuery({ page: 1, limit: 50 }, { skip: !user })
  const [likePost] = useLikePostMutation()
  const [toggleBookmark] = useToggleBookmarkMutation()
  const [localPosts, setLocalPosts] = useState<Post[]>([])
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxImage, setLightboxImage] = useState<string | null>(null)

  useEffect(() => {
    if (!isLoading && !user) router.push('/auth')
  }, [user, isLoading, router])

  useEffect(() => { setLocalPosts(data?.posts ?? []) }, [data])

  const handleLike = async (postId: number) => {
    setLocalPosts((prev) => prev.map((p) => {
      if (p.id !== postId) return p
      const wasLiked = !!p.likedByMe
      return { ...p, likedByMe: !wasLiked, likesCount: Math.max(0, (p.likesCount ?? 0) + (wasLiked ? -1 : 1)) }
    }))
    try { await likePost(postId).unwrap() } catch {
      setLocalPosts((prev) => prev.map((p) => {
        if (p.id !== postId) return p
        const wasLiked = !!p.likedByMe
        return { ...p, likedByMe: !wasLiked, likesCount: Math.max(0, (p.likesCount ?? 0) + (wasLiked ? -1 : 1)) }
      }))
    }
  }

  const handleRemove = async (postId: number) => {
    const prev = localPosts
    setLocalPosts((cur) => cur.filter((p) => p.id !== postId))
    try { await toggleBookmark(postId).unwrap() } catch { setLocalPosts(prev) }
  }

  if (isLoading || !user) return null

  return (
    <div className={styles.page}>
      <div className={styles.wrapper}>
        <Stack gap="lg">
          <Paper p="xl" radius="xl" className={styles.header}>
            <Group gap="md" wrap="nowrap" style={{ minWidth: 0 }}>
              <motion.div
                className={styles.singularity}
                animate={{ scale: [0.95, 1.05, 0.95] }}
                transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <motion.div
                  className={styles.singularityCore}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
                >
                  <Bookmark size={20} className={styles.singularityIcon} />
                </motion.div>

                <motion.div
                  className={styles.singularityRing}
                  animate={{ rotate: -360 }}
                  transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
                >
                  <span className={styles.orbitDot} />
                  <span className={styles.orbitDot} />
                </motion.div>

                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className={styles.singularityPulse}
                    initial={{ scale: 0.6, opacity: 0.5 }}
                    animate={{ scale: [0.6, 0.95, 0.6], opacity: [0.5, 0.18, 0.5] }}
                    transition={{ duration: 3.2, repeat: Infinity, delay: i * 0.5, ease: 'easeInOut' }}
                  />
                ))}

                <motion.span
                  className={styles.singularityEye}
                  animate={{ opacity: [0.4, 1, 0.4], scale: [0.85, 1.1, 0.85] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <Eye size={11} />
                </motion.span>
              </motion.div>

              <div style={{ minWidth: 0, flex: 1 }}>
                <Title order={1} className={styles.title}>Закладки</Title>
                <div className={styles.subRow}>
                  <span className={styles.statusBadge}>
                    <Bookmark size={11} />
                    <span>
                      {localPosts.length} {
                        localPosts.length === 1 ? 'пост на орбите' :
                          localPosts.length >= 2 && localPosts.length <= 4 ? 'поста на орбите' :
                            'постов на орбите'
                      }
                    </span>
                  </span>
                  <Text size="xs" className={styles.subHint}>
                    Квантовый архив сохранённых сигналов
                  </Text>
                </div>
              </div>
            </Group>
          </Paper>

          {loading ? (
            <Center py="xl"><Loader /></Center>
          ) : localPosts.length === 0 ? (
            <Paper p="xl" radius="xl" className={styles.empty}>
              <motion.div
                className={styles.emptyHero}
                animate={{ scale: [0.95, 1.05, 0.95] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <Bookmark size={42} />
              </motion.div>
              <Text c="dimmed" ta="center" mt="md">Хранилище пусто</Text>
              <Text c="dimmed" ta="center" size="xs" mt={4}>
                Сохраняй интересные посты — они окажутся здесь
              </Text>
            </Paper>
          ) : (
            <div className={styles.bookmarksGrid}>
              <AnimatePresence mode="popLayout">
                {localPosts.map((post) => {
                  const medias = post.medias ?? []
                  return (
                    <motion.div
                      key={post.id}
                      layout
                      initial={{ opacity: 0, y: 20, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{
                        opacity: 0,
                        scale: 0.7,
                        filter: 'blur(8px)',
                        transition: { duration: 0.45, ease: [0.7, 0, 0.84, 0] },
                      }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      className={styles.cardWrap}
                    >
                      <Card
                        className={styles.postCard}
                        p="md" radius="xl"
                        onClick={(e) => {
                          const t = e.target as HTMLElement
                          if (t.closest('button, a, input, textarea, [role="button"]')) return
                          router.push(`/posts/${post.id}`)
                        }}
                      >
                        <Group mb="md" wrap="nowrap" className={styles.userInfo}>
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
                            <Text size="xs" c="dimmed" mt={2}>
                              {new Date(post.createdAt).toLocaleString('ru-RU')}
                            </Text>
                          </div>
                          <button
                            type="button"
                            className={styles.removeBtn}
                            onClick={(e) => { e.stopPropagation(); void handleRemove(post.id) }}
                            aria-label="Убрать из закладок"
                            title="Убрать из закладок"
                          >
                            <Bookmark size={15} fill="currentColor" />
                          </button>
                        </Group>

                        {medias.length > 0 && (
                          <MediaSlider medias={medias}
                            onClickImage={(url) => { setLightboxImage(url); setLightboxOpen(true) }} />
                        )}

                        {post.embedUrl && (
                          <div className={styles.embedWrap} onClick={(e) => e.stopPropagation()}>
                            <iframe src={post.embedUrl} className={styles.embedFrame}
                              allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                          </div>
                        )}

                        {post.content && (
                          <Text size="sm" mt="md" className={styles.postContent}>{post.content}</Text>
                        )}

                        {post.poll && <PollWidget postId={post.id} poll={post.poll} />}

                        <Divider my="sm" className={styles.divider} />

                        <Group justify="space-between">
                          <Group gap="md">
                            <Group gap={4}>
                              <ActionIcon
                                variant="subtle"
                                size="md"
                                className={`${styles.actionBtn} ${post.likedByMe ? styles.liked : ''}`}
                                onClick={(e) => { e.stopPropagation(); void handleLike(post.id) }}
                              >
                                <Heart size={18} fill={post.likedByMe ? 'currentColor' : 'none'} />
                              </ActionIcon>
                              <Text size="sm" fw={600}>{post.likesCount ?? 0}</Text>
                            </Group>
                            <Group gap={4}>
                              <ActionIcon
                                variant="subtle"
                                size="md"
                                className={styles.actionBtn}
                                component={Link}
                                href={`/posts/${post.id}`}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MessageCircle size={18} />
                              </ActionIcon>
                              <Text size="sm" fw={600}>{post.commentsCount ?? 0}</Text>
                            </Group>
                          </Group>
                        </Group>
                      </Card>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          )}
        </Stack>
      </div>

      <Modal opened={lightboxOpen} onClose={() => setLightboxOpen(false)} size="auto" padding={0}
        withCloseButton={false} centered classNames={{ content: styles.lightbox, body: styles.lightboxBody }}>
        <div className={styles.lightboxWrap}>
          <ActionIcon className={styles.lightboxClose} onClick={() => setLightboxOpen(false)}
            size="lg" radius="xl" variant="filled" color="dark">
            <X size={20} />
          </ActionIcon>
          {lightboxImage && (
            <Image src={lightboxImage} alt="Полное" width={1920} height={1080}
              className={styles.lightboxImage} quality={90} sizes="90vw" />
          )}
        </div>
      </Modal>
    </div>
  )
}
