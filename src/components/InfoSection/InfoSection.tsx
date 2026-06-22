'use client'

import { useEffect, useState } from 'react'
import { Zap, Radio, Globe, Shield, Users, Sparkles, MessageCircleMore, Rocket } from 'lucide-react'
import { useGetOverviewStatsQuery, useGetGlobalStatsQuery } from '@/store/api'
import styles from './InfoSection.module.scss'

const features = [
  {
    icon: Zap,
    title: 'Сверхсветовая связь',
    text: 'Мгновенный обмен сообщениями без задержек. Глобальный чат работает в реальном времени.',
  },
  {
    icon: Radio,
    title: 'Живой пульс',
    text: 'Лента событий обновляется в реальном времени. Всегда в курсе того, что происходит.',
  },
  {
    icon: Globe,
    title: 'Галактическая сеть',
    text: 'Тысячи пользователей из разных уголков. Единая система — бесконечные связи.',
  },
  {
    icon: Shield,
    title: 'Защищённая орбита',
    text: 'Твои данные под надёжной защитой. Безопасная авторизация и шифрование.',
  },
  {
    icon: Users,
    title: 'Подписки и друзья',
    text: 'Подписывайся на людей, а при взаимности сразу открывай приватный чат.',
  },
  {
    icon: MessageCircleMore,
    title: 'Глобальный чат',
    text: 'Общий канал для всей сети: быстрые объявления, вопросы и живой поток общения.',
  },
  {
    icon: Sparkles,
    title: 'Реакции и обсуждения',
    text: 'Лайкай посты и оставляй комментарии, чтобы формировать активную ленту.',
  },
  {
    icon: Rocket,
    title: 'Пульс активности',
    text: 'Следи за новыми публикациями, ростом связей и развитием своего профиля.',
  },
]

function formatStat(n: number | undefined) {
  if (n === undefined || Number.isNaN(n)) return '—'
  return new Intl.NumberFormat('ru-RU').format(n)
}

interface InfoSectionProps {
  isAuthenticated?: boolean
}

