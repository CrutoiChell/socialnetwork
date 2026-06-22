'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, useInView, useMotionValue, useSpring, animate } from 'framer-motion'
import { Button, Badge } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import {
  Crown, Sparkles, Flame, Shield, Lock, Zap, Palette, Clock,
  Rocket, Star, ChevronDown, Check, ImageIcon, CloudLightning,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import {
  useActivatePremiumDemoMutation,
  useCreatePremiumCheckoutMutation,
  useConfirmLocalPaymentMutation,
  useCancelSubscriptionMutation,
  getApiErrorMessage,
} from '@/store/api'
import styles from './page.module.scss'

const COLOR_STYLES: { id: string; label: string; gradient: string }[] = [
  { id: 'cosmic',    label: 'Cosmic',    gradient: 'linear-gradient(120deg, #00f0ff, #a855f7, #6366f1, #00f0ff)' },
  { id: 'aurora',    label: 'Aurora',    gradient: 'linear-gradient(120deg, #34d399, #06b6d4, #818cf8, #34d399)' },
  { id: 'plasma',    label: 'Plasma',    gradient: 'linear-gradient(120deg, #f472b6, #8b5cf6, #ec4899, #f472b6)' },
  { id: 'gold',      label: 'Gold',      gradient: 'linear-gradient(120deg, #fde68a, #fbbf24, #f59e0b, #fde68a)' },
  { id: 'stardust',  label: 'Stardust',  gradient: 'linear-gradient(120deg, #f0abfc, #c4b5fd, #67e8f9, #f0abfc)' },
  { id: 'void',      label: 'Void',      gradient: 'linear-gradient(120deg, #7c3aed, #be185d, #1e1b4b, #7c3aed)' },
]

const THEMES = [
  { id: 'default',   label: 'Default',   bg: 'radial-gradient(ellipse at 50% 0%, rgba(59,130,246,0.18) 0%, transparent 70%)' },
  { id: 'nebula',    label: 'Nebula',    bg: 'radial-gradient(ellipse at 30% 20%, rgba(168,85,247,0.35) 0%, rgba(236,72,153,0.2) 40%, transparent 70%)' },
  { id: 'supernova', label: 'Supernova', bg: 'radial-gradient(ellipse at 60% 10%, rgba(251,146,60,0.4) 0%, rgba(185,28,28,0.3) 50%, transparent 70%)' },
]

function Stars() {
  return (
    <div className={styles.starsLayer} aria-hidden>
      {Array.from({ length: 120 }).map((_, i) => (
        <span
          key={i}
          className={styles.star}
          style={{
            left: `${(i * 137.5) % 100}%`,
            top: `${(i * 97.3) % 100}%`,
            animationDelay: `${(i * 0.17) % 4}s`,
            width: i % 5 === 0 ? 3 : i % 3 === 0 ? 2 : 1,
            height: i % 5 === 0 ? 3 : i % 3 === 0 ? 2 : 1,
            opacity: 0.3 + (i % 7) * 0.1,
          }}
        />
      ))}
    </div>
  )
}

const XP_TARGET_PERCENT = 72

function XpBar() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: false, amount: 0.35 })
  const [width, setWidth] = useState(0)

  useEffect(() => {
    if (inView) {
      const controls = animate(0, XP_TARGET_PERCENT, {
        duration: 1.8,
        ease: [0.16, 1, 0.3, 1],
        onUpdate: (v) => setWidth(v),
      })
      return () => controls.stop()
    } else {
      setWidth(0)
    }
  }, [inView])

  const xpValue = Math.round((width / 100) * 1500)

  return (
    <div ref={ref} className={styles.xpBarWrap}>
      <div className={styles.xpBarTrack}>
        <div className={styles.xpBarFill} style={{ width: `${width}%` }} />
      </div>
      <div className={styles.xpLabels}>
        <span>Уровень 12</span>
        <span>{xpValue} / 1500 XP</span>
      </div>
    </div>
  )
}

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const } },
}

const stagger = {
  visible: { transition: { staggerChildren: 0.12 } },
}

