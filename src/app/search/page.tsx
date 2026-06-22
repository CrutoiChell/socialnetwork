'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Card, Stack, Text, TextInput, Button, Group, Avatar, Tabs, Badge,
} from '@mantine/core'
import {
  Search, MessageCircle, Sparkles, Users, Compass, Scan, Hash, FileText, Radio,
} from 'lucide-react'
import { motion } from 'framer-motion'
import {
  useGetRelationshipQuery,
  useSearchUsersQuery,
  useSubscribeMutation,
  useUnsubscribeMutation,
  useGetDiscoverQuery,
  useGetPostsQuery,
  type User,
  type Post,
} from '@/store/api'
import { useAuth } from '@/contexts/AuthContext'
import { UserLevelBadge } from '@/components/UserLevelBadge/UserLevelBadge'
import styles from './page.module.scss'

type ScanMode = 'users' | 'posts' | 'tags'

function parseHashtags(text: string): string[] {
  return (text.match(/#[\wа-яёА-ЯЁ]+/gu) ?? []).map((t) => t.toLowerCase())
}

function mediaUrl(path: string | null | undefined) {
  return path || undefined
}

function RelationshipActions({ userId }: { userId: number }) {
  const router = useRouter()
  const { data: relationship } = useGetRelationshipQuery(userId)
  const [subscribe, { isLoading: subLoading }] = useSubscribeMutation()
  const [unsubscribe, { isLoading: unsubLoading }] = useUnsubscribeMutation()

  const disabled = subLoading || unsubLoading || relationship?.isSelf
  const label = relationship?.areFriends
    ? 'Друг'
    : relationship?.isFollowing ? 'Отписаться' : 'Подписаться'

  const onClick = async () => {
    if (!relationship || relationship.isSelf) return
    if (relationship.isFollowing) {
      await unsubscribe(userId)
      return
    }
    await subscribe(userId)
  }

  const showMessageButton = relationship?.areFriends || relationship?.canMessage

  return (
    <Group gap="xs" wrap="nowrap">
      {showMessageButton && (
        <Button
          size="xs"
          variant="filled"
          color="cyan"
          radius="md"
          leftSection={<MessageCircle size={14} />}
          onClick={() => router.push(`/chat?with=${userId}`)}
        >
          Сообщение
        </Button>
      )}
      <Button size="xs" variant="light" radius="md" disabled={disabled} onClick={onClick}>
        {label}
      </Button>
    </Group>
  )
}

function UserCard({ person, variant = 'default' }: { person: User; variant?: 'default' | 'compact' }) {
  if (variant === 'compact') {
    return (
      <Card className={styles.compactUserCard} component={Link} href={`/users/${person.id}`}>
        <Avatar
          src={mediaUrl(person.avatar)}
          size="lg"
          radius="xl"
          color="blue"
          className={styles.compactAvatar}
        >
          {person.username.charAt(0).toUpperCase()}
        </Avatar>
        <UserLevelBadge
          username={person.username}
          level={person.level}
          isPremium={person.isPremium}
          selectedColorStyle={person.selectedColorStyle}
        />
        {person.isPremium && (
          <Badge
            size="xs"
            variant="gradient"
            gradient={{ from: 'violet', to: 'cyan' }}
            className={styles.premiumBadge}
          >
            Premium
          </Badge>
        )}
      </Card>
    )
  }

  return (
    <Card className={styles.userCard}>
      <Group justify="space-between" align="center" wrap="nowrap" gap="md">
        <Group gap="md" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
          <Avatar
            src={mediaUrl(person.avatar)}
            size="md"
            radius="xl"
            color="blue"
            className={styles.userCardAvatar}
          >
            {person.username.charAt(0).toUpperCase()}
          </Avatar>
          <div style={{ minWidth: 0, flex: 1 }}>
            <UserLevelBadge
              username={person.username}
              level={person.level}
              isPremium={person.isPremium}
              selectedColorStyle={person.selectedColorStyle}
            />
            {person.isPremium && (
              <Badge size="xs" variant="light" color="yellow" mt={2}>Premium</Badge>
            )}
          </div>
        </Group>
        <RelationshipActions userId={person.id} />
      </Group>
    </Card>
  )
}

function PostResultCard({ post }: { post: Post }) {
  const router = useRouter()
  const previewMedia = post.medias?.[0]
  return (
    <Card className={styles.postResult} onClick={() => router.push(`/posts/${post.id}`)}>
      <Group gap="md" wrap="nowrap" style={{ minWidth: 0 }}>
        <Avatar src={mediaUrl(post.author.avatar)} size="md" radius="xl" color="blue">
          {post.author.username.charAt(0).toUpperCase()}
        </Avatar>
        <div style={{ minWidth: 0, flex: 1 }}>
          <Text size="sm" fw={700} className={styles.postAuthor}>
            @{post.author.username}
          </Text>
          <Text size="xs" c="dimmed">
            {new Date(post.createdAt).toLocaleDateString('ru-RU')}
          </Text>
          {post.content && (
            <Text size="sm" mt={6} lineClamp={3} className={styles.postContent}>
              {post.content}
            </Text>
          )}
        </div>
        {previewMedia && previewMedia.type === 'IMAGE' && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewMedia.url}
            alt=""
            className={styles.postThumb}
          />
        )}
      </Group>
    </Card>
  )
}

