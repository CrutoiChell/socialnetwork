'use client'

import { useEffect, useState, useMemo, FormEvent, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Avatar, Group, Text, ActionIcon, Badge, Tooltip, ScrollArea, Popover, Stack,
} from '@mantine/core'
import {
  Pencil, Trash2, Check, X as XIcon, Send, ArrowLeft, ShieldAlert, Globe2, MessageSquare,
  Palette, Sparkles, SmilePlus, Infinity as InfinityIcon, Unplug,
} from 'lucide-react'
import {
  FaThumbsUp, FaHeart, FaFire, FaLaugh, FaRocket,
} from 'react-icons/fa'
import { IconType } from 'react-icons'
import { motion } from 'framer-motion'
import { notifications } from '@mantine/notifications'
import { useAuth } from '@/contexts/AuthContext'
import { getSocket, disconnectSocket } from '@/lib/socket'
import {
  ChatMessage,
  useGetConversationMessagesQuery,
  useGetConversationsQuery,
  useGetGlobalMessagesQuery,
  useGetFriendsQuery,
  useEditMessageMutation,
  useDeleteOwnMessageMutation,
  useDeleteMessageModeratedMutation,
} from '@/store/api'
import { ChatRouteSkeleton } from '@/components/route-skeletons/ChatRouteSkeleton'
import { UserLevelBadge } from '@/components/UserLevelBadge/UserLevelBadge'
import styles from './page.module.scss'

type ChatMode = 'private' | 'global'
type WallpaperId = 'default' | 'nebula' | 'matrix'
type ReactionId = 'like' | 'love' | 'fire' | 'laugh' | 'rocket'
type ReactionMap = Record<number, Record<ReactionId, number>>

const WALLPAPER_STORAGE_KEY = 'stelar.chatWallpaper'
const REACTIONS_STORAGE_KEY = 'stelar.chatReactions'

const REACTIONS: { id: ReactionId; Icon: IconType; color: string; label: string }[] = [
  { id: 'like',   Icon: FaThumbsUp, color: '#3b82f6', label: 'Нравится' },
  { id: 'love',   Icon: FaHeart,    color: '#ef4444', label: 'Сердце' },
  { id: 'fire',   Icon: FaFire,     color: '#f97316', label: 'Огонь' },
  { id: 'laugh',  Icon: FaLaugh,    color: '#facc15', label: 'Смех' },
  { id: 'rocket', Icon: FaRocket,   color: '#a855f7', label: 'Ракета' },
]

const REACTION_BY_ID: Record<ReactionId, { Icon: IconType; color: string }> = REACTIONS.reduce(
  (acc, r) => ({ ...acc, [r.id]: { Icon: r.Icon, color: r.color } }),
  {} as Record<ReactionId, { Icon: IconType; color: string }>,
)

const WALLPAPERS: { id: WallpaperId; label: string; description: string }[] = [
  { id: 'default', label: 'Default', description: 'Тёмный минимализм' },
  { id: 'nebula', label: 'Nebula', description: 'Туманность' },
  { id: 'matrix', label: 'Matrix-Grid', description: 'Неоновая сетка' },
]

