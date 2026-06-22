'use client'

import { useState, useEffect, FormEvent, Suspense, useCallback } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { getApiErrorMessage, useLoginMutation, useRegisterMutation } from '@/store/api'
import { useAuth } from '@/contexts/AuthContext'
import styles from './page.module.scss'

// Чистые SVG иконки соцсетей — узнаваемые и без зависимости от lucide
function GithubIcon() {
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} fill="currentColor" aria-hidden>
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58 0-.29-.01-1.05-.02-2.06-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.74.08-.73.08-.73 1.21.08 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.49 5.92.43.37.81 1.1.81 2.22 0 1.6-.01 2.89-.01 3.29 0 .32.22.7.83.58A12 12 0 0 0 24 12C24 5.37 18.63 0 12 0z"/>
    </svg>
  )
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

function AuthForm() {
  const searchParams = useSearchParams()
  const [isRegister, setIsRegister] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const { login, user } = useAuth()
  const [loginMutation] = useLoginMutation()
  const [registerMutation] = useRegisterMutation()

  useEffect(() => {
    if (user) {
      router.replace('/feed')
    }
  }, [user, router])

  useEffect(() => {
    const mode = searchParams.get('mode')
    if (mode === 'register') {
      setIsRegister(true)
    }
  }, [searchParams])

  /** OAuth-коллбэк: бэк редиректит на /auth?token=... после GitHub/Yandex. */
  useEffect(() => {
    const token = searchParams.get('token')
    const oauthError = searchParams.get('error')
    if (oauthError) {
      setError(`Ошибка OAuth: ${oauthError}`)
      return
    }
    if (!token) return
    const fetchMe = async () => {
      try {
        const res = await fetch(`${API_URL}/users/me`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) throw new Error('me_failed')
        const me = await res.json()
        login(me, token)
        router.replace('/feed')
      } catch {
        setError('Не удалось завершить вход через провайдера')
      }
    }
    fetchMe()
  }, [searchParams, login, router])

  /** OAuth-провайдеры — full-page redirect, чтобы бэк отдал JWT через ?token=... в коллбэк. */
  const goOAuth = useCallback((provider: 'github' | 'yandex' | 'google') => {
    window.location.href = `${API_URL}/auth/${provider}`
  }, [])

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    const email = formData.get('email') as string
    const password = formData.get('password') as string

    try {
      const data = await loginMutation({ email, password }).unwrap()
      login(data.user, data.token)
      router.push('/feed')
    } catch (error: unknown) {
      setError(getApiErrorMessage(error, 'Ошибка входа'))
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')

    if (!agreed) {
      setError('Необходимо принять условия использования и политику конфиденциальности')
      return
    }

    setLoading(true)

    const formData = new FormData(e.currentTarget)
    const username = formData.get('username') as string
    const email = formData.get('email') as string
    const password = formData.get('password') as string

    try {
      const data = await registerMutation({ username, email, password }).unwrap()
      login(data.user, data.token)
      router.push('/feed')
    } catch (error: unknown) {
      setError(getApiErrorMessage(error, 'Ошибка регистрации'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      {error && (
        <div className={styles.errorNotification}>
          {error}
        </div>
      )}
      <div className={`${styles.card} ${isRegister ? styles.registerMode : ''}`}>

        {/* форма входа */}
        <div className={`${styles.formPanel} ${styles.signIn}`}>
          <h1 className={styles.title}>Вход</h1>
          <p className={styles.subtitle}>Добро пожаловать обратно</p>
          <div className={styles.socials}>
            <button type="button" className={`${styles.socialBtn} ${styles.socialGithub}`} aria-label="GitHub" onClick={() => goOAuth('github')}>
              <GithubIcon />
            </button>
            <button type="button" className={`${styles.socialBtn} ${styles.socialYandex}`} aria-label="Yandex" onClick={() => goOAuth('yandex')}>
              <span className={styles.socialLabel}>Я</span>
            </button>
            <button type="button" className={`${styles.socialBtn} ${styles.socialGoogle}`} aria-label="Google" onClick={() => goOAuth('google')}>
              <span className={styles.socialLabel}>G</span>
            </button>
          </div>
          <p className={styles.divider}>или используй аккаунт</p>
          <form className={styles.form} onSubmit={handleLogin}>
            <input className={styles.input} type="email" name="email" placeholder="Email" required />
            <input className={styles.input} type="password" name="password" placeholder="Пароль" required />
            <button type="button" className={styles.forgotBtn}>Забыл пароль?</button>
            <button type="submit" className={styles.btn} disabled={loading}>
              {loading ? 'Загрузка...' : 'Войти'}
            </button>
          </form>
        </div>

        {/* форма регистрации */}
        <div className={`${styles.formPanel} ${styles.signUp}`}>
          <h1 className={styles.title}>Регистрация</h1>
          <p className={styles.subtitle}>Создай аккаунт</p>
          <div className={styles.socials}>
            <button type="button" className={`${styles.socialBtn} ${styles.socialGithub}`} aria-label="GitHub" onClick={() => goOAuth('github')}>
              <GithubIcon />
            </button>
            <button type="button" className={`${styles.socialBtn} ${styles.socialYandex}`} aria-label="Yandex" onClick={() => goOAuth('yandex')}>
              <span className={styles.socialLabel}>Я</span>
            </button>
            <button type="button" className={`${styles.socialBtn} ${styles.socialGoogle}`} aria-label="Google" onClick={() => goOAuth('google')}>
              <span className={styles.socialLabel}>G</span>
            </button>
          </div>
          <p className={styles.divider}>или используй email</p>
          <form className={styles.form} onSubmit={handleRegister}>
            <input className={styles.input} type="text" name="username" placeholder="Имя" required />
            <input className={styles.input} type="email" name="email" placeholder="Email" required />
            <input className={styles.input} type="password" name="password" placeholder="Пароль" minLength={6} required />
            <label className={styles.agreement}>
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
              />
              <span>
                Я согласен с{' '}
                <Link href="/terms" target="_blank" onClick={(e) => e.stopPropagation()}>пользовательским соглашением</Link>
                {' '}и{' '}
                <Link href="/policy" target="_blank" onClick={(e) => e.stopPropagation()}>политикой конфиденциальности</Link>
              </span>
            </label>
            <button type="submit" className={styles.btn} disabled={loading || !agreed}>
              {loading ? 'Загрузка...' : 'Создать аккаунт'}
            </button>
          </form>
        </div>

        {/* overlay — скользящая панель (только десктоп) */}
        <div className={styles.overlay}>
          <div className={styles.overlayInner}>
            {/* левая сторона оверлея — показывается когда register активен */}
            <div className={`${styles.overlayPanel} ${styles.overlayLeft}`}>
              <p className={styles.overlayTitle}>С возвращением</p>
              <p className={styles.overlayText}>
                Уже есть аккаунт?<br />Войди и продолжи путь.
              </p>
              <button type="button" className={styles.ghostBtn} onClick={() => setIsRegister(false)}>
                Войти
              </button>
            </div>
            {/* правая сторона оверлея — показывается по умолчанию */}
            <div className={`${styles.overlayPanel} ${styles.overlayRight}`}>
              <p className={styles.overlayTitle}>Привет!</p>
              <p className={styles.overlayText}>
                Ещё нет аккаунта?<br />Займи своё место в системе.
              </p>
              <button type="button" className={styles.ghostBtn} onClick={() => setIsRegister(true)}>
                Регистрация
              </button>
            </div>
          </div>
        </div>

        {/* Мобильный переключатель режимов — виден только на узких экранах */}
        <div className={styles.mobileSwitch}>
          <span className={styles.mobileSwitchText}>
            {isRegister ? 'Уже есть аккаунт?' : 'Ещё нет аккаунта?'}
          </span>
          <button
            type="button"
            className={styles.mobileSwitchBtn}
            onClick={() => setIsRegister(!isRegister)}
          >
            {isRegister ? 'Войти' : 'Зарегистрироваться'}
          </button>
        </div>

      </div>
    </div>
  )
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className={styles.page}><div>Загрузка...</div></div>}>
      <AuthForm />
    </Suspense>
  )
}