function TagResultCard({ tag, count, onPick }: { tag: string; count: number; onPick: (t: string) => void }) {
  return (
    <button type="button" className={styles.tagCard} onClick={() => onPick(tag)}>
      <span className={styles.tagIconWrap}>
        <Hash size={18} />
      </span>
      <span className={styles.tagBody}>
        <span className={styles.tagName}>{tag}</span>
        <span className={styles.tagMeta}>{count} {count === 1 ? 'пост' : 'постов'}</span>
      </span>
    </button>
  )
}

export default function SearchPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [activeTab, setActiveTab] = useState<string | null>('discover')
  const [scanMode, setScanMode] = useState<ScanMode>('users')
  const normalized = query.trim()

  const { data: searchResults = [], isFetching: isSearching } = useSearchUsersQuery(normalized, {
    skip: normalized.length < 2 || scanMode !== 'users' || activeTab !== 'search',
  })

  const { data: discover, isLoading: isDiscoverLoading } = useGetDiscoverQuery()

  const { data: postsPage, isFetching: isFetchingPosts } = useGetPostsQuery(
    { page: 1, limit: 50 },
    { skip: activeTab !== 'search' || (scanMode !== 'posts' && scanMode !== 'tags') },
  )

  const filteredSearch = useMemo(
    () => searchResults.filter((u) => u.id !== user?.id),
    [searchResults, user?.id],
  )

  const filteredRecommended = useMemo(
    () => (discover?.recommended || []).filter((u) => u.id !== user?.id),
    [discover?.recommended, user?.id],
  )

  const filteredRecent = useMemo(
    () => (discover?.recent || []).filter((u) => u.id !== user?.id),
    [discover?.recent, user?.id],
  )

  const filteredPosts = useMemo(() => {
    if (scanMode !== 'posts' || normalized.length < 2 || !postsPage?.posts) return []
    const q = normalized.toLowerCase()
    return postsPage.posts.filter(
      (p) => p.content?.toLowerCase().includes(q) || p.author.username.toLowerCase().includes(q),
    )
  }, [scanMode, normalized, postsPage])

  const tagBuckets = useMemo(() => {
    if (scanMode !== 'tags' || !postsPage?.posts) return []
    const freq: Record<string, number> = {}
    for (const post of postsPage.posts) {
      for (const tag of parseHashtags(post.content ?? '')) {
        freq[tag] = (freq[tag] ?? 0) + 1
      }
    }
    const all = Object.entries(freq).sort((a, b) => b[1] - a[1])
    if (normalized.length >= 1) {
      const q = normalized.toLowerCase().replace(/^#/, '')
      return all.filter(([t]) => t.includes(q))
    }
    return all
  }, [scanMode, normalized, postsPage])

  const isScanning =
    activeTab === 'search' &&
    ((scanMode === 'users' && isSearching) ||
      ((scanMode === 'posts' || scanMode === 'tags') && isFetchingPosts))

  const radarSpeed = isScanning ? 1.4 : 6
  const radarColor = isScanning ? '#00f0ff' : '#a855f7'

  const handleTagPick = (tag: string) => {
    setScanMode('posts')
    setQuery(tag)
  }

  return (
    <div className={styles.page}>
      <div className={styles.wrapper}>
        <Card className={styles.headerCard}>
          <div className={styles.headerRow}>
            <motion.div
              className={styles.radar}
              animate={{ rotate: 360 }}
              transition={{ duration: radarSpeed * 6, repeat: Infinity, ease: 'linear' }}
            >
              <motion.div
                className={styles.radarCore}
                animate={{
                  boxShadow: [
                    `0 0 14px ${radarColor}55`,
                    `0 0 28px ${radarColor}cc`,
                    `0 0 14px ${radarColor}55`,
                  ],
                }}
                transition={{ duration: radarSpeed, repeat: Infinity, ease: 'easeInOut' }}
                style={{ background: `linear-gradient(135deg, ${radarColor}, #6366f1)` }}
              >
                <Compass size={20} color="#fff" />
              </motion.div>

              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className={styles.radarWave}
                  initial={{ scale: 0.55, opacity: isScanning ? 0.7 : 0.45 }}
                  animate={{
                    scale: [0.55, 1.7, 2.1],
                    opacity: [isScanning ? 0.7 : 0.45, 0.18, 0],
                  }}
                  transition={{
                    duration: radarSpeed * 1.4,
                    repeat: Infinity,
                    delay: i * (radarSpeed * 0.45),
                    ease: 'easeOut',
                  }}
                  style={{ borderColor: radarColor }}
                />
              ))}

              <motion.span
                className={styles.radarSweep}
                animate={{ rotate: 360 }}
                transition={{ duration: radarSpeed * 2, repeat: Infinity, ease: 'linear' }}
                style={{ background: `conic-gradient(from 0deg, transparent 0deg, ${radarColor}55 60deg, transparent 90deg)` }}
              />
            </motion.div>

            <div className={styles.headerText}>
              <Text className={styles.title}>Бортовой сканер</Text>
              <div className={styles.titleSubRow}>
                <span className={`${styles.statusBadge} ${isScanning ? styles.statusBadgeActive : ''}`}>
                  <Radio size={11} />
                  <span>{isScanning ? 'Сканирование...' : 'В режиме ожидания'}</span>
                </span>
                <Text size="xs" c="dimmed" className={styles.subHint}>
                  Поиск по пилотам, постам и хэштегам в космической сети
                </Text>
              </div>
            </div>
          </div>

          <div className={`${styles.searchWrap} ${query.trim() ? styles.searchWrapActive : ''}`}>
            <motion.div
              className={styles.searchIcon}
              animate={isScanning
                ? { scale: [1, 1.18, 1], opacity: [0.7, 1, 0.7] }
                : { scale: 1, opacity: 0.7 }}
              transition={{ duration: 1, repeat: isScanning ? Infinity : 0, ease: 'easeInOut' }}
            >
              <Scan size={18} />
            </motion.div>
            <TextInput
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
              placeholder="Введи координаты сканирования..."
              variant="unstyled"
              size="lg"
              classNames={{ input: styles.searchInput }}
              onFocus={() => setActiveTab('search')}
            />
            {query && (
              <button
                type="button"
                className={styles.clearBtn}
                onClick={() => setQuery('')}
                aria-label="Очистить"
              >
                ×
              </button>
            )}
          </div>

          <div className={styles.scanModeRow}>
            {[
              { id: 'users', label: 'Пилоты', Icon: Users },
              { id: 'posts', label: 'Посты', Icon: FileText },
              { id: 'tags', label: 'Хэштеги', Icon: Hash },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className={`${styles.scanChip} ${scanMode === id ? styles.scanChipActive : ''}`}
                onClick={() => { setScanMode(id as ScanMode); setActiveTab('search') }}
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </Card>

        <Tabs value={activeTab} onChange={setActiveTab} className={styles.tabs}>
          <Tabs.List className={styles.tabsList}>
            <Tabs.Tab value="discover" leftSection={<Sparkles size={16} />}>
              Открытия
            </Tabs.Tab>
            <Tabs.Tab value="search" leftSection={<Search size={16} />}>
              Сканирование
            </Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel value="discover" className={styles.tabPanel}>
            {isDiscoverLoading ? (
              <Text c="dimmed" ta="center" py="xl">Загрузка...</Text>
            ) : (
              <Stack gap="xl">
                <div className={styles.section}>
                  <Group gap="xs" mb="md">
                    <Sparkles size={20} className={styles.sectionIcon} />
                    <Text className={styles.sectionTitle}>Рекомендуем</Text>
                  </Group>
                  {filteredRecommended.length === 0 ? (
                    <EmptySector />
                  ) : (
                    <div className={styles.compactGrid}>
                      {filteredRecommended.map((person) => (
                        <UserCard key={person.id} person={person} variant="compact" />
                      ))}
                    </div>
                  )}
                </div>

                <div className={styles.section}>
                  <Group gap="xs" mb="md">
                    <Users size={20} className={styles.sectionIcon} />
                    <Text className={styles.sectionTitle}>Новички</Text>
                  </Group>
                  {filteredRecent.length === 0 ? (
                    <EmptySector />
                  ) : (
                    <div className={styles.compactGrid}>
                      {filteredRecent.map((person) => (
                        <UserCard key={person.id} person={person} variant="compact" />
                      ))}
                    </div>
                  )}
                </div>
              </Stack>
            )}
          </Tabs.Panel>

          <Tabs.Panel value="search" className={styles.tabPanel}>
            <Stack gap="sm">
              {scanMode === 'users' && (
                <>
                  {normalized.length < 2 && <EmptySector hint="Введи минимум 2 символа для запуска сканера" />}
                  {isSearching && <Text c="dimmed" ta="center">Сканирование сети...</Text>}
                  {normalized.length >= 2 && !isSearching && filteredSearch.length === 0 && <EmptySector />}
                  {filteredSearch.map((person) => (
                    <UserCard key={person.id} person={person} />
                  ))}
                </>
              )}

              {scanMode === 'posts' && (
                <>
                  {normalized.length < 2 && <EmptySector hint="Введи запрос — минимум 2 символа" />}
                  {isFetchingPosts && <Text c="dimmed" ta="center">Сканирование постов...</Text>}
                  {normalized.length >= 2 && !isFetchingPosts && filteredPosts.length === 0 && <EmptySector />}
                  {filteredPosts.map((post) => (
                    <PostResultCard key={post.id} post={post} />
                  ))}
                </>
              )}

              {scanMode === 'tags' && (
                <>
                  {isFetchingPosts && <Text c="dimmed" ta="center">Сбор сигналов...</Text>}
                  {!isFetchingPosts && tagBuckets.length === 0 && <EmptySector />}
                  <div className={styles.tagsGrid}>
                    {tagBuckets.map(([tag, count]) => (
                      <TagResultCard key={tag} tag={tag} count={count} onPick={handleTagPick} />
                    ))}
                  </div>
                </>
              )}
            </Stack>
          </Tabs.Panel>
        </Tabs>
      </div>
    </div>
  )
}

function EmptySector({ hint }: { hint?: string }) {
  return (
    <Card className={styles.emptyState}>
      <motion.div
        className={styles.emptyIconWrap}
        animate={{ rotate: [0, -8, 8, -6, 6, 0] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Compass size={36} />
      </motion.div>
      <Text className={styles.emptyTitle}>Сектор пуст</Text>
      <Text size="xs" c="dimmed" ta="center">
        {hint ?? 'Попробуйте изменить параметры сканирования'}
      </Text>
    </Card>
  )
}
