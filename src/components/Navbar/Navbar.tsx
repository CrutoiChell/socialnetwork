'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { motion, AnimatePresence } from 'framer-motion'
import { toAbsoluteMediaUrl } from '@/lib/media-url'
import {
  MessageCircle, User, Info, LogOut, ChevronLeft, ChevronRight,
  Search, SquarePen, Crown, ShieldCheck, ShieldAlert, Bell, Bookmark, Home, Layers, X,
} from 'lucide-react'
import { useGetNotificationsQuery } from '@/store/api'
import styles from './Navbar.module.scss'

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuth()

  const handleLogout = () => {
    logout()
    router.push('/auth')
  }
  const [mounted, setMounted] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [fabOpen, setFabOpen] = useState(false)
  const fabRef = useRef<HTMLDivElement>(null)

  const { data: notifData } = useGetNotificationsQuery(undefined, { skip: !user, pollingInterval: 30000 })
  const unreadNotifs = notifData?.unreadCount ?? 0

  useEffect(() => {
    const t = window.setTimeout(() => setMounted(true), 0)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (pathname === '/' || pathname === '/auth' || !user) {
      document.body.setAttribute('data-navbar-state', 'hidden')
      return
    }
    document.body.setAttribute('data-navbar-state', isCollapsed ? 'collapsed' : 'expanded')
  }, [pathname, user, isCollapsed])

  useEffect(() => {
    setFabOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!fabOpen) return
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node | null
      if (!target) return
      if (fabRef.current && !fabRef.current.contains(target)) {
        setFabOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [fabOpen])

  if (pathname === '/' || pathname === '/auth') return null
  if (!user) return null
  if (!mounted) return null

  const navItems = [
    { href: '/feed', icon: Home, label: 'Лента' },
    { href: '/chat', icon: MessageCircle, label: 'Чат' },
    { href: '/search', icon: Search, label: 'Поиск' },
    { href: '/posts/new', icon: SquarePen, label: 'Создать' },
    { href: '/notifications', icon: Bell, label: 'Уведомления' },
    { href: '/bookmarks', icon: Bookmark, label: 'Закладки' },
    { href: '/premium', icon: Crown, label: 'Premium' },
    ...(user.role === 'ADMIN' ? [{ href: '/admin', icon: ShieldCheck, label: 'Админ' }] : []),
    ...(user.role === 'ADMIN' || user.role === 'MODERATOR'
      ? [{ href: '/moderator', icon: ShieldAlert, label: 'Модерация' }]
      : []),
    { href: '/profile', icon: User, label: 'Профиль' },
    { href: '/about', icon: Info, label: 'О нас' },
  ]

  const mobileItems = [
    { href: '/feed', icon: Home, label: 'Лента' },
    { href: '/search', icon: Search, label: 'Поиск' },
    { href: '/posts/new', icon: SquarePen, label: 'Создать' },
    { href: '/chat', icon: MessageCircle, label: 'Чат' },
    { href: '/profile', icon: User, label: 'Профиль' },
  ]

  const fabItems = [
    { href: '/premium', icon: Crown, label: 'Premium', accent: 'premium' as const },
    { href: '/notifications', icon: Bell, label: 'Уведомления', accent: 'cyan' as const },
    { href: '/bookmarks', icon: Bookmark, label: 'Закладки', accent: 'cyan' as const },
    { href: '/about', icon: Info, label: 'О нас', accent: 'gray' as const },
  ]

  return (
    <>
      <nav className={`${styles.navbar} ${isCollapsed ? styles.collapsed : ''}`}>
        <button
          className={styles.collapseBtn}
          onClick={() => setIsCollapsed(!isCollapsed)}
          aria-label="Свернуть/развернуть меню"
          type="button"
        >
          {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>

        <Link href="/" className={styles.logo} aria-label="На главную">
          <span className={styles.logoText}>{isCollapsed ? 'С' : 'СТЕЛАР'}</span>
        </Link>

        <div className={styles.nav}>
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive =
              pathname === item.href ||
              (item.href === '/profile' && pathname.startsWith('/users/'))
            const badge = item.href === '/notifications' && unreadNotifs > 0 ? unreadNotifs : 0
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navLink} ${isActive ? styles.active : ''}`}
                title={isCollapsed ? item.label : undefined}
                prefetch
              >
                <span className={styles.iconWrap}>
                  <Icon className={styles.icon} />
                  {badge > 0 && (
                    <span className={styles.badge}>{badge > 99 ? '99+' : badge}</span>
                  )}
                </span>
                {!isCollapsed && <span>{item.label}</span>}
              </Link>
            )
          })}
        </div>

        <div className={styles.footer}>
          <Link href="/profile" className={styles.userInfo} prefetch>
            <div className={styles.avatar}>
              {user.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={toAbsoluteMediaUrl(user.avatar) ?? undefined} alt={user.username} className={styles.avatarImg} />
              ) : (
                user.username.charAt(0).toUpperCase()
              )}
            </div>
            {!isCollapsed && (
              <div className={styles.userDetails}>
                <div className={styles.userName}>{user.username}</div>
                <div className={styles.userEmail}>{user.email}</div>
              </div>
            )}
          </Link>
          <button
            type="button"
            className={styles.logoutBtn}
            onClick={handleLogout}
            title={isCollapsed ? 'Выйти' : undefined}
          >
            <LogOut size={16} />
            {!isCollapsed && <span>Выйти</span>}
          </button>
        </div>
      </nav>

      <nav className={styles.mobileBottomNav}>
        {mobileItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href ||
            (item.href === '/profile' && pathname.startsWith('/users/'))
          const isCreate = item.href === '/posts/new'
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.mobileItem} ${isActive ? styles.mobileItemActive : ''} ${isCreate ? styles.mobileItemCreate : ''}`}
              prefetch
            >
              <Icon size={isCreate ? 22 : 20} />
              <span className={styles.mobileLabel}>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <div ref={fabRef} className={styles.fabWrap}>
        <AnimatePresence>
          {fabOpen && (
            <motion.div
              key="fab-backdrop"
              className={styles.fabBackdrop}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setFabOpen(false)}
            />
          )}
        </AnimatePresence>

        <div className={styles.fabStack}>
          <AnimatePresence>
            {fabOpen && fabItems.map((item, i) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              const accentClass =
                item.accent === 'premium' ? styles.fabItemPremium
                  : item.accent === 'cyan' ? styles.fabItemCyan
                    : styles.fabItemGray
              return (
                <motion.div
                  key={item.href}
                  className={styles.fabItemRow}
                  initial={{ opacity: 0, y: 12, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 12, scale: 0.85 }}
                  transition={{
                    duration: 0.25,
                    delay: i * 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  <span className={styles.fabItemLabel}>{item.label}</span>
                  <Link
                    href={item.href}
                    className={`${styles.fabItem} ${accentClass} ${isActive ? styles.fabItemActive : ''}`}
                    onClick={() => setFabOpen(false)}
                    prefetch
                  >
                    <Icon size={20} />
                  </Link>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>

        <button
          type="button"
          className={`${styles.fabTrigger} ${fabOpen ? styles.fabTriggerOpen : ''}`}
          onClick={() => setFabOpen((o) => !o)}
          aria-label={fabOpen ? 'Закрыть меню' : 'Открыть быстрое меню'}
          aria-expanded={fabOpen}
        >
          <motion.span
            className={styles.fabIconWrap}
            animate={{ rotate: fabOpen ? 180 : 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            {fabOpen ? <X size={22} /> : <Layers size={22} />}
          </motion.span>
        </button>
      </div>
    </>
  )
}
