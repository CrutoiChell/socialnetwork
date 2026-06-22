'use client'

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

export const getApiErrorMessage = (error: unknown, fallback: string) => {
  const fetchError = error as FetchBaseQueryError | undefined
  if (!fetchError) return fallback

  if ('data' in fetchError) {
    const data = fetchError.data as { message?: string } | undefined
    if (data?.message) return data.message
  }

  return fallback
}

export type UserRole = 'USER' | 'ADMIN' | 'MODERATOR'

export interface User {
  id: number
  email: string
  username: string
  avatar?: string | null
  banner?: string | null
  role?: UserRole
  isBlocked?: boolean
  blockedUntil?: string | null
  isPremium?: boolean
  premiumUntil?: string | null
  boostTokens?: number
  /** Выбранный кастомный стиль никнейма (Premium): 'cosmic', 'aurora', 'plasma', 'gold' и т.д. */
  selectedColorStyle?: string | null
  /** Выбранная тема профиля и фона: 'default', 'supernova', 'nebula' и т.д. */
  selectedTheme?: string | null
  /** Уровень пользователя (геймификация). */
  level?: number
  /** Опыт пользователя. */
  xp?: number
}

export interface OverviewStats {
  usersOnline: number
  posts24h: number
  newFriendships24h: number
  globalMessages24h: number
  privateMessages24h: number
  newComments24h: number
}

export interface GlobalStats {
  totalUsers: number
  totalPosts: number
  totalFriendships: number
  totalGlobalMessages: number
  totalComments: number
}

/** GET /users/:id — публичный профиль (с JWT) */
export interface UserProfile {
  id: number
  username: string
  email?: string
  avatar?: string | null
  createdAt?: string
  _count?: {
    posts?: number
    followers?: number
    following?: number
  }
}

export interface AuthResponse {
  user: User
  token: string
}

export interface Relationship {
  isSelf: boolean
  isFollowing: boolean
  followedByTarget: boolean
  areFriends: boolean
  /** Личные сообщения разрешены только при взаимной дружбе (см. API). */
  canMessage: boolean
}

export interface Comment {
  id: number
  text: string
  createdAt: string
  userId: number
  user?: Pick<User, 'id' | 'username' | 'avatar' | 'level' | 'isPremium' | 'selectedColorStyle'>
}

export interface Poll {
  id: number
  question: string
  options: string[]
  votes: number[]
  totalVotes: number
  myVote: number | null
  allowChangeVote: boolean
}

export interface PostMedia {
  id: number
  url: string
  type: 'IMAGE' | 'VIDEO'
  isSpoiler?: boolean
}

export interface Post {
  id: number
  content: string
  image?: string | null
  /** Массив медиа из бэка. Бэк возвращает все аттачи здесь. */
  medias?: PostMedia[]
  /** Embed-ссылка (YouTube/VK/RuTube). */
  embedUrl?: string | null
  createdAt: string
  author: Pick<User, 'id' | 'username' | 'avatar' | 'level' | 'isPremium' | 'selectedColorStyle'>
  likesCount?: number
  commentsCount?: number
  likedByMe?: boolean
  comments?: Comment[]
  poll?: Poll | null
  /** Только для page=1 ленты: слот в сетке (0 — крупная плитка, 1–2 — компактные) */
  feedSlot?: 0 | 1 | 2
  /** hero / tile — подсказка для Kiro/сетки */
  feedVariant?: 'hero' | 'tile'
  /** Рекламный пост (только админ может создавать). */
  isAd?: boolean
  /** Куда вести по клику на рекламу. */
  adTargetUrl?: string | null
  /** Был ли запущен буст. Бэк сортирует ленту с {isBoosted:'desc'} наверх. */
  isBoosted?: boolean
  /** Когда действие буста истекает (ISO-строка). После этого момента буст снимается автоматически. */
  boostedUntil?: string | null
  /** Сохранен ли пост в закладках текущим пользователем. */
  bookmarkedByMe?: boolean
  /** Родительский пост для репостов */
  parentPost?: Post | null
}