export default function ChatPage() {
  const { user, token, isLoading } = useAuth()
  const router = useRouter()
  const [chatMode, setChatMode] = useState<ChatMode>('private')
  const [localMessages, setLocalMessages] = useState<ChatMessage[]>([])
  const [localGlobalMessages, setLocalGlobalMessages] = useState<ChatMessage[]>([])
  const [selectedUser, setSelectedUser] = useState<number | null>(null)
  const [messageText, setMessageText] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingText, setEditingText] = useState('')
  const [showSidebar, setShowSidebar] = useState(true)
  const [wallpaper, setWallpaper] = useState<WallpaperId>('default')
  const [wallpaperOpen, setWallpaperOpen] = useState(false)
  const [reactions, setReactions] = useState<ReactionMap>({})
  const reactionsHydrated = useRef(false)
  const [reactionPickerFor, setReactionPickerFor] = useState<number | null>(null)

  const [editMessage] = useEditMessageMutation()
  const [deleteOwnMessage] = useDeleteOwnMessageMutation()
  const [deleteByMod] = useDeleteMessageModeratedMutation()

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesAreaRef = useRef<HTMLDivElement>(null)

  const { data: dialogs } = useGetConversationsQuery(undefined, { skip: !user })
  const { data: globalHistory } = useGetGlobalMessagesQuery({ limit: 100 }, { skip: !user })
  const { data: friends } = useGetFriendsQuery(undefined, { skip: !user })
  const { data: conversationMessages } = useGetConversationMessagesQuery(
    { userId: selectedUser ?? 0, limit: 100 },
    { skip: !selectedUser },
  )

  const canModerate = user?.role === 'ADMIN' || user?.role === 'MODERATOR'

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const saved = localStorage.getItem(WALLPAPER_STORAGE_KEY) as WallpaperId | null
      if (saved && WALLPAPERS.some((w) => w.id === saved)) setWallpaper(saved)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!user?.id) return
    try {
      const raw = localStorage.getItem(`${REACTIONS_STORAGE_KEY}:${user.id}`)
      if (raw) {
        const parsed = JSON.parse(raw) as ReactionMap
        if (parsed && typeof parsed === 'object') setReactions(parsed)
      }
    } catch {
      // ignore
    } finally {
      reactionsHydrated.current = true
    }
  }, [user?.id])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!user?.id) return
    if (!reactionsHydrated.current) return
    try {
      localStorage.setItem(`${REACTIONS_STORAGE_KEY}:${user.id}`, JSON.stringify(reactions))
    } catch {
      // ignore
    }
  }, [reactions, user?.id])

  useEffect(() => {
    if (reactionPickerFor == null) return
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (!target) return
      if (target.closest(`.${styles.reactionPicker}`)) return
      if (target.closest(`.${styles.reactionOpenBtn}`)) return
      setReactionPickerFor(null)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [reactionPickerFor])

  const pickWallpaper = (id: WallpaperId) => {
    setWallpaper(id)
    try {
      localStorage.setItem(WALLPAPER_STORAGE_KEY, id)
    } catch {
      // ignore
    }
    setWallpaperOpen(false)
  }

  const toggleReaction = (messageId: number | undefined, reactionId: ReactionId) => {
    if (typeof messageId !== 'number' || !Number.isFinite(messageId)) return
    setReactions((prev) => {
      const forMsg = { ...(prev[messageId] ?? {}) } as Record<ReactionId, number>
      if (forMsg[reactionId]) {
        delete forMsg[reactionId]
      } else {
        forMsg[reactionId] = 1
      }
      const next = { ...prev }
      if (Object.keys(forMsg).length === 0) delete next[messageId]
      else next[messageId] = forMsg
      return next
    })
    setReactionPickerFor(null)
  }

  const normalizedDialogs = useMemo(
    () =>
      (dialogs ?? [])
        .map((d, index) => ({
          id: d.user?.id ?? d.partner?.id ?? d.userId ?? d.id ?? index,
          username:
            d.user?.username ?? d.partner?.username ?? d.username ?? `Пользователь ${d.userId ?? d.id ?? index}`,
          avatar: d.user?.avatar ?? d.partner?.avatar ?? null,
        }))
        .filter((d) => Number.isFinite(d.id)),
    [dialogs],
  )

  const dialogsWithMeta = useMemo(() => {
    return normalizedDialogs.map((d) => {
      const lastMsg = [...localMessages]
        .filter(
          (m) =>
            (m.senderId === user?.id && m.receiverId === d.id) ||
            (m.receiverId === user?.id && m.senderId === d.id),
        )
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0]
      return {
        ...d,
        lastText: lastMsg?.text ?? '',
        lastTime: lastMsg?.createdAt ?? null,
      }
    })
  }, [normalizedDialogs, localMessages, user?.id])

  const filteredMessages = useMemo(
    () =>
      localMessages.filter(
        (m) =>
          (m.senderId === user?.id && m.receiverId === selectedUser) ||
          (m.receiverId === user?.id && m.senderId === selectedUser),
      ),
    [localMessages, user?.id, selectedUser],
  )

  const selectedDialog = useMemo(
    () =>
      normalizedDialogs.find((u) => u.id === selectedUser) ??
      (friends ?? []).find((f) => f.id === selectedUser),
    [normalizedDialogs, friends, selectedUser],
  )

  const handleSendMessage = useCallback(
    (e: FormEvent) => {
      e.preventDefault()
      if (!messageText.trim() || !token) return
      const socket = getSocket(token)
      const text = messageText.trim()
      if (chatMode === 'global') {
        socket.emit('sendGlobalMessage', { text })
      } else {
        if (!selectedUser) return
        socket.emit('sendMessage', { receiverId: selectedUser, text })
      }
      setMessageText('')
    },
    [messageText, token, chatMode, selectedUser],
  )

  const startEdit = useCallback((msg: ChatMessage) => {
    setEditingId(msg.id)
    setEditingText(msg.text ?? '')
  }, [])

  const cancelEdit = useCallback(() => {
    setEditingId(null)
    setEditingText('')
  }, [])

  const submitEdit = useCallback(async () => {
    if (editingId == null) return
    const text = editingText.trim()
    if (!text) return
    const scope: 'private' | 'global' = chatMode === 'global' ? 'global' : 'private'
    try {
      const res = await editMessage({ messageId: editingId, scope, text }).unwrap()
      const patch = (m: ChatMessage) =>
        m.id === editingId
          ? { ...m, text: res.text ?? text, isEdited: true, updatedAt: res.updatedAt ?? new Date().toISOString() }
          : m
      if (scope === 'global') setLocalGlobalMessages((prev) => prev.map(patch))
      else setLocalMessages((prev) => prev.map(patch))
      cancelEdit()
    } catch {
      cancelEdit()
    }
  }, [editingId, editingText, chatMode, editMessage, cancelEdit])

  const deleteMessage = useCallback(
    async (msg: ChatMessage) => {
      const ownerId = msg.senderId ?? msg.userId
      const scope: 'private' | 'global' = chatMode === 'global' ? 'global' : 'private'
      const idToRemove = msg.id

      if (scope === 'global') {
        setLocalGlobalMessages((prev) => prev.filter((m) => m.id !== idToRemove))
      } else {
        setLocalMessages((prev) => prev.filter((m) => m.id !== idToRemove))
      }

      try {
        if (user && ownerId === user.id) {
          await deleteOwnMessage({ messageId: idToRemove, scope }).unwrap()
        } else if (canModerate) {
          await deleteByMod({ messageId: idToRemove, scope }).unwrap()
          notifications.show({
            title: 'Сообщение удалено',
            message: 'Модераторское действие выполнено',
            color: 'orange',
          })
        }
      } catch {
        notifications.show({
          title: 'Ошибка',
          message: 'Не удалось удалить сообщение',
          color: 'red',
        })
      }
    },
    [user, chatMode, deleteOwnMessage, deleteByMod, canModerate],
  )

  useEffect(() => {
    if (!isLoading && !user) router.push('/auth')
  }, [user, isLoading, router])

  useEffect(() => {
    if (!user?.id || !token) return
    const ws = getSocket(token)
    ws.connect()

    const onNewMessage = (message: ChatMessage) => setLocalMessages((prev) => [...prev, message])
    const onMessageSent = (message: ChatMessage) => setLocalMessages((prev) => [...prev, message])
    const onNewGlobalMessage = (message: ChatMessage) =>
      setLocalGlobalMessages((prev) => [...prev, message])
    const onMessageEdited = (payload: {
      messageId: number; scope: 'private' | 'global'; text: string; isEdited?: boolean; updatedAt?: string
    }) => {
      const patch = (m: ChatMessage) =>
        m.id === payload.messageId
          ? { ...m, text: payload.text, isEdited: payload.isEdited ?? true, updatedAt: payload.updatedAt }
          : m
      if (payload.scope === 'global') setLocalGlobalMessages((prev) => prev.map(patch))
      else setLocalMessages((prev) => prev.map(patch))
    }
    const onMessageDeleted = (payload: { messageId: number; scope: 'private' | 'global' }) => {
      if (payload.scope === 'global') {
        setLocalGlobalMessages((prev) => prev.filter((m) => m.id !== payload.messageId))
      } else {
        setLocalMessages((prev) => prev.filter((m) => m.id !== payload.messageId))
      }
    }

    ws.on('newMessage', onNewMessage)
    ws.on('messageSent', onMessageSent)
    ws.on('newGlobalMessage', onNewGlobalMessage)
    ws.on('message:edited', onMessageEdited)
    ws.on('message:deleted', onMessageDeleted)

    return () => {
      ws.off('newMessage', onNewMessage)
      ws.off('messageSent', onMessageSent)
      ws.off('newGlobalMessage', onNewGlobalMessage)
      ws.off('message:edited', onMessageEdited)
      ws.off('message:deleted', onMessageDeleted)
      disconnectSocket()
    }
  }, [user?.id, token])

  useEffect(() => {
    if (globalHistory) setLocalGlobalMessages(globalHistory)
  }, [globalHistory])

  useEffect(() => {
    if (conversationMessages) setLocalMessages(conversationMessages)
  }, [conversationMessages])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const withId = new URLSearchParams(window.location.search).get('with')
    if (!withId) return
    const n = Number(withId)
    if (!Number.isFinite(n) || n < 1 || n === user?.id) return
    setChatMode('private')
    setSelectedUser(n)
    setShowSidebar(false)
  }, [user?.id])

  useEffect(() => {
    const el = messagesEndRef.current
    if (!el) return
    const id = window.requestAnimationFrame(() => el.scrollIntoView({ block: 'end' }))
    return () => window.cancelAnimationFrame(id)
  }, [filteredMessages.length, localGlobalMessages.length, chatMode, selectedUser])

  const renderMessage = (msg: ChatMessage) => {
    const ownerId = msg.senderId ?? msg.userId
    const isOwn = ownerId === user?.id
    const isEditing = editingId === msg.id
    const author =
      msg.user ?? msg.sender ?? { id: ownerId ?? 0, username: msg.senderUsername ?? 'Аноним' }
    const avatarSrc = ('avatar' in author && typeof author.avatar === 'string') ? author.avatar : undefined
    const msgReactions = (reactions[msg.id] ?? {}) as Record<ReactionId, number>
    const reactionEntries = Object.entries(msgReactions) as [ReactionId, number][]
    const isPickerOpen = reactionPickerFor === msg.id

    return (
      <div key={`${msg.id}-${msg.createdAt}`} className={`${styles.messageRow} ${isOwn ? styles.messageRowOwn : ''}`}>
        {!isOwn && (
          <Link href={author.id ? `/users/${author.id}` : '#'} className={styles.messageAvatar}>
            <Avatar src={avatarSrc} size="sm" radius="xl" color="blue">
              {author.username?.charAt(0).toUpperCase() ?? '?'}
            </Avatar>
          </Link>
        )}

        <div className={styles.messageBody}>
          <div className={`${styles.message} ${isOwn ? styles.messageOwn : styles.messageOther}`}>
            {!isOwn && (
              <Link href={`/users/${author.id}`} className={styles.messageAuthor}>
                <UserLevelBadge
                  username={author.username ?? 'Аноним'}
                  level={(author as { level?: number }).level}
                  isPremium={(author as { isPremium?: boolean }).isPremium}
                  selectedColorStyle={(author as { selectedColorStyle?: string }).selectedColorStyle}
                  hideBadge
                  size="xs"
                />
              </Link>
            )}

            {isEditing ? (
              <div className={styles.editArea}>
                <input
                  type="text"
                  className={styles.editInput}
                  value={editingText}
                  onChange={(e) => setEditingText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { e.preventDefault(); submitEdit() }
                    if (e.key === 'Escape') cancelEdit()
                  }}
                  autoFocus
                />
                <button type="button" className={styles.editAction} onClick={submitEdit} aria-label="Сохранить">
                  <Check size={14} />
                </button>
                <button type="button" className={styles.editAction} onClick={cancelEdit} aria-label="Отменить">
                  <XIcon size={14} />
                </button>
              </div>
            ) : (
              <>
                <div className={styles.messageText}>{msg.text}</div>
                <div className={styles.messageMeta}>
                  <span>
                    {new Date(msg.createdAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {msg.isEdited && (
                    <span className={styles.editedTag}>
                      ред.
                      {msg.updatedAt
                        ? ` ${new Date(msg.updatedAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`
                        : ''}
                    </span>
                  )}
                </div>
              </>
            )}

            {!isEditing && (isOwn || canModerate) && (
              <div className={styles.messageActions}>
                {isOwn && (
                  <Tooltip label="Редактировать" withArrow>
                    <button type="button" className={styles.msgBtn} onClick={() => startEdit(msg)}>
                      <Pencil size={12} />
                    </button>
                  </Tooltip>
                )}
                <Tooltip label={isOwn ? 'Удалить' : 'Удалить (модерация)'} withArrow>
                  <button
                    type="button"
                    className={`${styles.msgBtn} ${!isOwn && canModerate ? styles.msgBtnMod : ''}`}
                    onClick={() => deleteMessage(msg)}
                  >
                    {!isOwn && canModerate ? <ShieldAlert size={12} /> : <Trash2 size={12} />}
                  </button>
                </Tooltip>
              </div>
            )}
          </div>

          {!isEditing && (
            <div className={styles.reactionStrip}>
              {reactionEntries.length > 0 && (
                <div className={styles.reactionsRow}>
                  {reactionEntries.map(([id, count]) => {
                    const def = REACTION_BY_ID[id]
                    if (!def) return null
                    const Icon = def.Icon
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`${styles.reactionBadge} ${styles.reactionBadgeActive}`}
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          toggleReaction(msg.id, id)
                        }}
                        style={{ color: def.color }}
                      >
                        <Icon size={12} />
                        <span className={styles.reactionCount}>{count}</span>
                      </button>
                    )
                  })}
                </div>
              )}

              <button
                type="button"
                className={styles.reactionOpenBtn}
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  setReactionPickerFor((cur) => (cur === msg.id ? null : msg.id))
                }}
                aria-label="Добавить реакцию"
              >
                <SmilePlus size={14} />
              </button>

              {isPickerOpen && (
                <div
                  className={`${styles.reactionPicker} ${isOwn ? styles.reactionPickerOwn : ''}`}
                  onClick={(e) => e.stopPropagation()}
                >
                  {REACTIONS.map(({ id, Icon, color, label }) => {
                    const active = !!msgReactions[id]
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`${styles.reactionPickerBtn} ${active ? styles.reactionPickerBtnActive : ''}`}
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          toggleReaction(msg.id, id)
                        }}
                        title={label}
                        aria-label={label}
                        style={{ color }}
                      >
                        <Icon size={16} />
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    )
  }

  if (isLoading) return <ChatRouteSkeleton />
  if (!user) return null

  const wallpaperClass =
    wallpaper === 'nebula' ? styles.messagesWallNebula
      : wallpaper === 'matrix' ? styles.messagesWallMatrix
        : styles.messagesWallDefault

  return (
    <div className={styles.page}>
      <div className={`${styles.layout} ${!showSidebar ? styles.layoutNoSidebar : ''}`}>
        <aside className={`${styles.sidebar} ${showSidebar ? styles.sidebarOpen : ''}`}>
          <div className={styles.sidebarHeader}>
            <motion.div
              className={styles.holoSphere}
              animate={{ y: [-5, 5, -5] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            >
              <motion.div
                className={styles.holoCore}
                animate={{ rotate: 360 }}
                transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
              >
                <InfinityIcon size={22} className={styles.holoCoreIcon} />
              </motion.div>

              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className={styles.holoWave}
                  initial={{ scale: 0.55, opacity: 0.6 }}
                  animate={{ scale: [0.55, 1.6, 2], opacity: [0.6, 0.18, 0] }}
                  transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.85, ease: 'easeOut' }}
                />
              ))}

              <motion.span
                className={styles.holoSpark}
                animate={{ opacity: [0.4, 1, 0.4], scale: [0.8, 1.15, 0.8] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              />
            </motion.div>
            <div className={styles.sidebarHeaderText}>
              <Text className={styles.sidebarTitle}>Космос-чат</Text>
              <Text size="xs" className={styles.sidebarSub}>
                Сканирование сети активно
              </Text>
            </div>
          </div>

          <div className={styles.modeSwitch}>
            <button
              type="button"
              className={`${styles.modeBtn} ${chatMode === 'private' ? styles.modeBtnActive : ''}`}
              onClick={() => setChatMode('private')}
            >
              <MessageSquare size={14} /> Личные
            </button>
            <button
              type="button"
              className={`${styles.modeBtn} ${chatMode === 'global' ? styles.modeBtnActive : ''}`}
              onClick={() => { setChatMode('global'); setShowSidebar(false) }}
            >
              <Globe2 size={14} /> Глобальный
            </button>
          </div>

          {chatMode === 'private' && (friends?.length ?? 0) > 0 && (
            <div className={styles.storiesBlock}>
              <Text size="xs" fw={700} c="dimmed" px="md" mb="xs" tt="uppercase">
                В сети
              </Text>
              <ScrollArea
                type="never"
                offsetScrollbars={false}
                scrollbarSize={4}
                className={styles.storiesScroll}
              >
                <div className={styles.storiesRow}>
                  {(friends ?? []).map((friend) => (
                    <button
                      key={friend.id}
                      type="button"
                      className={`${styles.storyChip} ${selectedUser === friend.id ? styles.storyChipActive : ''}`}
                      onClick={() => { setSelectedUser(friend.id); setShowSidebar(false) }}
                    >
                      <div className={styles.storyAvatarWrap}>
                        <Avatar src={friend.avatar ?? undefined} size={52} radius="xl" color="blue">
                          {friend.username.charAt(0).toUpperCase()}
                        </Avatar>
                        <span className={styles.storyOnlineDot} />
                      </div>
                      <Text size="xs" lineClamp={1} mt={4} className={styles.storyName}>
                        {friend.username}
                      </Text>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}

          {chatMode === 'private' && (
            <>
              <Text size="xs" fw={700} c="dimmed" px="md" mt="sm" mb="xs" tt="uppercase">
                Диалоги
              </Text>
              {dialogsWithMeta.length === 0 ? (
                <div className={styles.emptyDialogs}>
                  <Text size="sm" c="dimmed" ta="center">Пока нет переписок</Text>
                  <Text size="xs" c="dimmed" ta="center" mt={4}>
                    Начни с друзей выше
                  </Text>
                </div>
              ) : (
                <div className={styles.dialogList}>
                  {dialogsWithMeta.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      className={`${styles.dialogItem} ${selectedUser === d.id ? styles.dialogItemActive : ''}`}
                      onClick={() => { setSelectedUser(d.id); setShowSidebar(false) }}
                    >
                      <Avatar src={d.avatar ?? undefined} size="md" radius="xl" color="blue">
                        {d.username.charAt(0).toUpperCase()}
                      </Avatar>
                      <div className={styles.dialogContent}>
                        <div className={styles.dialogTopLine}>
                          <Text size="sm" fw={700} truncate className={styles.dialogName}>
                            {d.username}
                          </Text>
                          {d.lastTime && (
                            <Text size="xs" c="dimmed" className={styles.dialogTime}>
                              {new Date(d.lastTime).toLocaleTimeString('ru-RU', {
                                hour: '2-digit', minute: '2-digit',
                              })}
                            </Text>
                          )}
                        </div>
                        <Text size="xs" c="dimmed" truncate className={styles.dialogPreview}>
                          {d.lastText || 'Нет сообщений'}
                        </Text>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </aside>

        <section className={styles.chatArea}>
          <header className={styles.chatHeader}>
            <ActionIcon
              variant="subtle"
              size="lg"
              className={styles.backBtn}
              onClick={() => setShowSidebar(true)}
              aria-label="Назад"
            >
              <ArrowLeft size={18} />
            </ActionIcon>

            {chatMode === 'global' ? (
              <Group gap="sm" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
                <div className={styles.headerIcon}>
                  <Globe2 size={20} />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <Text fw={700} truncate>Глобальный чат</Text>
                  <Text size="xs" c="dimmed" truncate>Общение со всем космосом</Text>
                </div>
              </Group>
            ) : selectedUser && selectedDialog ? (
              <Group gap="sm" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
                <Link href={`/users/${selectedDialog.id}`}>
                  <Avatar src={selectedDialog.avatar ?? undefined} size="md" radius="xl" color="blue">
                    {selectedDialog.username.charAt(0).toUpperCase()}
                  </Avatar>
                </Link>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <Link href={`/users/${selectedDialog.id}`} className={styles.headerName}>
                    <UserLevelBadge
                      username={selectedDialog.username}
                      level={(selectedDialog as { level?: number }).level}
                      isPremium={(selectedDialog as { isPremium?: boolean }).isPremium}
                      selectedColorStyle={(selectedDialog as { selectedColorStyle?: string }).selectedColorStyle}
                      hideBadge
                      size="sm"
                    />
                  </Link>
                  <Text size="xs" c="dimmed" truncate>Личная переписка</Text>
                </div>
              </Group>
            ) : (
              <Text c="dimmed" style={{ flex: 1, minWidth: 0 }}>Выбери диалог</Text>
            )}

            <Group gap="xs" wrap="nowrap" style={{ flexShrink: 0 }}>
              {canModerate && (
                <Badge size="sm" color="orange" variant="light" leftSection={<ShieldAlert size={10} />}>
                  Модерация
                </Badge>
              )}

              <Popover
                opened={wallpaperOpen}
                onChange={setWallpaperOpen}
                position="bottom-end"
                withArrow
                shadow="md"
                radius="lg"
              >
                <Popover.Target>
                  <ActionIcon
                    variant="subtle"
                    size="lg"
                    radius="xl"
                    onClick={() => setWallpaperOpen((o) => !o)}
                    aria-label="Космические обои"
                  >
                    <Palette size={18} />
                  </ActionIcon>
                </Popover.Target>
                <Popover.Dropdown className={styles.wallpaperPanel}>
                  <Group gap={4} mb="xs">
                    <Sparkles size={14} />
                    <Text size="xs" fw={700} tt="uppercase" c="dimmed">
                      Космические обои
                    </Text>
                  </Group>
                  <Stack gap={6}>
                    {WALLPAPERS.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        className={`${styles.wallpaperOption} ${wallpaper === w.id ? styles.wallpaperOptionActive : ''}`}
                        onClick={() => pickWallpaper(w.id)}
                      >
                        <span
                          className={`${styles.wallpaperSwatch} ${
                            w.id === 'nebula' ? styles.swatchNebula
                              : w.id === 'matrix' ? styles.swatchMatrix
                                : styles.swatchDefault
                          }`}
                        />
                        <span className={styles.wallpaperLabel}>
                          <span className={styles.wallpaperName}>{w.label}</span>
                          <span className={styles.wallpaperDesc}>{w.description}</span>
                        </span>
                        {wallpaper === w.id && <Check size={14} className={styles.wallpaperCheck} />}
                      </button>
                    ))}
                  </Stack>
                </Popover.Dropdown>
              </Popover>
            </Group>
          </header>

          <div ref={messagesAreaRef} className={`${styles.messages} ${wallpaperClass}`}>
            {chatMode === 'global' ? (
              localGlobalMessages.length === 0 ? (
                <div className={styles.emptyMessages}>
                  <Globe2 size={48} />
                  <Text size="sm" c="dimmed">Пока никто ничего не написал</Text>
                </div>
              ) : (
                localGlobalMessages.map(renderMessage)
              )
            ) : selectedUser ? (
              filteredMessages.length === 0 ? (
                <div className={styles.emptyMessages}>
                  <MessageSquare size={48} />
                  <Text size="sm" c="dimmed">Напиши первое сообщение</Text>
                </div>
              ) : (
                filteredMessages.map(renderMessage)
              )
            ) : (
              <div className={styles.emptyMessages}>
                <motion.div
                  className={styles.emptyHero}
                  animate={{ y: [-6, 6, -6] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <Unplug size={42} />
                  {[0, 1].map((i) => (
                    <motion.span
                      key={i}
                      className={styles.emptyHeroWave}
                      initial={{ scale: 0.6, opacity: 0.55 }}
                      animate={{ scale: [0.6, 1.6, 2], opacity: [0.55, 0.15, 0] }}
                      transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.9, ease: 'easeOut' }}
                    />
                  ))}
                </motion.div>
                <Text size="sm" c="dimmed">Соединение не установлено</Text>
                <Text size="xs" c="dimmed">Выбери диалог слева, чтобы начать переписку</Text>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {(chatMode === 'global' || selectedUser) && (
            <form className={styles.inputArea} onSubmit={handleSendMessage}>
              <input
                type="text"
                className={styles.input}
                placeholder={chatMode === 'global' ? 'Сообщение в глобальный чат...' : 'Сообщение...'}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
              />
              <button type="submit" className={styles.sendBtn} disabled={!messageText.trim()} aria-label="Отправить">
                <Send size={18} />
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  )
}
