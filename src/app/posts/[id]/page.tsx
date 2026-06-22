'use client'

import { use, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  Stack, Paper, Text, Avatar, Group, ActionIcon, Loader, Center,
  TextInput, Button, Skeleton, Modal,
} from '@mantine/core'
import {
  Heart, MessageCircle, Bookmark, Repeat2, Send, ArrowLeft, Trash2, X,
  ChevronLeft, ChevronRight, Share2, RadioTower, Home, Sparkles,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { notifications } from '@mantine/notifications'
import { useAuth } from '@/contexts/AuthContext'
import {
  useGetPostByIdQuery, useGetPostCommentsQuery,
  useLikePostMutation, useToggleBookmarkMutation,
  useAddCommentMutation, useDeleteCommentMutation,
  useDeleteOwnPostMutation, type Post,
} from '@/store/api'
import { UserLevelBadge } from '@/components/UserLevelBadge/UserLevelBadge'
import { toAbsoluteMediaUrl } from '@/lib/media-url'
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
    <div className={styles.mediaWrap}>
      {isVideo ? (
        <video src={current.url} controls className={styles.media} />
      ) : (
        <Image
          src={current.url}
          alt="Медиа"
          fill
          className={styles.media}
          sizes="(max-width: 768px) 100vw, 760px"
          onClick={() => onClickImage(current.url)}
          style={{ cursor: 'zoom-in' }}
        />
      )}
      {medias.length > 1 && (
        <>
          <button type="button"
            className={`${styles.sliderArrow} ${styles.sliderPrev}`}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIdx((i) => (i - 1 + medias.length) % medias.length) }}>
            <ChevronLeft size={20} />
          </button>
          <button type="button"
            className={`${styles.sliderArrow} ${styles.sliderNext}`}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIdx((i) => (i + 1) % medias.length) }}>
            <ChevronRight size={20} />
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