export interface FeedPageResponse {
  posts: Post[]
  totalCount: number
  hasMore: boolean
  page: number
}

/** Сырой ответ бэкенда: Prisma отдаёт `user`, старые процессы без перезапуска — только `user`. */
type PostFromApi = Post & {
  user?: Post['author']
  userId?: number
  likes?: number
  isLiked?: boolean
}

function normalizePost(raw: PostFromApi): Post {
  const author =
    raw.author ??
    raw.user ??
    (raw.userId != null
      ? { id: raw.userId, username: `User ${raw.userId}` }
      : { id: 0, username: '—' })

  const likesCount =
    typeof raw.likesCount === 'number'
      ? raw.likesCount
      : typeof raw.likes === 'number'
        ? raw.likes
        : undefined

  // Превращаем относительные пути медиа в абсолютные, чтобы /uploads/foo.png
  // корректно работал на dev-окружении (фронт на :3000, бэк на :4000).
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '')
  const toAbs = (p: string | null | undefined) => {
    if (!p) return p
    if (/^https?:\/\//i.test(p)) return p
    if (p.startsWith('/')) return `${apiBase}${p}`
    return `${apiBase}/${p}`
  }

  const normalizedAuthor = {
    ...author,
    avatar: toAbs(author.avatar) ?? null,
  }

  const normalizedMedias: PostMedia[] | undefined = Array.isArray(raw.medias)
    ? raw.medias.map((m) => ({
        id: m.id,
        url: toAbs(m.url) ?? m.url,
        type: m.type,
        isSpoiler: m.isSpoiler,
      }))
    : undefined

  // Если нет medias[], но есть image — оборачиваем в одну запись для единообразия UI.
  const fallbackMedias: PostMedia[] | undefined =
    !normalizedMedias && raw.image
      ? [{ id: 0, url: toAbs(raw.image) ?? raw.image, type: 'IMAGE' as const, isSpoiler: false }]
      : undefined

  return {
    id: raw.id,
    content: raw.content,
    image: toAbs(raw.image) ?? null,
    medias: normalizedMedias ?? fallbackMedias,
    embedUrl: raw.embedUrl ?? null,
    createdAt: raw.createdAt,
    author: normalizedAuthor,
    likesCount,
    commentsCount: raw.commentsCount,
    likedByMe: raw.likedByMe ?? raw.isLiked,
    comments: raw.comments,
    poll: raw.poll,
    feedSlot: raw.feedSlot,
    feedVariant: raw.feedVariant,
    isAd: raw.isAd,
    adTargetUrl: raw.adTargetUrl,
    isBoosted: raw.isBoosted,
    boostedUntil: raw.boostedUntil,
    bookmarkedByMe: raw.bookmarkedByMe,
    parentPost: raw.parentPost ? normalizePost(raw.parentPost) : null,
  }
}

export interface LikeResponse {
  liked: boolean
}

/**
 * Удобный конструктор multipart-тела для `createPost` (см. RTK эндпоинт ниже).
 * Поле вложений — `files` (множественные), под `FilesInterceptor('files', 5)` бэкенда.
 * Этим же хелпером собирается рекламный пост админкой: `isAd: true` + `adTargetUrl`.
 */
export function buildCreatePostFormData(input: {
  content: string
  files?: File[]
  isAd?: boolean
  adTargetUrl?: string
}): FormData {
  const fd = new FormData()
  fd.append('content', input.content)
  if (input.isAd) fd.append('isAd', 'true')
  if (input.adTargetUrl) fd.append('adTargetUrl', input.adTargetUrl)
  if (input.files) for (const f of input.files) fd.append('files', f)
  return fd
}

export interface ChatMessage {
  id: number
  text: string
  senderId: number
  receiverId: number | null
  createdAt: string
  /** Бэк ставит флаг при редактировании; пометка "(ред.)" не должна пропадать после F5. */
  isEdited?: boolean
  updatedAt?: string
  sender?: Pick<User, 'id' | 'username'>
  /** Глобальный чат с бэка приходит как user; sender дублируется для совместимости. */
  user?: Pick<User, 'id' | 'username' | 'avatar' | 'level' | 'isPremium' | 'selectedColorStyle'>
  senderUsername?: string
  /** В глобальном чате senderId = userId. */
  userId?: number
}