export function InfoSection({ isAuthenticated = false }: InfoSectionProps) {
  const [fallbackStats, setFallbackStats] = useState<any>(null)
  
  const { data: overview, isLoading, error } = useGetOverviewStatsQuery(undefined, {
    pollingInterval: 60_000,
    refetchOnMountOrArgChange: true,
  })

  const { data: globalStats, isLoading: isGlobalLoading, error: globalError } = useGetGlobalStatsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  })

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'
        const res = await fetch(`${API_URL}/stats/overview`)
        const data = await res.json()
        if (!overview) {
          setFallbackStats(data)
        }
      } catch (err) {
        console.error('Ошибка загрузки статистики:', err)
      }
    }
    fetchStats()
  }, [overview])

  const statsData = overview || fallbackStats

  const hasAnyActivity = statsData && Object.values(statsData).some((v: any) => v > 0)

  const stats = [
    { value: formatStat(statsData?.usersOnline), label: 'В сети сейчас', highlight: true },
    { value: formatStat(statsData?.posts24h), label: 'Постов за сутки' },
    { value: formatStat(statsData?.newFriendships24h), label: 'Новых друзей за сутки' },
    { value: formatStat(statsData?.globalMessages24h), label: 'Сообщений в общем чате за сутки' },
    { value: formatStat(statsData?.newComments24h), label: 'Комментариев за сутки' },
  ]

  const globalStatsList = [
    { value: formatStat(globalStats?.totalUsers), label: 'Пользователей в галактике' },
    { value: formatStat(globalStats?.totalPosts), label: 'Постов опубликовано' },
    { value: formatStat(globalStats?.totalFriendships), label: 'Связей создано' },
    { value: formatStat(globalStats?.totalGlobalMessages), label: 'Сообщений в общем чате' },
    { value: formatStat(globalStats?.totalComments), label: 'Комментариев оставлено' },
  ]

  return (
    <>
      <section className={styles.section}>
        <p className={styles.sectionTitle}>Возможности</p>
        <div className={styles.grid}>
          {features.map((f, i) => {
            const Icon = f.icon
            return (
              <div 
                key={f.title} 
                className={styles.card}
                style={{ animationDelay: `${i * 0.08}s` }}
              >
                <Icon size={22} strokeWidth={1.5} className={styles.cardIcon} />
                <p className={styles.cardTitle}>{f.title}</p>
                <p className={styles.cardText}>{f.text}</p>
              </div>
            )
          })}
        </div>
      </section>

      <section className={styles.section}>
        <p className={styles.sectionTitle}>Статистика в реальном времени</p>
        {error && !fallbackStats && (
          <div className={styles.errorMessage}>
            <div>⚠️ Статистика недоступна</div>
            <div style={{ fontSize: '0.55rem', marginTop: '4px', opacity: 0.7 }}>
              {JSON.stringify(error)}
            </div>
          </div>
        )}
        {isLoading && !statsData && (
          <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem', marginBottom: '16px' }}>
            Загрузка статистики...
          </div>
        )}
        {statsData && !hasAnyActivity && (
          <div style={{ 
            textAlign: 'center', 
            color: 'rgba(255,255,255,0.4)', 
            fontSize: '0.65rem', 
            marginBottom: '16px',
            padding: '12px',
            background: 'rgba(255,255,255,0.02)',
            borderRadius: '8px',
            border: '1px solid rgba(255,255,255,0.05)'
          }}>
            Статистика за последние 24 часа. Пока тихо в галактике...
          </div>
        )}
        <div className={styles.statsGrid}>
          {stats.map((s, i) => (
            <div 
              key={s.label} 
              className={`${styles.statCard} ${isLoading ? styles.loading : ''}`}
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <span className={styles.statValue}>{s.value}</span>
              <span className={styles.statLabel}>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <p className={styles.sectionTitle}>Статистика за всё время</p>
        {globalError && (
          <div className={styles.errorMessage}>
            <div>⚠️ Статистика недоступна</div>
            <div style={{ fontSize: '0.55rem', marginTop: '4px', opacity: 0.7 }}>
              {JSON.stringify(globalError)}
            </div>
          </div>
        )}
        {isGlobalLoading && !globalStats && (
          <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem', marginBottom: '16px' }}>
            Загрузка статистики...
          </div>
        )}
        <div className={styles.statsGrid}>
          {globalStatsList.map((s, i) => (
            <div
              key={s.label}
              className={`${styles.statCard} ${isGlobalLoading ? styles.loading : ''}`}
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <span className={styles.statValue}>{s.value}</span>
              <span className={styles.statLabel}>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {!isAuthenticated && (
        <section className={styles.joinSection}>
          <div className={styles.glass}>
            <p className={styles.joinTitle}>Присоединись к галактике</p>
            <p className={styles.joinSub}>Тысячи пользователей уже на орбите. Займи своё место.</p>
            <div className={styles.joinButtons}>
              <a href="/auth?mode=register" className={styles.btnPrimary}>
                Начать
              </a>
              <a href="/auth" className={styles.btnSecondary}>
                Войти
              </a>
            </div>
          </div>
        </section>
      )}

      {isAuthenticated && (
        <section className={styles.joinSection}>
          <div className={styles.glass}>
            <p className={styles.joinTitle}>Добро пожаловать обратно</p>
            <p className={styles.joinSub}>Исследуй галактику, общайся с друзьями и создавай контент.</p>
            <div className={styles.joinButtons}>
              <a href="/feed" className={styles.btnPrimary}>
                Открыть ленту
              </a>
              <a href="/chat" className={styles.btnSecondary}>
                Перейти в чат
              </a>
              <a href="/profile" className={styles.btnSecondary}>
                Мой профиль
              </a>
            </div>
          </div>
        </section>
      )}
    </>
  )
}