function NotFoundState({ postId, onBack }: { postId: number | null; onBack: () => void }) {
  const router = useRouter()
  return (
    <div className={styles.page}>
      <div className={styles.wrapper}>
        <Stack gap="lg" align="center" py="xl">
          <motion.div
            className={styles.lostSignal}
            animate={{ y: [-6, 6, -6] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <motion.div
              className={styles.lostSignalCore}
              animate={{
                boxShadow: [
                  '0 0 16px rgba(255, 42, 95, 0.4)',
                  '0 0 32px rgba(255, 42, 95, 0.85)',
                  '0 0 16px rgba(255, 42, 95, 0.4)',
                ],
              }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            >
              <RadioTower size={28} />
            </motion.div>

            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className={styles.lostSignalWave}
                initial={{ scale: 0.55, opacity: 0.6 }}
                animate={{ scale: [0.55, 1.6, 2.1], opacity: [0.6, 0.18, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.7, ease: 'easeOut' }}
              />
            ))}
          </motion.div>

          <Stack gap={6} align="center" maw={520}>
            <Text className={styles.lostTitle}>Сигнал потерян</Text>
            <Text size="sm" c="dimmed" ta="center">
              Пост {postId != null && Number.isFinite(postId) ? `#${postId}` : ''} не найден или был удалён автором.
              Возможно, ссылка устарела или указывает на несуществующую координату в космосе.
            </Text>
          </Stack>

          <Group gap="sm" mt="md">
            <Button
              variant="subtle"
              radius="xl"
              leftSection={<ArrowLeft size={16} />}
              onClick={onBack}
            >
              Назад
            </Button>
            <Button
              radius="xl"
              variant="gradient"
              gradient={{ from: 'blue', to: 'cyan', deg: 45 }}
              leftSection={<Home size={16} />}
              onClick={() => router.push('/feed')}
            >
              К ленте
            </Button>
          </Group>
        </Stack>
      </div>
    </div>
  )
}

export default function PostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { user } = useAuth()
  const [commentText, setCommentText] = useState('')
  const [page, setPage] = useState(1)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxImage, setLightboxImage] = useState<string | null>(null)

  const parsedId = Number(id)
  const isValidId =
    Number.isFinite(parsedId) &&
    Number.isInteger(parsedId) &&
    parsedId > 0 &&
    String(parsedId) === String(id).trim()
  const postId = isValidId ? parsedId : 0

  const {
    data: post,
    isLoading,
    isError,
    refetch,
  } = useGetPostByIdQuery(postId, { skip: !isValidId })

  const {
    data: commentsData,
    isLoading: loadingComments,
  } = useGetPostCommentsQuery(
    { postId, page, limit: 20 },
    { skip: !isValidId || !post },
  )

  const [likePost] = useLikePostMutation()
  const [toggleBookmark] = useToggleBookmarkMutation()
  const [addComment, { isLoading: posting }] = useAddCommentMutation()
  const [deleteComment] = useDeleteCommentMutation()
  const [deletePost] = useDeleteOwnPostMutation()

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back()
    } else {
      router.push('/feed')
    }
  }

  if (!isValidId) {
    return <NotFoundState postId={null} onBack={handleBack} />
  }

  if (isLoading) {
    return (
      <div className={styles.page}>
        <Center mih="60vh">
          <Loader />
        </Center>
      </div>
    )
  }

  if (isError || !post) {
    return <NotFoundState postId={postId} onBack={handleBack} />
  }

  const submit = async () => {
    const text = commentText.trim()
    if (!text) return
    try {
      await addComment({ postId, text }).unwrap()
      setCommentText('')
      refetch()
    } catch {
      notifications.show({ title: 'Ошибка', message: 'Не удалось отправить', color: 'red' })
    }
  }

  const openImage = (url: string) => {
    setLightboxImage(url)
    setLightboxOpen(true)
  }

  const handleLike = async () => {
    try {
      await likePost(postId).unwrap()
    } catch {
      // optimistic update handled in api.ts
    }
  }

  const handleBookmark = async () => {
    try {
      await toggleBookmark(postId).unwrap()
    } catch {
      notifications.show({ title: 'Ошибка', message: 'Не удалось обновить закладку', color: 'red' })
    }
  }

  const handleShare = async () => {
    const url = `${window.location.origin}/posts/${postId}`
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: `Пост от @${post.author.username}`, url })
        return
      }
    } catch {
      // user cancelled share — ignore
    }
    try {
      await navigator.clipboard.writeText(url)
      notifications.show({ title: 'Ссылка скопирована', message: '', color: 'cyan' })
    } catch {
      notifications.show({ title: 'Не удалось', message: 'Скопируй ссылку вручную', color: 'red' })
    }
  }

  const isOwn = user?.id === post.author.id
  const medias = post.medias ?? []

  return (
    <div className={styles.page}>
      <div className={styles.wrapper}>
        <Stack gap="lg" py="xl">
          <Button
            variant="subtle"
            leftSection={<ArrowLeft size={16} />}
            onClick={handleBack}
            w="fit-content"
            className={styles.backBtn}
          >
            Назад
          </Button>

          <Paper p="xl" radius="xl" className={styles.card}>
            <Group mb="md" wrap="nowrap" align="center">
              <Link href={`/users/${post.author.id}`} className={styles.authorAvatarLink}>
                <Avatar
                  src={post.author.avatar ?? undefined}
                  size={48}
                  radius="50%"
                  color="blue"
                  className={styles.authorAvatar}
                >
                  {post.author.username.charAt(0).toUpperCase()}
                </Avatar>
              </Link>
              <div style={{ flex: 1, minWidth: 0 }}>
                <Link href={`/users/${post.author.id}`} className={styles.authorLink}>
                  <UserLevelBadge
                    username={post.author.username}
                    level={post.author.level}
                    isPremium={post.author.isPremium}
                    selectedColorStyle={post.author.selectedColorStyle}
                  />
                </Link>
                <Text size="xs" c="dimmed" mt={2}>
                  {new Date(post.createdAt).toLocaleString('ru-RU')}
                </Text>
              </div>
              {isOwn && (
                <ActionIcon
                  variant="subtle"
                  size="lg"
                  className={styles.deleteBtn}
                  onClick={async () => {
                    if (confirm('Удалить пост?')) {
                      try {
                        await deletePost(postId).unwrap()
                        router.push('/feed')
                      } catch {
                        notifications.show({ title: 'Ошибка', message: 'Не удалось удалить пост', color: 'red' })
                      }
                    }
                  }}
                >
                  <Trash2 size={16} />
                </ActionIcon>
              )}
            </Group>

            {medias.length > 0 && <MediaSlider medias={medias} onClickImage={openImage} />}

            {post.embedUrl && (
              <div className={styles.embedWrap}>
                <iframe
                  src={post.embedUrl}
                  className={styles.embedFrame}
                  allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )}

            {post.parentPost && (
              <Paper p="md" radius="lg" mt="md" className={styles.repostInner}>
                <Text size="xs" c="dimmed" mb="xs">
                  <Repeat2 size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  Репост поста @{post.parentPost.author.username}
                </Text>
                <div onClick={() => router.push(`/posts/${post.parentPost?.id}`)} style={{ cursor: 'pointer' }}>
                  <Group gap="xs" mb="xs">
                    <Avatar
                      src={post.parentPost.author.avatar ?? undefined}
                      size="sm"
                      radius="xl"
                      component={Link}
                      href={`/users/${post.parentPost.author.id}`}
                      onClick={(e) => e.stopPropagation()}
                    >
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
                    <Text size="xs" c="dimmed" ml="auto">
                      {new Date(post.parentPost.createdAt).toLocaleDateString('ru-RU')}
                    </Text>
                  </Group>

                  {(post.parentPost.medias?.length ?? 0) > 0 && post.parentPost.medias?.[0] && (
                    <div className={styles.repostMediaWrap}>
                      {post.parentPost.medias[0].type === 'VIDEO' ? (
                        <video src={post.parentPost.medias[0].url} className={styles.repostMedia} muted />
                      ) : (
                        <Image
                          src={post.parentPost.medias[0].url}
                          alt=""
                          fill
                          sizes="(max-width: 768px) 100vw, 760px"
                          className={styles.repostMedia}
                        />
                      )}
                      {(post.parentPost.medias.length ?? 0) > 1 && (
                        <span className={styles.repostMediaCount}>
                          +{post.parentPost.medias.length - 1}
                        </span>
                      )}
                    </div>
                  )}

                  {post.parentPost.embedUrl && (
                    <Text size="xs" c="dimmed" mt="xs">
                      🎬 Видео-вложение
                    </Text>
                  )}

                  {post.parentPost.content && (
                    <Text size="sm" lineClamp={4} mt="xs">
                      {post.parentPost.content}
                    </Text>
                  )}
                </div>
              </Paper>
            )}

            {post.content && (
              <Text size="md" mt="md" className={styles.content}>{post.content}</Text>
            )}

            {post.poll && (
              <div className={styles.pollWrap}>
                <PollWidget postId={post.id} poll={post.poll} />
              </div>
            )}

            <div className={styles.postDivider} />

            <Group gap="xs" wrap="nowrap" className={styles.actionsBar}>
              <button
                type="button"
                className={`${styles.actionBtn} ${styles.actionBtnLike} ${post.likedByMe ? styles.actionBtnLikeActive : ''}`}
                onClick={handleLike}
              >
                <Heart size={18} fill={post.likedByMe ? 'currentColor' : 'none'} />
                <span className={styles.actionCount}>{post.likesCount ?? 0}</span>
              </button>

              <button
                type="button"
                className={`${styles.actionBtn} ${styles.actionBtnComment}`}
              >
                <MessageCircle size={18} />
                <span className={styles.actionCount}>
                  {commentsData?.commentsCount ?? post.commentsCount ?? 0}
                </span>
              </button>

              <button
                type="button"
                className={`${styles.actionBtn} ${styles.actionBtnRepost}`}
                onClick={() => notifications.show({
                  title: 'Репост',
                  message: 'Открой ленту, чтобы сделать репост из карточки',
                  color: 'teal',
                })}
              >
                <Repeat2 size={18} />
              </button>

              <button
                type="button"
                className={`${styles.actionBtn} ${styles.actionBtnBookmark} ${post.bookmarkedByMe ? styles.actionBtnBookmarkActive : ''}`}
                onClick={handleBookmark}
              >
                <Bookmark size={18} fill={post.bookmarkedByMe ? 'currentColor' : 'none'} />
              </button>

              <button
                type="button"
                className={`${styles.actionBtn} ${styles.actionBtnShare}`}
                onClick={handleShare}
                title="Поделиться"
              >
                <Share2 size={18} />
              </button>

              {post.isBoosted && (
                <span className={styles.boostBadge}>
                  <Sparkles size={12} />
                  В топе
                </span>
              )}
            </Group>
          </Paper>

          <div className={styles.commentsDivider}>
            <span className={styles.commentsDividerLine} />
            <span className={styles.commentsDividerLabel}>
              <MessageCircle size={13} />
              Комментарии
            </span>
            <span className={styles.commentsDividerLine} />
          </div>

          <Paper p="xl" radius="xl" className={styles.commentsCard}>
            <Group gap="xs" wrap="nowrap" mb="md" className={styles.commentForm}>
              <TextInput
                value={commentText}
                onChange={(e) => setCommentText(e.currentTarget.value)}
                placeholder="Напишите комментарий в эфир..."
                radius="xl"
                style={{ flex: 1 }}
                classNames={{ input: styles.commentInput }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    void submit()
                  }
                }}
              />
              <button
                type="button"
                className={styles.sendBtn}
                onClick={submit}
                disabled={!commentText.trim() || posting}
                aria-label="Отправить"
              >
                <Send size={18} />
              </button>
            </Group>

            <Stack gap="sm">
              {loadingComments ? (
                <>
                  <Skeleton height={70} radius="lg" />
                  <Skeleton height={70} radius="lg" />
                </>
              ) : (
                (commentsData?.comments ?? []).map((c) => (
                  <Paper key={c.id} p="md" radius="lg" className={styles.commentItem}>
                    <Group justify="space-between" align="flex-start" wrap="nowrap">
                      <Group gap="sm" align="flex-start" wrap="nowrap" style={{ flex: 1, minWidth: 0 }}>
                        <Avatar src={toAbsoluteMediaUrl(c.user?.avatar) ?? undefined} size="sm" radius="xl" color="blue" className={styles.commentAvatar}>
                          {c.user?.username?.charAt(0).toUpperCase() ?? '?'}
                        </Avatar>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <Text
                            size="xs"
                            fw={700}
                            component={Link}
                            href={`/users/${c.userId}`}
                            className={styles.commentAuthor}
                          >
                            @{c.user?.username ?? `User ${c.userId}`}
                          </Text>
                          <Text size="sm" mt={4} className={styles.commentText}>
                            {c.text}
                          </Text>
                          <Text size="xs" c="dimmed" mt={4}>
                            {new Date(c.createdAt).toLocaleString('ru-RU')}
                          </Text>
                        </div>
                      </Group>
                      {user && c.userId === user.id && (
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          className={styles.commentDelete}
                          onClick={async () => {
                            try {
                              await deleteComment({ commentId: c.id, postId }).unwrap()
                            } catch {
                              notifications.show({ title: 'Ошибка', message: 'Не удалось удалить комментарий', color: 'red' })
                            }
                          }}
                        >
                          <Trash2 size={14} />
                        </ActionIcon>
                      )}
                    </Group>
                  </Paper>
                ))
              )}
              {commentsData && commentsData.comments.length < commentsData.commentsCount && (
                <Button variant="subtle" size="sm" onClick={() => setPage(page + 1)}>
                  Загрузить ещё
                </Button>
              )}
              {commentsData?.comments?.length === 0 && (
                <div className={styles.emptyComments}>
                  <Sparkles size={28} />
                  <Text c="dimmed" size="sm" ta="center" mt={8}>
                    Эфир пуст. Будь первым, кто оставит сигнал.
                  </Text>
                </div>
              )}
            </Stack>
          </Paper>
        </Stack>
      </div>

      <Modal
        opened={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        size="auto"
        padding={0}
        withCloseButton={false}
        centered
        classNames={{ content: styles.lightbox, body: styles.lightboxBody }}
      >
        <div className={styles.lightboxWrap}>
          <ActionIcon
            className={styles.lightboxClose}
            onClick={() => setLightboxOpen(false)}
            size="lg"
            radius="xl"
            variant="filled"
            color="dark"
          >
            <X size={20} />
          </ActionIcon>
          {lightboxImage && (
            <Image
              src={lightboxImage}
              alt="Полное"
              width={1920}
              height={1080}
              className={styles.lightboxImage}
              quality={90}
              sizes="90vw"
            />
          )}
        </div>
      </Modal>
    </div>
  )
}