export interface Conversation {
  id?: number
  username?: string
  userId?: number
  user?: Pick<User, 'id' | 'username' | 'avatar'>
  partner?: Pick<User, 'id' | 'username' | 'avatar'>
}

type SubscribeResponse = {
  success?: boolean
}

type ModerationResponse = {
  message: string
  user: User
}

type MessageResponse = {
  message: string
}

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: API_URL,
    prepareHeaders: (headers, { endpoint }) => {
      // OptionalJwtAuthGuard на бэке: getDiscover работает и без токена,
      // поэтому Authorization не прикрепляем автоматически.
      if (
        endpoint === 'login' ||
        endpoint === 'register' ||
        endpoint === 'getOverviewStats' ||
        endpoint === 'getGlobalStats' ||
        endpoint === 'getDiscover'
      ) {
        return headers
      }

      if (typeof window !== 'undefined') {
        const token = localStorage.getItem('token')
        if (token) {
          headers.set('authorization', `Bearer ${token}`)
        }
      }
      return headers
    },
  }),
  tagTypes: [
    'Posts',
    'Post',
    'Users',
    'UserProfile',
    'Relationship',
    'Friends',
    'Conversations',
    'Messages',
    'GlobalMessages',
    'Overview',
    'Bookmarks',
    'Notifications',
    'Discover',
    'Liked',
    'Subscriptions',
    'Premium',
  ],
  endpoints: (builder) => ({
    register: builder.mutation<AuthResponse, { email: string; username: string; password: string }>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
    }),
    login: builder.mutation<AuthResponse, { email: string; password: string }>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),

    getOverviewStats: builder.query<OverviewStats, void>({
      query: () => '/stats/overview',
      providesTags: ['Overview'],
    }),

    getGlobalStats: builder.query<GlobalStats, void>({
      query: () => '/stats/global',
      providesTags: ['Overview'],
    }),

    me: builder.query<User, void>({
      query: () => '/users/me',
      providesTags: ['Users'],
    }),
    getUserById: builder.query<UserProfile, number>({
      query: (id) => `/users/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'UserProfile', id }],
    }),
    searchUsers: builder.query<User[], string>({
      query: (q) => `/users/search?q=${encodeURIComponent(q)}`,
      providesTags: ['Users'],
    }),
    getFriends: builder.query<User[], void>({
      query: () => '/users/me/friends',
      providesTags: ['Friends'],
    }),
    getFollowers: builder.query<User[], void>({
      query: () => '/users/me/followers',
      providesTags: ['Users'],
    }),
    getFollowing: builder.query<User[], void>({
      query: () => '/users/me/following',
      providesTags: ['Users'],
    }),
    /** Один запрос вместо трёх (друзья / подписчики / подписки) — меньше задержек и таймаутов на профиле. */
    getSocialBundle: builder.query<
      { friends: User[]; followers: User[]; following: User[] },
      void
    >({
      query: () => '/users/me/social',
      providesTags: ['Friends', 'Users'],
    }),
    getRelationship: builder.query<Relationship, number>({
      query: (id) => `/users/${id}/relationship`,
      providesTags: (_r, _e, id) => [{ type: 'Relationship', id }],
    }),
    uploadAvatar: builder.mutation<{ user: User; message: string }, File>({
      query: (file) => {
        const body = new FormData()
        body.append('avatar', file)
        return {
          url: '/users/me/avatar',
          method: 'POST',
          body,
        }
      },
      invalidatesTags: ['Users', 'UserProfile'],
    }),
    uploadBanner: builder.mutation<{ user: User; message: string }, File>({
      query: (file) => {
        const body = new FormData()
        body.append('banner', file)
        return {
          url: '/users/me/banner',
          method: 'POST',
          body,
        }
      },
      invalidatesTags: ['Users', 'UserProfile'],
    }),
    setBannerUrl: builder.mutation<{ user: User; message: string }, string | null>({
      query: (bannerUrl) => ({
        url: '/users/me/banner',
        method: 'PATCH',
        body: { bannerUrl },
      }),
      invalidatesTags: ['Users', 'UserProfile'],
    }),
    removeBanner: builder.mutation<{ user: User; message: string }, void>({
      query: () => ({
        url: '/users/me/banner',
        method: 'DELETE',
      }),
      invalidatesTags: ['Users', 'UserProfile'],
    }),
    getUserPosts: builder.query<FeedPageResponse, { userId: number; page?: number; limit?: number }>({
      query: ({ userId, page = 1, limit = 20 }) => `/users/${userId}/posts?page=${page}&limit=${limit}`,
      transformResponse: (raw: unknown): FeedPageResponse => {
        if (raw && typeof raw === 'object' && 'posts' in raw) {
          const r = raw as {
            posts: PostFromApi[]
            totalCount: number
            hasMore: boolean
            page: number
          }
          return {
            posts: Array.isArray(r.posts) ? r.posts.map((p) => normalizePost(p)) : [],
            totalCount: r.totalCount ?? 0,
            hasMore: !!r.hasMore,
            page: r.page ?? 1,
          }
        }
        return { posts: [], totalCount: 0, hasMore: false, page: 1 }
      },
      providesTags: (_r, _e, { userId }) => [{ type: 'UserProfile', id: userId }, 'Posts'],
    }),
    subscribe: builder.mutation<SubscribeResponse, number>({
      query: (id) => ({ url: `/users/${id}/subscribe`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'Relationship', id },
        { type: 'UserProfile', id },
        'Friends',
        'Users',
        'Conversations',
      ],
    }),
    unsubscribe: builder.mutation<SubscribeResponse, number>({
      query: (id) => ({ url: `/users/${id}/unsubscribe`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'Relationship', id },
        { type: 'UserProfile', id },
        'Friends',
        'Users',
        'Conversations',
      ],
    }),
    blockUser: builder.mutation<ModerationResponse, { id: number; hours?: number }>({
      query: ({ id, hours }) => ({ url: `/users/${id}/block`, method: 'POST', body: hours ? { hours } : {} }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'UserProfile', id }, 'Users'],
    }),
    unblockUser: builder.mutation<ModerationResponse, number>({
      query: (id) => ({ url: `/users/${id}/unblock`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => [{ type: 'UserProfile', id }, 'Users'],
    }),
    warnUser: builder.mutation<MessageResponse, { id: number; message: string }>({
      query: ({ id, message }) => ({ url: `/users/${id}/warn`, method: 'POST', body: { message } }),
    }),
    /** Назначение роли пользователю — доступно только администратору. */
    updateUserRole: builder.mutation<ModerationResponse, { id: number; role: UserRole }>({
      query: ({ id, role }) => ({ url: `/users/${id}/role`, method: 'PATCH', body: { role } }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'UserProfile', id }, 'Users'],
    }),

    getPosts: builder.query<FeedPageResponse, { page?: number; limit?: number }>({
      query: ({ page = 1, limit = 20 } = {}) => `/posts?page=${page}&limit=${limit}`,
      transformResponse: (raw: unknown): FeedPageResponse => {
        if (raw && typeof raw === 'object' && 'posts' in raw) {
          const r = raw as {
            posts: PostFromApi[]
            totalCount: number
            hasMore: boolean
            page: number
          }
          return {
            posts: Array.isArray(r.posts) ? r.posts.map((p) => normalizePost(p)) : [],
            totalCount: r.totalCount ?? 0,
            hasMore: !!r.hasMore,
            page: r.page ?? 1,
          }
        }
        const rows = raw as PostFromApi[]
        if (Array.isArray(rows)) {
          return {
            posts: rows.map((r) => normalizePost(r)),
            totalCount: rows.length,
            hasMore: false,
            page: 1,
          }
        }
        return { posts: [], totalCount: 0, hasMore: false, page: 1 }
      },
      providesTags: ['Posts'],
    }),
    getPostById: builder.query<Post, number>({
      query: (id) => `/posts/${id}`,
      transformResponse: (raw: PostFromApi) => normalizePost(raw),
      providesTags: (_r, _e, id) => [{ type: 'Post', id }],
    }),
    getPostComments: builder.query<
      { comments: Comment[]; commentsCount: number; page: number; limit: number },
      { postId: number; page?: number; limit?: number }
    >({
      query: ({ postId, page = 1, limit = 20 }) =>
        `/posts/${postId}/comments?page=${page}&limit=${limit}`,
      providesTags: (_r, _e, { postId }) => [{ type: 'Post', id: postId }],
    }),
    likePost: builder.mutation<LikeResponse, number>({
      query: (id) => ({ url: `/posts/${id}/like`, method: 'POST' }),
      async onQueryStarted(postId, { dispatch, queryFulfilled }) {
        // Оптимистичное обновление для всех постов в ленте
        const patchResults: Array<{ undo: () => void }> = []
        
        // Обновляем getPosts (главная лента)
        const feedPatches = dispatch(
          api.util.updateQueryData('getPosts', { page: 1, limit: 20 }, (draft) => {
            const post = draft.posts.find((p) => p.id === postId)
            if (post) {
              post.likedByMe = !post.likedByMe
              post.likesCount = (post.likesCount || 0) + (post.likedByMe ? 1 : -1)
            }
          })
        )
        patchResults.push(feedPatches)

        // Обновляем getPostById (страница поста)
        const postPatch = dispatch(
          api.util.updateQueryData('getPostById', postId, (draft) => {
            draft.likedByMe = !draft.likedByMe
            draft.likesCount = (draft.likesCount || 0) + (draft.likedByMe ? 1 : -1)
          })
        )
        patchResults.push(postPatch)

        // Обновляем getSubscriptionPosts (лента подписок)
        const subsPatch = dispatch(
          api.util.updateQueryData('getSubscriptionPosts', { page: 1, limit: 20 }, (draft) => {
            const post = draft.posts.find((p) => p.id === postId)
            if (post) {
              post.likedByMe = !post.likedByMe
              post.likesCount = (post.likesCount || 0) + (post.likedByMe ? 1 : -1)
            }
          })
        )
        patchResults.push(subsPatch)

        try {
          await queryFulfilled
        } catch {
          // Откатываем все изменения при ошибке
          patchResults.forEach((patch) => patch.undo())
        }
      },
    }),
    addComment: builder.mutation<Comment, { postId: number; text: string }>({
      query: ({ postId, text }) => ({
        url: `/posts/${postId}/comments`,
        method: 'POST',
        body: { text },
      }),
      invalidatesTags: (_r, _e, { postId }) => ['Posts', { type: 'Post', id: postId }],
    }),
    deleteComment: builder.mutation<void, { commentId: number; postId: number }>({
      query: ({ commentId }) => ({
        url: `/posts/comments/${commentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_r, _e, { postId }) => ['Posts', { type: 'Post', id: postId }],
    }),
    /* uploadPostImage удалён: бэкенд не имеет POST /posts/upload.
       Вложения постов идут multipart-полем `files` напрямую в POST /posts. */
    /**
     * Создание поста (включая рекламный). Принимает FormData напрямую — это даёт
     * нам один эндпоинт под обычные посты и админскую рекламу. Поле вложений —
     * `files` (множественные), под `FilesInterceptor('files', 5)` бэкенда.
     * Удобный конструктор FormData — `buildCreatePostFormData` ниже.
     */
    createPost: builder.mutation<Post, FormData>({
      query: (body) => ({ url: '/posts', method: 'POST', body }),
      transformResponse: (raw: PostFromApi) => normalizePost(raw),
      invalidatesTags: ['Posts'],
    }),

    /** Запуск буста у своего поста. Тратит 1 boostTokens, ставит isBoosted=true. */
    boostPost: builder.mutation<{ boosted: boolean; postId: number; boostTokensLeft: number; boostedUntil: string }, number>({
      query: (id) => ({ url: `/posts/${id}/boost`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => ['Posts', { type: 'Post', id }, 'Users'],
    }),

    /** Смена @username. Бэк сам проверяет 3-дневный кулдаун для Premium и 30 для остальных. */
    changeUsername: builder.mutation<User, string>({
      query: (username) => ({
        url: '/users/profile/change-username',
        method: 'PATCH',
        body: { username },
      }),
      invalidatesTags: ['Users'],
    }),

    /** Кастомизация цвета ника (только для Premium). */
    customizeColor: builder.mutation<{ user: User; message?: string }, { colorStyle: string }>({
      query: (body) => ({
        url: '/users/profile/customize-color',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Users', 'UserProfile'],
    }),

    /** Установка темы профиля и фона (только для Premium). */
    setTheme: builder.mutation<{ user: User; message?: string }, { theme: string }>({
      query: (body) => ({
        url: '/users/profile/theme',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Users', 'UserProfile'],
    }),

    /** Активация Premium (демо — 5 дней бесплатно). */
    activatePremiumDemo: builder.mutation<{ user: User; message?: string }, void>({
      query: () => ({
        url: '/users/premium/activate',
        method: 'POST',
      }),
      invalidatesTags: ['Users', 'Premium'],
    }),

    /** Создание checkout-сессии для оплаты Premium через ЮКассу. */
    createPremiumCheckout: builder.mutation<{ confirmationUrl: string }, void>({
      query: () => ({
        url: '/payments/create-checkout',
        method: 'POST',
      }),
    }),

    /** Локальное подтверждение оплаты — для dev-окружения, где webhook ЮКассы недоступен. */
    confirmLocalPayment: builder.mutation<{ user: User; message?: string }, void>({
      query: () => ({
        url: '/payments/confirm-local-payment',
        method: 'POST',
      }),
      invalidatesTags: ['Users', 'Premium'],
    }),

    /** Отмена подписки Premium. */
    cancelSubscription: builder.mutation<{ message?: string }, void>({
      query: () => ({
        url: '/payments/cancel-subscription',
        method: 'POST',
      }),
      invalidatesTags: ['Users', 'Premium'],
    }),

    /** Подписка на пользователя — feed/subscriptions. */
    getSubscriptionPosts: builder.query<FeedPageResponse, { page?: number; limit?: number }>({
      query: ({ page = 1, limit = 20 } = {}) => `/posts/feed/subscriptions?page=${page}&limit=${limit}`,
      transformResponse: (raw: unknown): FeedPageResponse => {
        if (raw && typeof raw === 'object' && 'posts' in raw) {
          const r = raw as {
            posts: PostFromApi[]
            totalCount: number
            hasMore: boolean
            page: number
          }
          return {
            posts: Array.isArray(r.posts) ? r.posts.map((p) => normalizePost(p)) : [],
            totalCount: r.totalCount ?? 0,
            hasMore: !!r.hasMore,
            page: r.page ?? 1,
          }
        }
        return { posts: [], totalCount: 0, hasMore: false, page: 1 }
      },
      providesTags: ['Subscriptions'],
    }),

    /** Лайкнутые мной посты. */
    getMyLikedPosts: builder.query<FeedPageResponse, { page?: number; limit?: number } | void>({
      query: (params) => {
        const page = params?.page ?? 1
        const limit = params?.limit ?? 20
        return `/users/me/liked-posts?page=${page}&limit=${limit}`
      },
      transformResponse: (raw: unknown): FeedPageResponse => {
        if (raw && typeof raw === 'object' && 'posts' in raw) {
          const r = raw as {
            posts: PostFromApi[]
            totalCount: number
            hasMore: boolean
            page: number
          }
          return {
            posts: Array.isArray(r.posts) ? r.posts.map((p) => normalizePost(p)) : [],
            totalCount: r.totalCount ?? 0,
            hasMore: !!r.hasMore,
            page: r.page ?? 1,
          }
        }
        return { posts: [], totalCount: 0, hasMore: false, page: 1 }
      },
      providesTags: ['Liked'],
    }),

    /** Закладки пользователя. Бэк возвращает {posts, totalCount, hasMore, page}. */
    getBookmarks: builder.query<FeedPageResponse, { page?: number; limit?: number } | void>({
      query: (params) => {
        const page = params?.page ?? 1
        const limit = params?.limit ?? 20
        return `/bookmarks?page=${page}&limit=${limit}`
      },
      transformResponse: (raw: unknown): FeedPageResponse => {
        if (raw && typeof raw === 'object' && 'posts' in raw) {
          const r = raw as {
            posts: PostFromApi[]
            totalCount: number
            hasMore: boolean
            page: number
          }
          return {
            posts: Array.isArray(r.posts) ? r.posts.map((p) => normalizePost(p)) : [],
            totalCount: r.totalCount ?? 0,
            hasMore: !!r.hasMore,
            page: r.page ?? 1,
          }
        }
        // Fallback: если вдруг массив
        const arr = raw as PostFromApi[]
        if (Array.isArray(arr)) {
          return { posts: arr.map((p) => normalizePost(p)), totalCount: arr.length, hasMore: false, page: 1 }
        }
        return { posts: [], totalCount: 0, hasMore: false, page: 1 }
      },
      providesTags: ['Bookmarks'],
    }),

    /** Toggle закладки на посте. */
    toggleBookmark: builder.mutation<{ bookmarked: boolean }, number>({
      query: (postId) => ({
        url: `/bookmarks/${postId}`,
        method: 'POST',
      }),
      invalidatesTags: ['Bookmarks', 'Posts'],
    }),

    /** Уведомления. Бэк возвращает объект с notifications[] и метаданными. */
    getNotifications: builder.query<
      {
        notifications: Array<{
          id: number
          type: string
          isRead: boolean
          createdAt: string
          senderId: number
          entityId?: number | null
          sender?: Pick<User, 'id' | 'username' | 'avatar'>
          message?: string
        }>
        totalCount: number
        unreadCount: number
        hasMore: boolean
        page: number
      },
      void
    >({
      query: () => '/notifications',
      providesTags: ['Notifications'],
    }),

    markAllNotificationsRead: builder.mutation<{ ok: boolean }, void>({
      query: () => ({ url: '/notifications/read-all', method: 'PATCH' }),
      invalidatesTags: ['Notifications'],
    }),

    /** Репост поста. */
    repostPost: builder.mutation<Post, { postId: number; content: string }>({
      query: ({ postId, content }) => ({
        url: `/posts/${postId}/repost`,
        method: 'POST',
        body: { content },
      }),
      transformResponse: (raw: PostFromApi) => normalizePost(raw),
      invalidatesTags: ['Posts'],
    }),

    /** Модераторское удаление поста. */
    deletePostModerated: builder.mutation<{ message: string }, number>({
      query: (postId) => ({ url: `/posts/${postId}/moderated`, method: 'DELETE' }),
      invalidatesTags: ['Posts'],
    }),

    /** Удаление своего поста. */
    deleteOwnPost: builder.mutation<{ message: string }, number>({
      query: (postId) => ({ url: `/posts/${postId}`, method: 'DELETE' }),
      invalidatesTags: ['Posts'],
    }),

    /** Голосование в опросе. */
    votePoll: builder.mutation<{ ok: boolean }, { postId: number; optionIndex: number }>({
      query: ({ postId, optionIndex }) => ({
        url: `/posts/${postId}/poll/vote`,
        method: 'POST',
        body: { optionIndex },
      }),
      invalidatesTags: (_r, _e, { postId }) => [{ type: 'Post', id: postId }, 'Posts'],
    }),

    /** Редактирование своего сообщения. Бэк ставит isEdited=true и шлёт `message:edited` по сокету. */
    editMessage: builder.mutation<
      { edited: boolean; messageId: number; text: string; updatedAt?: string },
      { messageId: number; scope: 'private' | 'global'; text: string }
    >({
      query: ({ messageId, scope, text }) => ({
        url: `/messages/${messageId}`,
        method: 'PATCH',
        body: { scope, text },
      }),
    }),

    /** Удаление своего сообщения. Для админа дополнительно работает /messages/:id (модераторский). */
    deleteOwnMessage: builder.mutation<
      { deleted: boolean },
      { messageId: number; scope: 'private' | 'global' }
    >({
      query: ({ messageId, scope }) => ({
        url: `/messages/${messageId}/own?scope=${scope}`,
        method: 'DELETE',
      }),
    }),

    /** Модераторское удаление сообщения (любого автора). Только ADMIN/MODERATOR. */
    deleteMessageModerated: builder.mutation<
      { deleted: boolean },
      { messageId: number; scope: 'private' | 'global' }
    >({
      query: ({ messageId, scope }) => ({
        url: `/messages/${messageId}?scope=${scope}`,
        method: 'DELETE',
      }),
    }),

    /** Discover-лента: рекомендованные и новые пользователи. */
    getDiscover: builder.query<
      { recommended: User[]; recent: User[] },
      void
    >({
      query: () => '/users/discover',
      providesTags: ['Discover'],
    }),

    getConversations: builder.query<Conversation[], void>({
      query: () => '/messages/conversations',
      providesTags: ['Conversations'],
    }),
    getConversationMessages: builder.query<ChatMessage[], { userId: number; limit?: number }>({
      query: ({ userId, limit = 50 }) => `/messages/conversation/${userId}?limit=${limit}`,
      providesTags: (_r, _e, { userId }) => [{ type: 'Messages', id: userId }],
    }),
    getGlobalMessages: builder.query<ChatMessage[], { limit?: number }>({
      query: ({ limit = 50 } = {}) => `/messages/global?limit=${limit}`,
      providesTags: ['GlobalMessages'],
    }),
  }),
})

export const {
  useRegisterMutation,
  useLoginMutation,
  useGetOverviewStatsQuery,
  useGetGlobalStatsQuery,
  useMeQuery,
  useGetUserByIdQuery,
  useSearchUsersQuery,
  useGetFriendsQuery,
  useGetFollowersQuery,
  useGetFollowingQuery,
  useGetSocialBundleQuery,
  useGetRelationshipQuery,
  useUploadAvatarMutation,
  useUploadBannerMutation,
  useSetBannerUrlMutation,
  useRemoveBannerMutation,
  useGetUserPostsQuery,
  useSubscribeMutation,
  useUnsubscribeMutation,
  useBlockUserMutation,
  useUnblockUserMutation,
  useWarnUserMutation,
  useUpdateUserRoleMutation,
  useGetPostsQuery,
  useGetPostByIdQuery,
  useGetPostCommentsQuery,
  useLikePostMutation,
  useAddCommentMutation,
  useDeleteCommentMutation,
  useCreatePostMutation,
  useBoostPostMutation,
  useChangeUsernameMutation,
  useCustomizeColorMutation,
  useSetThemeMutation,
  useActivatePremiumDemoMutation,
  useCreatePremiumCheckoutMutation,
  useConfirmLocalPaymentMutation,
  useCancelSubscriptionMutation,
  useGetSubscriptionPostsQuery,
  useGetMyLikedPostsQuery,
  useGetBookmarksQuery,
  useToggleBookmarkMutation,
  useGetNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useRepostPostMutation,
  useDeletePostModeratedMutation,
  useDeleteOwnPostMutation,
  useVotePollMutation,
  useEditMessageMutation,
  useDeleteOwnMessageMutation,
  useDeleteMessageModeratedMutation,
  useGetDiscoverQuery,
  useGetConversationsQuery,
  useGetConversationMessagesQuery,
  useGetGlobalMessagesQuery,
} = api
