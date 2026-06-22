'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, Group, Avatar, Text, ActionIcon, Divider } from '@mantine/core'
import { Heart, MessageCircle, Bookmark, Repeat, Share } from 'lucide-react'
import { UserLevelBadge } from '@/components/UserLevelBadge/UserLevelBadge'
import { PollWidget } from '@/components/Poll/PollWidget'
import {
  useLikePostMutation,
  useToggleBookmarkMutation,
  useRepostPostMutation,
  type Post,
  type Poll,
  type PostMedia,
} from '@/store/api'
import styles from './PostCard.module.scss'

export function deriveMedias(post: Pick<Post, 'medias' | 'image'>): PostMedia[] {
  if (Array.isArray(post.medias) && post.medias.length > 0) return post.medias
  if (post.image) {
    return [{ id: 0, url: post.image, type: 'IMAGE', isSpoiler: false }]
  }
  return []
}

function MediaItem({ media, mode }: { media: PostMedia; mode: 'cover' | 'contain' }) {
  const className = mode === 'cover' ? styles.mediaCover : styles.mediaContain
  if (media.type === 'VIDEO') {
    return (
      <video
        src={media.url}
        className={className}
        muted
        playsInline
        preload="metadata"
      />
    )
  }
  return <img src={media.url} alt="" className={className} loading="lazy" />
}

export function PostMediaView({ medias }: { medias: PostMedia[] }) {
  if (medias.length === 0) return null

  if (medias.length === 1) {
    const m = medias[0]
    return (
      <div className={styles.singleWrap}>
        <div
          className={styles.singleBackdrop}
          style={
            m.type === 'IMAGE'
              ? { backgroundImage: `url(${m.url})` }
              : undefined
          }
        >
          {m.type === 'VIDEO' && (
            <video
              src={m.url}
              className={styles.backdropVideo}
              muted
              playsInline
              preload="metadata"
            />
          )}
        </div>
        <div className={styles.singleMain}>
          <MediaItem media={m} mode="contain" />
        </div>
      </div>
    )
  }

  const slice = medias.slice(0, 4)
  const layoutClass =
    slice.length === 2 ? styles.grid2 : slice.length === 3 ? styles.grid3 : styles.grid4

  return (
    <div className={`${styles.mediaGrid} ${layoutClass}`}>
      {slice.map((m, i) => (
        <div key={m.id ?? i} className={styles.gridCell}>
          <MediaItem media={m} mode="cover" />
        </div>
      ))}
    </div>
  )
}

interface PostCardProps {
  post: Post
}

