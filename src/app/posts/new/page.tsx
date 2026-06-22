'use client'

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Stack, Paper, Title, Textarea, Button, Group, Text, ActionIcon,
  TextInput, Switch, SegmentedControl, Popover, RingProgress, Badge,
  Avatar, Card, Divider, Tooltip,
} from '@mantine/core'
import { Dropzone, IMAGE_MIME_TYPE, MIME_TYPES, type FileRejection } from '@mantine/dropzone'
import {
  Upload, X, Plus, Video, Link as LinkIcon, BarChart3, Smile, EyeOff,
  Rocket, Zap, Send, Heart, MessageCircle, Bookmark, Repeat, Share,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { notifications } from '@mantine/notifications'
import { useAuth } from '@/contexts/AuthContext'
import { useCreatePostMutation, useGetPostsQuery, getApiErrorMessage, type PostMedia } from '@/store/api'
import { UserLevelBadge } from '@/components/UserLevelBadge/UserLevelBadge'
import { PostMediaView } from '@/components/PostCard/PostCard'
import cardStyles from '@/components/PostCard/PostCard.module.scss'
import styles from './page.module.scss'

const MAX_CHARS = 500

const EMOJI_LIST = [
  '🚀','⭐','🌌','💫','🪐','🌠','✨','🌟','🔥','💥',
  '❤️','👍','😂','😍','🤩','😎','🥳','🎉','💎','🌈',
  '🦋','🐉','🌙','☀️','⚡','🎵','🎮','💡','🔮','🌊',
]

function parseHashtags(text: string): string[] {
  return (text.match(/#[\wа-яёА-ЯЁ]+/gu) ?? []).map((t) => t.toLowerCase())
}

export default function CreatePostPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const isPremiumActive = !!user?.isPremium
    && (!user.premiumUntil || new Date(user.premiumUntil).getTime() > Date.now())
  const maxFiles = isPremiumActive ? 10 : 3
  const maxFileSize = isPremiumActive ? 30 * 1024 * 1024 : 8 * 1024 * 1024
  const acceptedMime = isPremiumActive ? [...IMAGE_MIME_TYPE, MIME_TYPES.mp4, 'video/webm'] : IMAGE_MIME_TYPE
  const [mode, setMode] = useState<'edit' | 'preview'>('edit')
  const [content, setContent] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [previewUrls, setPreviewUrls] = useState<string[]>([])
  const [spoilerFlags, setSpoilerFlags] = useState<boolean[]>([])
  const [embedUrl, setEmbedUrl] = useState('')
  const [withPoll, setWithPoll] = useState(false)
  const [pollQuestion, setPollQuestion] = useState('')
  const [pollOptions, setPollOptions] = useState(['', ''])
  const [allowChangeVote, setAllowChangeVote] = useState(false)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [createPost, { isLoading: creating }] = useCreatePostMutation()

  const { data: feedPage } = useGetPostsQuery({ page: 1, limit: 50 }, { skip: !user })

  const trendingTags = useMemo(() => {
    if (!feedPage?.posts?.length) return []
    const freq: Record<string, number> = {}
    for (const post of feedPage.posts) {
      for (const tag of parseHashtags(post.content ?? '')) {
        freq[tag] = (freq[tag] ?? 0) + 1
      }
    }
    return Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
  }, [feedPage])

  useEffect(() => {
    if (!isLoading && !user) router.push('/auth')
  }, [isLoading, user, router])

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f))
    setPreviewUrls(urls)
    return () => urls.forEach((u) => URL.revokeObjectURL(u))
  }, [files])

  const onDrop = (incoming: File[]) => {
    setUploadError(null)
    const room = maxFiles - files.length
    if (room <= 0) {
      setUploadError(
        isPremiumActive
          ? `Можно прикрепить не более ${maxFiles} файлов`
          : `Без Премиума — не более ${maxFiles} файлов на пост (с Премиумом — до 10)`,
      )
      return
    }
    let toAdd = incoming
    if (!isPremiumActive) {
      const hasVideo = toAdd.some((f) => f.type.startsWith('video/'))
      if (hasVideo) {
        setUploadError('Загрузка видео в посты открывается с Премиумом')
        toAdd = toAdd.filter((f) => !f.type.startsWith('video/'))
        if (toAdd.length === 0) return
      }
    }
    const added = toAdd.slice(0, room)
    setFiles((prev) => [...prev, ...added])
    setSpoilerFlags((prev) => [...prev, ...added.map(() => false)])
  }

  const onDropRejected = (rejections: FileRejection[]) => {
    const maxMb = Math.floor(maxFileSize / (1024 * 1024))
    const tooBig = rejections.some((r) => r.errors.some((e) => e.code === 'file-too-large'))
    const wrongType = rejections.some((r) => r.errors.some((e) => e.code === 'file-invalid-type'))
    if (tooBig) {
      setUploadError(
        isPremiumActive
          ? `Файл слишком большой. Максимум ${maxMb} МБ`
          : `Файл слишком большой. Без Премиума — максимум ${maxMb} МБ (с Премиумом — до 30 МБ)`,
      )
    } else if (wrongType) {
      setUploadError(
        isPremiumActive
          ? 'Неподдерживаемый формат файла'
          : 'Неподдерживаемый формат. Без Премиума доступны только изображения — видео открывается с Премиумом',
      )
    } else {
      setUploadError('Не удалось добавить файл')
    }
  }

  const removeFile = (i: number) => {
    setUploadError(null)
    setFiles((prev) => prev.filter((_, idx) => idx !== i))
    setSpoilerFlags((prev) => prev.filter((_, idx) => idx !== i))
  }

  const toggleSpoiler = (i: number) => {
    setSpoilerFlags((prev) => prev.map((v, idx) => (idx === i ? !v : v)))
  }

  const updatePollOption = (i: number, val: string) =>
    setPollOptions((prev) => prev.map((o, idx) => (idx === i ? val : o)))

  const insertEmoji = (emoji: string) => {
    setContent((prev) => prev + emoji)
    setEmojiOpen(false)
    textareaRef.current?.focus()
  }

  const insertTag = (tag: string) => {
    setContent((prev) => {
      const trimmed = prev.trimEnd()
      return trimmed ? `${trimmed} ${tag}` : tag
    })
    textareaRef.current?.focus()
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const text = content.trim()
    if (!text && files.length === 0 && !embedUrl.trim() && !withPoll) {
      notifications.show({ title: 'Пусто', message: 'Добавь текст, медиа, ссылку или опрос', color: 'yellow' })
      return
    }
    if (text.length > MAX_CHARS) {
      notifications.show({ title: 'Слишком длинно', message: `Максимум ${MAX_CHARS} символов`, color: 'yellow' })
      return
    }
    const fd = new FormData()
    fd.append('content', text)
    files.forEach((f) => fd.append('files', f))
    if (files.length > 0 && spoilerFlags.some(Boolean)) {
      fd.append('spoilerFlags', JSON.stringify(spoilerFlags))
    }
    if (embedUrl.trim()) fd.append('embedUrl', embedUrl.trim())
    if (withPoll) {
      const opts = pollOptions.map((o) => o.trim()).filter(Boolean)
      if (!pollQuestion.trim() || opts.length < 2) {
        notifications.show({ title: 'Опрос', message: 'Нужен вопрос и минимум 2 варианта', color: 'yellow' })
        return
      }
      fd.append('poll', JSON.stringify({ question: pollQuestion.trim(), options: opts, allowChangeVote }))
    }
    try {
      await createPost(fd).unwrap()
      notifications.show({ title: 'Готово', message: 'Пост опубликован', color: 'teal' })
      window.location.href = '/feed'
    } catch (err) {
      const message = getApiErrorMessage(err, 'Не удалось опубликовать')
      const isUploadIssue = files.length > 0 && /файл|видео|премиум/i.test(message)
      if (isUploadIssue) {
        setUploadError(message)
        setMode('edit')
      } else {
        notifications.show({ title: 'Ошибка', message, color: 'red' })
      }
    }
  }

  if (isLoading || !user) return null

  const charCount = content.length
  const charPercent = Math.min((charCount / MAX_CHARS) * 100, 100)
  const isOverLimit = charCount > MAX_CHARS
  const ringColor = charPercent < 70 ? '#60a5fa' : charPercent < 90 ? '#f59e0b' : '#ff2a5f'

  const beaconIntensity = Math.max(0.4, charPercent / 100)
  const beaconSpeed = Math.max(0.9, 2.4 - (charPercent / 100) * 1.6)
  const beaconColor =
    charPercent < 50 ? '#60a5fa'
      : charPercent < 80 ? '#a855f7'
        : charPercent < 100 ? '#f59e0b'
          : '#ff2a5f'

  return (
    <div className={styles.page}>
      <div className={styles.wrapper}>
        <Paper p="xl" radius="xl" className={styles.card}>
          <div className={styles.headerRow}>
            <div className={styles.headerLeft}>
              <motion.div
                className={styles.beacon}
                animate={{ y: [-5, 5, -5] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
              >
                <motion.div
                  className={styles.beaconCore}
                  animate={{
                    boxShadow: [
                      `0 0 14px ${beaconColor}66`,
                      `0 0 28px ${beaconColor}cc`,
                      `0 0 14px ${beaconColor}66`,
                    ],
                  }}
                  transition={{ duration: beaconSpeed, repeat: Infinity, ease: 'easeInOut' }}
                  style={{ background: `linear-gradient(135deg, ${beaconColor}, #6366f1)` }}
                >
                  <Send size={20} color="#fff" />
                </motion.div>

                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className={styles.beaconWave}
                    initial={{ scale: 0.55, opacity: 0.6 }}
                    animate={{
                      scale: [0.55, 1.6 + beaconIntensity * 0.5, 2 + beaconIntensity * 0.6],
                      opacity: [0.6 * beaconIntensity, 0.18 * beaconIntensity, 0],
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

                <motion.span
                  className={styles.beaconSpark}
                  animate={{
                    rotate: 360,
                  }}
                  transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                >
                  <Zap size={11} color={beaconColor} />
                </motion.span>
              </motion.div>

              <div className={styles.headerText}>
                <Title order={2} className={styles.title}>Новый пост</Title>
                <div className={styles.titleSubRow}>
                  <span className={styles.titleBadge}>
                    <Rocket size={11} />
                    <span>Quantum Beacon</span>
                  </span>
                  <Text size="xs" className={styles.headerSub}>
                    Передатчик готов отправить сигнал в космическую ленту
                  </Text>
                </div>
              </div>
            </div>

            <SegmentedControl
              value={mode}
              onChange={(v) => setMode(v as 'edit' | 'preview')}
              data={[
                { label: 'Редактирование', value: 'edit' },
                { label: 'Предпросмотр', value: 'preview' },
              ]}
              radius="xl"
              className={styles.modeSwitch}
            />
          </div>

          {mode === 'preview' ? (
            <PreviewCard
              user={user}
              content={content}
              previewUrls={previewUrls}
              files={files}
              spoilerFlags={spoilerFlags}
              embedUrl={embedUrl}
              pollQuestion={pollQuestion}
              pollOptions={pollOptions}
            />
          ) : (
            <form onSubmit={submit}>
              <div className={styles.splitLayout}>
                <div className={styles.mediaCol}>
                  <Text size="sm" fw={600} mb="xs" className={styles.colLabel}>
                    Медиа ({files.length}/{maxFiles})
                  </Text>
                  {uploadError && (
                    <Text size="xs" c="red.4" mb="xs" className={styles.uploadErrorHint}>
                      {uploadError}
                    </Text>
                  )}
                  <div className={styles.dropzoneWrap}>
                    {files.length < maxFiles && (
                      <Dropzone
                        onDrop={onDrop}
                        onReject={onDropRejected}
                        accept={acceptedMime}
                        maxSize={maxFileSize}
                        multiple
                        className={styles.dropzone}
                      >
                        <Group justify="center" gap="sm" style={{ pointerEvents: 'none' }}>
                          <Dropzone.Accept><Upload size={32} className={styles.dropIcon} /></Dropzone.Accept>
                          <Dropzone.Reject><X size={32} color="red" /></Dropzone.Reject>
                          <Dropzone.Idle><Upload size={32} className={styles.dropIcon} /></Dropzone.Idle>
                          <div>
                            <Text size="sm" fw={600} ta="center">Перетащи файлы сюда</Text>
                            <Text size="xs" c="dimmed" ta="center" mt={2}>
                              {isPremiumActive
                                ? 'JPG/PNG/GIF/WebP/MP4/WebM · до 30 МБ · макс. 10'
                                : 'JPG/PNG/GIF/WebP · до 8 МБ · макс. 3'}
                            </Text>
                            {!isPremiumActive && (
                              <Text size="xs" ta="center" mt={2} c="violet.3">
                                С Премиумом: видео, до 30 МБ и 10 файлов на пост
                              </Text>
                            )}
                          </div>
                        </Group>
                      </Dropzone>
                    )}

                    {files.length > 0 && (
                      <div className={styles.previewGrid}>
                        {files.map((f, i) => {
                          const isVideo = f.type.startsWith('video/')
                          const isSpoiler = spoilerFlags[i] ?? false
                          return (
                            <div key={i} className={`${styles.preview} ${isSpoiler ? styles.previewSpoiler : ''}`}>
                              {isVideo ? (
                                <video src={previewUrls[i]} className={styles.previewMedia} muted />
                              ) : (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={previewUrls[i]} alt={f.name} className={styles.previewMedia} />
                              )}
                              {isSpoiler && (
                                <div className={styles.spoilerOverlay}>
                                  <EyeOff size={18} />
                                  <Text size="xs" fw={600} mt={2}>Блюр</Text>
                                </div>
                              )}
                              <div className={styles.previewActions}>
                                <Tooltip label={isSpoiler ? 'Убрать блюр' : 'Скрыть под блюром'} withArrow>
                                  <ActionIcon
                                    size="sm"
                                    color={isSpoiler ? 'violet' : 'gray'}
                                    variant="filled"
                                    radius="xl"
                                    onClick={() => toggleSpoiler(i)}
                                    aria-label="Блюр"
                                  >
                                    <EyeOff size={11} />
                                  </ActionIcon>
                                </Tooltip>
                                <ActionIcon
                                  size="sm" color="red" variant="filled" radius="xl"
                                  onClick={() => removeFile(i)}
                                  aria-label="Удалить файл"
                                >
                                  <X size={11} />
                                </ActionIcon>
                              </div>
                              {isVideo && (
                                <span className={styles.videoBadge}>
                                  <Video size={9} /> VIDEO
                                </span>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className={styles.contentCol}>
                  <Stack gap="md">
                    <div className={`${styles.textareaWrap} ${isOverLimit ? styles.textareaOver : ''}`}>
                      <Textarea
                        ref={textareaRef}
                        placeholder="О чём расскажешь космосу?"
                        autosize minRows={5} maxRows={14}
                        value={content}
                        onChange={(e) => setContent(e.currentTarget.value)}
                        size="md"
                        radius="md"
                        classNames={{ input: styles.glassTextarea }}
                      />
                      <Popover
                        opened={emojiOpen}
                        onClose={() => setEmojiOpen(false)}
                        position="bottom-end"
                        withArrow
                        shadow="md"
                        radius="lg"
                      >
                        <Popover.Target>
                          <ActionIcon
                            variant="subtle"
                            size="md"
                            radius="xl"
                            className={`${styles.emojiBtn} ${styles.desktopOnly}`}
                            onClick={() => setEmojiOpen((o) => !o)}
                            aria-label="Эмодзи"
                          >
                            <Smile size={18} />
                          </ActionIcon>
                        </Popover.Target>
                        <Popover.Dropdown className={styles.emojiPanel}>
                          <div className={styles.emojiGrid}>
                            {EMOJI_LIST.map((em) => (
                              <button
                                key={em}
                                type="button"
                                className={styles.emojiItem}
                                onClick={() => insertEmoji(em)}
                              >
                                {em}
                              </button>
                            ))}
                          </div>
                        </Popover.Dropdown>
                      </Popover>
                    </div>

                    {trendingTags.length > 0 && (
                      <div>
                        <Text size="xs" c="dimmed" mb="xs" fw={600} className={styles.sectionLabel}>
                          Популярные хэштеги
                        </Text>
                        <Group gap="xs" wrap="wrap">
                          {trendingTags.map(([tag, count]) => (
                            <Badge
                              key={tag}
                              variant="outline"
                              className={styles.tagBadge}
                              onClick={() => insertTag(tag)}
                              style={{ cursor: 'pointer' }}
                              rightSection={
                                <Text span size="9px" c="dimmed" ml={2}>{count}</Text>
                              }
                            >
                              {tag}
                            </Badge>
                          ))}
                        </Group>
                      </div>
                    )}

                    <TextInput
                      label={
                        <Group gap={4} component="span">
                          <LinkIcon size={13} />
                          <span>Видео-ссылка (YouTube/VK/RuTube)</span>
                        </Group>
                      }
                      placeholder="https://youtube.com/watch?v=..."
                      value={embedUrl}
                      onChange={(e) => setEmbedUrl(e.currentTarget.value)}
                      radius="md"
                      classNames={{ input: styles.glassInput }}
                    />

                    <Switch
                      label={
                        <Group gap={4} component="span">
                          <BarChart3 size={13} />
                          <span>Добавить опрос</span>
                        </Group>
                      }
                      checked={withPoll}
                      onChange={(e) => setWithPoll(e.currentTarget.checked)}
                    />

                    {withPoll && (
                      <Stack gap="xs" className={styles.pollBuilder}>
                        <TextInput
                          label="Вопрос"
                          value={pollQuestion}
                          onChange={(e) => setPollQuestion(e.currentTarget.value)}
                          placeholder="Какой будет вопрос?"
                          required
                          classNames={{ input: styles.glassInput }}
                        />
                        {pollOptions.map((opt, i) => (
                          <Group key={i} gap="xs" wrap="nowrap">
                            <TextInput
                              style={{ flex: 1 }}
                              placeholder={`Вариант ${i + 1}`}
                              value={opt}
                              onChange={(e) => updatePollOption(i, e.currentTarget.value)}
                              classNames={{ input: styles.glassInput }}
                            />
                            {pollOptions.length > 2 && (
                              <ActionIcon
                                color="red" variant="subtle"
                                onClick={() => setPollOptions((prev) => prev.filter((_, idx) => idx !== i))}
                              >
                                <X size={16} />
                              </ActionIcon>
                            )}
                          </Group>
                        ))}
                        {pollOptions.length < 6 && (
                          <Button
                            variant="subtle" size="xs"
                            leftSection={<Plus size={13} />}
                            onClick={() => setPollOptions((prev) => [...prev, ''])}
                          >
                            Добавить вариант
                          </Button>
                        )}
                        <Switch
                          label="Можно менять выбор"
                          checked={allowChangeVote}
                          onChange={(e) => setAllowChangeVote(e.currentTarget.checked)}
                        />
                      </Stack>
                    )}

                    <Group justify="space-between" align="center" mt="xs">
                      <Button variant="subtle" onClick={() => router.push('/feed')}>Отмена</Button>
                      <Group gap="sm" align="center">
                        <div className={styles.energyCore}>
                          <RingProgress
                            size={42}
                            thickness={3}
                            roundCaps
                            sections={[{ value: charPercent, color: ringColor }]}
                            label={
                              isOverLimit ? (
                                <Text size="9px" ta="center" c="red" fw={700} lh={1}>
                                  {charCount - MAX_CHARS}
                                </Text>
                              ) : (
                                <Text size="9px" ta="center" c="dimmed" fw={700} lh={1}>
                                  {charCount}
                                </Text>
                              )
                            }
                          />
                          <span className={styles.energyCoreGlow} style={{ background: `radial-gradient(circle, ${ringColor}66, transparent 70%)` }} />
                        </div>
                        <Button
                          type="submit"
                          loading={creating}
                          disabled={isOverLimit}
                          size="md"
                          className={styles.publishBtn}
                          leftSection={<Rocket size={16} />}
                        >
                          Опубликовать
                        </Button>
                      </Group>
                    </Group>
                  </Stack>
                </div>
              </div>
            </form>
          )}
        </Paper>
      </div>
    </div>
  )
}

function PreviewCard({
  user,
  content,
  previewUrls,
  files,
  embedUrl,
  pollQuestion,
  pollOptions,
}: {
  user: { username: string; avatar?: string | null; level?: number; isPremium?: boolean; selectedColorStyle?: string | null }
  content: string
  previewUrls: string[]
  files: File[]
  spoilerFlags: boolean[]
  embedUrl: string
  pollQuestion: string
  pollOptions: string[]
}) {
  const hasMedia = previewUrls.length > 0
  const hasEmbed = !!embedUrl.trim()
  const validPollOptions = pollOptions.filter((o) => o.trim())
  const hasPoll = !!pollQuestion.trim() && validPollOptions.length >= 2

  const medias: PostMedia[] = previewUrls.map((url, i) => ({
    id: i,
    url,
    type: files[i]?.type.startsWith('video/') ? 'VIDEO' : 'IMAGE',
  }))

  return (
    <div className={styles.previewWrap}>
      <Text size="xs" c="dimmed" mb="md" ta="center">Так пост будет выглядеть в ленте</Text>
      <Card className={cardStyles.postCard} p="md" pb="md" radius="xl">
        <Group mb="md" wrap="nowrap" className={cardStyles.userInfo}>
          <Avatar src={user.avatar ?? undefined} size="md" radius="xl" color="blue">
            {user.username.charAt(0).toUpperCase()}
          </Avatar>
          <div style={{ flex: 1, minWidth: 0 }}>
            <UserLevelBadge
              username={user.username}
              level={user.level}
              isPremium={user.isPremium}
              selectedColorStyle={user.selectedColorStyle}
            />
            <Text size="xs" c="dimmed">
              {new Date().toLocaleDateString('ru-RU')}
            </Text>
          </div>
        </Group>

        {hasMedia && (
          <div className={cardStyles.mediaSlot}>
            <PostMediaView medias={medias} />
          </div>
        )}

        {content && (
          <Text size="sm" mt="md" className={cardStyles.postContent} style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {content}
          </Text>
        )}

        {hasEmbed && (
          <div className={styles.previewEmbed}>
            <iframe
              src={embedUrl}
              className={styles.previewEmbedFrame}
              allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}

        {hasPoll && (
          <div className={styles.previewPoll}>
            <Text size="sm" fw={700} mb="xs">{pollQuestion}</Text>
            {validPollOptions.map((opt, i) => (
              <div key={i} className={styles.previewPollOption}>
                <Text size="sm">{opt}</Text>
              </div>
            ))}
          </div>
        )}

        {!content && !hasMedia && !hasEmbed && !hasPoll && (
          <Text size="sm" c="dimmed" ta="center" py="xl">Пост пока пустой</Text>
        )}

        <Divider my="md" />

        <Group justify="space-between" className={cardStyles.actions}>
          <Group gap="md">
            <Group gap="xs">
              <ActionIcon variant="subtle" size="md" className={cardStyles.actionBtn} radius="xl" disabled>
                <Heart size={18} />
              </ActionIcon>
              <Text size="sm" fw={600}>0</Text>
            </Group>
            <Group gap="xs">
              <ActionIcon variant="subtle" size="md" className={cardStyles.actionBtn} radius="xl" disabled>
                <MessageCircle size={18} />
              </ActionIcon>
              <Text size="sm" fw={600}>0</Text>
            </Group>
            <ActionIcon variant="subtle" size="md" className={cardStyles.actionBtn} radius="xl" disabled>
              <Bookmark size={18} />
            </ActionIcon>
            <ActionIcon variant="subtle" size="md" className={cardStyles.actionBtn} radius="xl" disabled>
              <Repeat size={18} />
            </ActionIcon>
            <ActionIcon variant="subtle" size="md" className={cardStyles.actionBtn} radius="xl" disabled>
              <Share size={18} />
            </ActionIcon>
          </Group>
        </Group>
      </Card>
    </div>
  )
}