export default function PremiumPage() {
  const router = useRouter()
  const { user, isLoading, login, token } = useAuth()
  const [activateDemo, { isLoading: activating }] = useActivatePremiumDemoMutation()
  const [createCheckout, { isLoading: creatingCheckout }] = useCreatePremiumCheckoutMutation()
  const [confirmLocal, { isLoading: confirming }] = useConfirmLocalPaymentMutation()
  const [cancelSubscription, { isLoading: cancelling }] = useCancelSubscriptionMutation()
  const [celebrate, setCelebrate] = useState(false)
  const [activeStyle, setActiveStyle] = useState('cosmic')
  const [activeTheme, setActiveTheme] = useState('default')

  useEffect(() => {
    if (!isLoading && !user) router.push('/auth')
  }, [user, isLoading, router])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    if (params.get('payment') !== 'success') return
    if (!user) return
    window.history.replaceState({}, '', '/premium')
    void confirmLocal()
      .unwrap()
      .then((res) => {
        if (res.user) {
          const authToken = token ?? localStorage.getItem('token') ?? ''
          login({ ...user, ...res.user }, authToken)
        }
        setCelebrate(true)
        setTimeout(() => setCelebrate(false), 1600)
        notifications.show({ title: '🎉 Premium активирован!', message: res.message ?? 'Добро пожаловать!', color: 'violet', autoClose: 5000 })
      })
      .catch(() => {
        notifications.show({ title: 'Не удалось подтвердить', message: 'Платёж в обработке. Обновите страницу через минуту.', color: 'orange' })
      })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  if (isLoading || !user) return null

  const isActive = user.isPremium === true && (user.premiumUntil == null || new Date(user.premiumUntil).getTime() > Date.now())

  const handleActivateDemo = async () => {
    try {
      const res = await activateDemo().unwrap()
      const authToken = token ?? localStorage.getItem('token') ?? ''
      login({ ...user, ...res.user }, authToken)
      setCelebrate(true)
      setTimeout(() => setCelebrate(false), 1600)
      notifications.show({ title: '🎉 Premium активирован', message: 'Демо-подписка активна. Открой профиль и выбирай стиль.', color: 'violet', autoClose: 4000 })
    } catch (err) {
      notifications.show({ title: 'Ошибка', message: getApiErrorMessage(err, 'Не удалось активировать Premium'), color: 'red' })
    }
  }

  const handlePurchase = async () => {
    try {
      const res = await createCheckout().unwrap()
      if (res.confirmationUrl) {
        window.location.href = res.confirmationUrl
      } else {
        notifications.show({ title: 'Ошибка', message: 'Не получили ссылку на оплату. Попробуйте позже.', color: 'red' })
      }
    } catch (err) {
      notifications.show({ title: 'Ошибка оплаты', message: getApiErrorMessage(err, 'Не удалось создать платёж.'), color: 'red' })
    }
  }

  const handleCancel = async () => {
    if (!confirm('Отменить автопродление? Premium останется до конца периода.')) return
    try {
      const res = await cancelSubscription().unwrap()
      const endDate = user.premiumUntil ? new Date(user.premiumUntil).toLocaleDateString('ru-RU') : 'окончания периода'
      notifications.show({ title: 'Подписка отменена', message: res.message ?? `Premium до ${endDate}.`, color: 'yellow', autoClose: 6000 })
    } catch (err) {
      notifications.show({ title: 'Ошибка', message: getApiErrorMessage(err, 'Не удалось отменить подписку.'), color: 'red' })
    }
  }

  const currentStyle = COLOR_STYLES.find((s) => s.id === activeStyle) ?? COLOR_STYLES[0]
  const currentTheme = THEMES.find((t) => t.id === activeTheme) ?? THEMES[0]

  return (
    <div className={styles.page}>
      <Stars />

      {celebrate && (
        <div className={styles.confettiLayer} aria-hidden>
          {Array.from({ length: 18 }).map((_, i) => (
            <span key={i} className={styles.spark} />
          ))}
        </div>
      )}

      {/* ── БЛОК 1: HERO ── */}
      <section className={styles.section}>
        <motion.div
          className={styles.heroContent}
          initial="hidden"
          animate="visible"
          variants={stagger}
        >
          <motion.div variants={fadeUp} className={styles.crownWrap}>
            <Crown size={52} className={styles.crownIcon} />
          </motion.div>

          <motion.h1 variants={fadeUp} className={styles.heroTitle}>
            Стелар Premium
          </motion.h1>

          <motion.p variants={fadeUp} className={styles.heroSub}>
            Расширь границы своего космоса. Больше возможностей, ярче ник, быстрее рост.
          </motion.p>

          <motion.div variants={fadeUp}>
            {isActive ? (
              <span className={styles.activeBadge}>
                <span className={styles.activeDot} />
                Активна {user.premiumUntil ? `до ${new Date(user.premiumUntil).toLocaleDateString('ru-RU')}` : ''}
              </span>
            ) : (
              <span className={styles.inactiveBadge}>
                <span className={styles.inactiveDot} />
                Подписка не активирована
              </span>
            )}
          </motion.div>

          <motion.div variants={fadeUp} className={styles.priceFloat}>
            <span className={styles.priceFloatNum}>299 ₽</span>
            <span className={styles.priceFloatSub}>/ месяц</span>
          </motion.div>

          <motion.div variants={fadeUp}>
            <a href="#payment" className={styles.heroScrollBtn}>
              <ChevronDown size={20} />
              Подключить
            </a>
          </motion.div>
        </motion.div>
      </section>

      {/* ── БЛОК 2: НИКНЕЙМ И GIF ── */}
      <section className={styles.section}>
        <motion.div
          className={styles.twoCol}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.3 }}
          variants={stagger}
        >
          <motion.div variants={fadeUp} className={styles.featureDesc}>
            <div className={styles.sectionTag}><Palette size={14} /> Кастомизация</div>
            <h2 className={styles.sectionTitle}>Космический никнейм</h2>
            <p className={styles.sectionText}>
              Выбирай анимированный градиентный стиль имени. Твой ник будет светиться в ленте, чате и профиле.
            </p>
            <div className={styles.styleButtons}>
              {COLOR_STYLES.map((s) => (
                <button
                  key={s.id}
                  className={`${styles.styleBtn} ${activeStyle === s.id ? styles.styleBtnActive : ''}`}
                  onClick={() => setActiveStyle(s.id)}
                  style={{ '--btn-gradient': s.gradient } as React.CSSProperties}
                >
                  <span className={styles.styleBtnLabel} style={{ backgroundImage: s.gradient }}>
                    {s.label}
                  </span>
                </button>
              ))}
            </div>

            <h2 className={styles.sectionTitle} style={{ marginTop: '1.75rem' }}>GIF-аватары</h2>
            <p className={styles.sectionText}>
              Загружай анимированные аватарки в формате GIF. Выделяйся среди всех пользователей.
            </p>
          </motion.div>

          <motion.div variants={fadeUp} className={styles.profilePreview}>
            <div className={styles.profileCard}>
              <div className={styles.profileAvatarWrap}>
                <div className={styles.profileAvatarGif} />
                <div className={styles.profileAvatarRing} />
              </div>
              <div
                className={styles.profileUsername}
                style={{ backgroundImage: currentStyle.gradient }}
              >
                {user.username}
              </div>
              <div className={styles.profileLevel}>
                <Star size={12} />
                Уровень 12 · Premium
              </div>
              <div className={styles.profileBadges}>
                <span className={styles.profileBadge} style={{ backgroundImage: currentStyle.gradient }}>
                  {currentStyle.label}
                </span>
                <span className={styles.profileBadgePlain}>Premium</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* ── БЛОК 3: ДВИГАТЕЛЬ ПРОГРЕССА ── */}
      <section className={styles.section}>
        <motion.div
          className={styles.progressSection}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.3 }}
          variants={stagger}
        >
          <motion.div variants={fadeUp} className={styles.sectionTag} style={{ justifyContent: 'center' }}>
            <Zap size={14} /> Прогресс
          </motion.div>
          <motion.h2 variants={fadeUp} className={styles.sectionTitle} style={{ textAlign: 'center' }}>
            Двигатель роста
          </motion.h2>
          <motion.p variants={fadeUp} className={styles.sectionText} style={{ textAlign: 'center', maxWidth: 520, margin: '0 auto' }}>
            XP-множитель ×1.5 ускоряет прокачку уровня. Приоритет в ленте — твои посты видят первыми.
          </motion.p>

          <motion.div variants={fadeUp}>
            <XpBar />
          </motion.div>

          <motion.div variants={fadeUp} className={styles.boostTokens}>
            {[1, 2, 3].map((n) => (
              <motion.div
                key={n}
                className={styles.boostToken}
                whileHover={{ scale: 1.12, rotate: 6 }}
                transition={{ type: 'spring', stiffness: 300 }}
              >
                <Rocket size={22} />
                <span>Буст</span>
              </motion.div>
            ))}
          </motion.div>

          <motion.div variants={fadeUp} className={styles.progressFeatures}>
            {[
              { icon: Zap, label: 'XP ×1.5', desc: 'Быстрее прокачиваешь уровень' },
              { icon: Rocket, label: '3 буста / нед', desc: 'Посты в топ ленты' },
              { icon: Clock, label: 'Ник за 3 дня', desc: 'Вместо 30 дней кулдауна' },
            ].map(({ icon: Icon, label, desc }) => (
              <div key={label} className={styles.progressFeatureItem}>
                <Icon size={20} className={styles.progressFeatureIcon} />
                <div>
                  <div className={styles.progressFeatureLabel}>{label}</div>
                  <div className={styles.progressFeatureDesc}>{desc}</div>
                </div>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* ── БЛОК 3.5: ДОПОЛНИТЕЛЬНЫЕ ПРИВИЛЕГИИ ── */}
      <section className={styles.section}>
        <motion.div
          className={styles.perksSection}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.25 }}
          variants={stagger}
        >
          <motion.div variants={fadeUp} className={styles.sectionTag} style={{ justifyContent: 'center' }}>
            <Sparkles size={14} /> Эксклюзив
          </motion.div>
          <motion.h2 variants={fadeUp} className={styles.sectionTitle} style={{ textAlign: 'center' }}>
            Дополнительные привилегии
          </motion.h2>
          <motion.p variants={fadeUp} className={styles.sectionText} style={{ textAlign: 'center', maxWidth: 580, margin: '0 auto 1rem' }}>
            Премиум открывает доступ к закрытым модулям сервиса — ИИ, шифрование и расширенное хранилище.
          </motion.p>

          <motion.div variants={fadeUp} className={styles.perksGrid}>
            {[
              {
                icon: ImageIcon,
                title: 'Кастомный баннер профиля',
                description:
                  'Загружай своё изображение в шапку профиля. Покажи характер своей космической станции через персональный баннер.',
                accent: '#00f0ff',
              },
              {
                icon: Clock,
                title: 'Быстрая смена ника',
                description:
                  'Кулдаун смены никнейма всего 3 дня вместо стандартных 30. Меняй идентичность в космосе так часто, как тебе нужно.',
                accent: '#a855f7',
              },
              {
                icon: CloudLightning,
                title: 'Гиперпространственное Облако',
                description:
                  'Расширенный лимит загрузки медиа: до 30 МБ на файл против 15 МБ у обычных пилотов. Больше места под изображения и GIF.',
                accent: '#f472b6',
              },
            ].map(({ icon: Icon, title, description, accent }) => (
              <motion.div
                key={title}
                className={styles.perkCard}
                whileHover={{ y: -4 }}
                transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                style={{ '--perk-accent': accent } as React.CSSProperties}
              >
                <div className={styles.perkIconWrap}>
                  <Icon size={26} className={styles.perkIcon} />
                </div>
                <h3 className={styles.perkTitle}>{title}</h3>
                <p className={styles.perkDesc}>{description}</p>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* ── БЛОК 4: КАСТОМИЗАЦИЯ СИСТЕМ ── */}
      <section className={styles.section} style={{ '--theme-bg': currentTheme.bg } as React.CSSProperties}>
        <div className={styles.themeBg} />
        <motion.div
          className={styles.themeSection}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.3 }}
          variants={stagger}
        >
          <motion.div variants={fadeUp} className={styles.sectionTag} style={{ justifyContent: 'center' }}>
            <Sparkles size={14} /> Темы
          </motion.div>
          <motion.h2 variants={fadeUp} className={styles.sectionTitle} style={{ textAlign: 'center' }}>
            Кастомизация систем
          </motion.h2>
          <motion.p variants={fadeUp} className={styles.sectionText} style={{ textAlign: 'center', maxWidth: 480, margin: '0 auto' }}>
            Выбирай тему оформления всего интерфейса. Nebula и Supernova — только для Premium.
          </motion.p>

          <motion.div variants={fadeUp} className={styles.themeSelector}>
            {THEMES.map((t) => (
              <button
                key={t.id}
                className={`${styles.themeBtn} ${activeTheme === t.id ? styles.themeBtnActive : ''}`}
                onClick={() => setActiveTheme(t.id)}
              >
                <span className={styles.themeDot} style={{ background: t.bg }} />
                {t.label}
                {t.id !== 'default' && <span className={styles.themePremiumTag}>Premium</span>}
              </button>
            ))}
          </motion.div>

          <motion.div variants={fadeUp} className={styles.themePreviewBox}>
            <div className={styles.themePreviewBar}>
              <div className={styles.themePreviewDot} />
              <div className={styles.themePreviewDot} />
              <div className={styles.themePreviewDot} />
            </div>
            <div className={styles.themePreviewContent}>
              <div className={styles.themePreviewPost} />
              <div className={styles.themePreviewPost} style={{ opacity: 0.6 }} />
              <div className={styles.themePreviewPost} style={{ opacity: 0.35 }} />
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* ── БЛОК 5: ОПЛАТА ── */}
      <section id="payment" className={styles.section}>
        <motion.div
          className={styles.paymentSection}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.3 }}
          variants={stagger}
        >
          <motion.div variants={fadeUp} className={styles.paymentCard}>
            <motion.div variants={fadeUp} className={styles.paymentCrown}>
              <Crown size={36} />
            </motion.div>

            <motion.div variants={fadeUp} className={styles.paymentPrice}>
              <span className={styles.paymentPriceNum}>299 ₽</span>
              <span className={styles.paymentPricePer}>/ мес</span>
            </motion.div>

            <motion.ul variants={fadeUp} className={styles.paymentFeatureList}>
              {[
                'Анимированный градиентный никнейм',
                'GIF-аватары',
                'XP-множитель ×1.5',
                '3 буста в неделю',
                'Темы Nebula и Supernova',
                'Смена ника каждые 3 дня',
              ].map((f) => (
                <li key={f} className={styles.paymentFeatureItem}>
                  <Check size={14} className={styles.paymentCheck} />
                  {f}
                </li>
              ))}
            </motion.ul>

            {isActive ? (
              <motion.div variants={fadeUp} className={styles.paymentActions}>
                <button className={styles.cancelBtn} onClick={handleCancel} disabled={cancelling}>
                  <Flame size={16} />
                  {cancelling ? 'Отмена...' : 'Отменить автопродление'}
                </button>
              </motion.div>
            ) : (
              <motion.div variants={fadeUp} className={styles.paymentActions}>
                <button
                  className={styles.buyBtn}
                  onClick={handlePurchase}
                  disabled={creatingCheckout}
                >
                  <Crown size={18} />
                  {creatingCheckout ? 'Переход к оплате...' : 'Подключить Premium'}
                </button>
                <button
                  className={styles.demoBtn}
                  onClick={handleActivateDemo}
                  disabled={activating || confirming}
                >
                  <Sparkles size={15} />
                  {activating || confirming ? 'Активация...' : 'Демо на 5 дней — бесплатно'}
                </button>
              </motion.div>
            )}

            <motion.div variants={fadeUp} className={styles.paymentLegal}>
              <p>
                Подписка продлевается автоматически каждые 30 дней. Отменить можно в любой момент —
                Premium-статус сохранится до конца оплаченного периода.
              </p>
              <p className={styles.paymentSecurity}>
                <Shield size={13} />
                Безопасная оплата через ЮKassa. Мы не храним данные карты.
              </p>
            </motion.div>
          </motion.div>
        </motion.div>
      </section>
    </div>
  )
}