export function PostCard({ post: initialPost }: PostCardProps) {
  const [post, setPost] = useState(initialPost)
  const [likePost, { isLoading: isLikeLoading }] = useLikePostMutation()
  const [toggleBookmark] = useToggleBookmarkMutation()
  const [repostPost] = useRepostPostMutation()

  const ownMedias = deriveMedias(post)
  const parentMedias = post.parentPost ? deriveMedias(post.parentPost) : []

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isLikeLoading) return
    try {
      await likePost(post.id).unwrap()
    } catch (err) {
      console.error('Ошибка лайка:', err)
    }
  }

  const handleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      await toggleBookmark(post.id).unwrap()
    } catch {}
  }

  const handleRepost = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const content = prompt('Добавить комментарий к репосту:') || ''
    try {
      await repostPost({ postId: post.id, content }).unwrap()
    } catch {}
  }

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (navigator.share) {
      await navigator.share({
        title: `Пост от @${post.author.username}`,
        text: post.content,
        url: `${window.location.origin}/posts/${post.id}`,
      })
    } else {
      await navigator.clipboard.writeText(`${window.location.origin}/posts/${post.id}`)
    }
  }

  const handlePollChange = (updatedPoll: Poll) => {
    setPost((prev) => ({ ...prev, poll: updatedPoll }))
  }

  return (
    <Card
      className={styles.postCard}
      p="md"
      pb="md"
      radius="xl"
      component={Link}
      href={`/posts/${post.id}`}
    >
      {post.parentPost && (
        <div className={styles.repostBadge}>
          <Text size="xs" fw={600} c="blue">Репост</Text>
        </div>
      )}

      <Group mb="md" wrap="nowrap" className={styles.userInfo}>
        <Avatar
          src={post.author.avatar ?? undefined}
          size="md"
          radius="xl"
          color="blue"
        >
          {post.author.username.charAt(0).toUpperCase()}
        </Avatar>
        <div style={{ flex: 1, minWidth: 0 }}>
          <UserLevelBadge
            username={post.author.username}
            level={post.author.level}
            isPremium={post.author.isPremium}
            selectedColorStyle={post.author.selectedColorStyle}
          />
          <Text size="xs" c="dimmed">
            {new Date(post.createdAt).toLocaleDateString('ru-RU')}
          </Text>
        </div>
      </Group>

      {post.parentPost && post.content && (
        <Text size="sm" mt="md" className={styles.postContent}>
          {post.content}
        </Text>
      )}

      {post.parentPost && (
        <div className={styles.parentBox}>
          <Text size="xs" c="dimmed" mb="xs">Оригинальный пост:</Text>
          <Text size="sm" className={styles.postContent}>
            {post.parentPost.content}
          </Text>
          {parentMedias.length > 0 && (
            <div className={styles.parentMediaSlot}>
              <PostMediaView medias={parentMedias} />
            </div>
          )}
        </div>
      )}

      {!post.parentPost && ownMedias.length > 0 && (
        <div className={styles.mediaSlot}>
          <PostMediaView medias={ownMedias} />
        </div>
      )}

      {!post.parentPost && (
        <Text size="sm" mt="md" className={styles.postContent}>
          {post.content}
        </Text>
      )}

      {post.poll && (
        <div
          style={{ marginTop: '1rem' }}
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
          }}
        >
          <PollWidget
            postId={post.id}
            poll={post.poll}
            onPollChange={handlePollChange}
          />
        </div>
      )}

      <Divider my="md" />

      <Group justify="space-between" className={styles.actions}>
        <Group gap="md">
          <Group gap="xs">
            <ActionIcon
              variant="subtle"
              size="md"
              className={`${styles.actionBtn} ${post.likedByMe ? styles.liked : ''}`}
              onClick={handleLike}
              radius="xl"
              disabled={isLikeLoading}
            >
              <Heart
                size={18}
                fill={post.likedByMe ? '#ff2a5f' : 'none'}
                stroke={post.likedByMe ? '#ff2a5f' : 'currentColor'}
              />
            </ActionIcon>
            <Text size="sm" fw={600} className={post.likedByMe ? styles.likedText : ''}>
              {post.likesCount ?? 0}
            </Text>
          </Group>
          <Group gap="xs">
            <ActionIcon variant="subtle" size="md" className={styles.actionBtn} radius="xl">
              <MessageCircle size={18} />
            </ActionIcon>
            <Text size="sm" fw={600}>{post.commentsCount ?? 0}</Text>
          </Group>
          <ActionIcon
            variant="subtle"
            size="md"
            className={`${styles.actionBtn} ${post.bookmarkedByMe ? styles.bookmarked : ''}`}
            onClick={handleBookmark}
            radius="xl"
          >
            <Bookmark size={18} fill={post.bookmarkedByMe ? 'currentColor' : 'none'} />
          </ActionIcon>
          <ActionIcon
            variant="subtle"
            size="md"
            className={styles.actionBtn}
            onClick={handleRepost}
            radius="xl"
          >
            <Repeat size={18} />
          </ActionIcon>
          <ActionIcon
            variant="subtle"
            size="md"
            className={styles.actionBtn}
            onClick={handleShare}
            radius="xl"
          >
            <Share size={18} />
          </ActionIcon>
        </Group>
      </Group>
    </Card>
  )
}
