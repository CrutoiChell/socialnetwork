'use client'

import { useState } from 'react'
import { Stack, Text, Group, Paper, Title, SimpleGrid, UnstyledButton, Badge, Tabs } from '@mantine/core'
import { Lock, Crown, Palette, Sparkles, Check } from 'lucide-react'
import { notifications } from '@mantine/notifications'
import { useAuth } from '@/contexts/AuthContext'
import { useCustomizeColorMutation, useSetThemeMutation, getApiErrorMessage } from '@/store/api'
import { COLOR_STYLES, THEMES, isStyleUnlocked, isThemeUnlocked, getTier, type ColorStyle, type ThemeOption } from '@/lib/cosmic-rank'
import styles from './PremiumCustomization.module.scss'

export function PremiumCustomization() {
  const { user, login, token } = useAuth()
  const [customizeColor, { isLoading: savingColor }] = useCustomizeColorMutation()
  const [setTheme, { isLoading: savingTheme }] = useSetThemeMutation()
  const [tab, setTab] = useState<string | null>('name')

  if (!user) return null

  const lvl = user.level ?? 0
  const isPremium = !!user.isPremium

  const persistAuth = (next: typeof user) => {
    const authToken = token ?? localStorage.getItem('token') ?? ''
    login({ ...user, ...next }, authToken)
  }

  const handlePickStyle = async (style: ColorStyle) => {
    if (!isStyleUnlocked(style, lvl, isPremium)) {
      notifications.show({
        title: 'Стиль заблокирован',
        message: style.premiumOnly ? 'Доступно только Premium-подписчикам' : `Откроется на уровне ${style.minLevel}`,
        color: 'yellow',
      })
      return
    }
    if (savingColor) return
    try {
      const result = await customizeColor({ colorStyle: style.id }).unwrap()
      persistAuth(result.user)
      notifications.show({
        title: 'Стиль ника обновлён',
        message: `Теперь ваш ник: ${style.name}`,
        color: 'cyan',
      })
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: getApiErrorMessage(err, 'Не удалось сохранить стиль'),
        color: 'red',
      })
    }
  }

  const handlePickTheme = async (theme: ThemeOption, unlocked: boolean) => {
    if (!unlocked) {
      const reason = theme.premiumOnly && !isPremium
        ? 'Доступно только Premium-подписчикам'
        : `Откроется на уровне ${theme.minLevel}`
      notifications.show({
        title: 'Тема заблокирована',
        message: reason,
        color: 'yellow',
      })
      return
    }
    if (savingTheme) return
    try {
      const result = await setTheme({ theme: theme.id }).unwrap()
      persistAuth(result.user)
      notifications.show({
        title: 'Тема изменена',
        message: 'Применяю новый космический фон...',
        color: 'cyan',
      })
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: getApiErrorMessage(err, 'Не удалось сохранить тему'),
        color: 'red',
      })
    }
  }

  const currentStyle = user.selectedColorStyle ?? `tier-${getTier(lvl).tier}`
  const currentTheme = (user.selectedTheme ?? 'DEFAULT').toUpperCase()

  return (
    <Paper p="xl" radius="xl" className={styles.section}>
      <Group gap="sm" mb="md">
        <Sparkles size={20} className={styles.headerIcon} />
        <Title order={3} m={0}>Кастомизация</Title>
        {!isPremium && (
          <Badge size="xs" variant="light" color="violet" leftSection={<Crown size={10} />}>
            Часть фишек только в Premium
          </Badge>
        )}
      </Group>

      <Tabs value={tab} onChange={setTab}>
        <Tabs.List>
          <Tabs.Tab value="name" leftSection={<Palette size={14} />}>
            Стиль ника
          </Tabs.Tab>
          <Tabs.Tab value="theme" leftSection={<Sparkles size={14} />}>
            Тема фона
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="name" pt="md">
          <Text size="sm" c="dimmed" mb="md">
            Базовые стили открываются по уровню, эксклюзивные — только в Premium. Выбранный стиль применится к твоему нику везде на сайте.
          </Text>

          {/* Предпросмотр выбранного стиля на собственном нике */}
          <Paper p="md" radius="md" mb="md" className={styles.previewBox}>
            <Text size="xs" c="dimmed" mb={4}>Так увидят твой ник:</Text>
            <Text size="xl" fw={800} className={`cosmic-name cosmic-name--${currentStyle}`}>
              @{user.username}
            </Text>
          </Paper>

          <SimpleGrid cols={{ base: 2, sm: 3, md: 4 }} spacing="sm">
            {COLOR_STYLES.map((style) => {
              const unlocked = isStyleUnlocked(style, lvl, isPremium)
              const isActive = currentStyle === style.id
              return (
                <UnstyledButton
                  key={style.id}
                  onClick={() => handlePickStyle(style)}
                  className={`${styles.styleCard} ${isActive ? styles.styleCardActive : ''} ${!unlocked ? styles.styleCardLocked : ''}`}
                  disabled={savingColor}
                >
                  {/* Цветной градиентный «образец» — только сам цвет, без текста сверху */}
                  <div className={styles.styleSwatch} style={{ background: style.preview }} />

                  {/* Название стиля и состояние */}
                  <Group justify="space-between" gap={4} mt={8} wrap="nowrap">
                    <Text size="xs" fw={700} truncate>
                      {style.name}
                    </Text>
                    {!unlocked && <Lock size={10} className={styles.lockIcon} />}
                    {unlocked && isActive && <Check size={12} className={styles.checkIcon} />}
                  </Group>

                  <Text size="xs" c="dimmed" mt={2} className={styles.styleHint}>
                    {!unlocked
                      ? (style.premiumOnly ? '👑 Premium' : `LVL ${style.minLevel}+`)
                      : isActive ? 'Применён' : style.description}
                  </Text>
                </UnstyledButton>
              )
            })}
          </SimpleGrid>
        </Tabs.Panel>

        <Tabs.Panel value="theme" pt="md">
          <Text size="sm" c="dimmed" mb="md">
            Тема меняет космический фон всего интерфейса. Эксклюзивные темы — для Premium.
          </Text>
          <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
            {THEMES.map((th) => {
              const unlocked = isThemeUnlocked(th, lvl, isPremium)
              const isActive = currentTheme === th.id
              return (
                <UnstyledButton
                  key={th.id}
                  onClick={() => handlePickTheme(th, unlocked)}
                  className={`${styles.themeCard} ${isActive ? styles.themeCardActive : ''} ${!unlocked ? styles.styleCardLocked : ''}`}
                  disabled={savingTheme}
                >
                  <div className={styles.themePreview} style={{ background: th.preview }}>
                    {!unlocked && (
                      <div className={styles.themeLock}>
                        <Lock size={20} />
                      </div>
                    )}
                    {isActive && unlocked && (
                      <div className={styles.themeCheck}>
                        <Check size={20} />
                      </div>
                    )}
                  </div>
                  <Group justify="space-between" gap={4} mt={6} wrap="nowrap">
                    <Text size="xs" fw={700} truncate>{th.name}</Text>
                    {th.premiumOnly && (
                      <Crown size={10} className={styles.lockIcon} />
                    )}
                  </Group>
                  {!unlocked && (
                    <Text size="xs" c="dimmed" mt={2} className={styles.styleHint}>
                      {th.premiumOnly ? '👑 Premium' : `LVL ${th.minLevel}+`}
                    </Text>
                  )}
                </UnstyledButton>
              )
            })}
          </SimpleGrid>
        </Tabs.Panel>
      </Tabs>
    </Paper>
  )
}

function getTierStyle(level: number): string {
  if (level >= 500) return 'lord'
  if (level >= 100) return 'pulsar'
  if (level >= 50) return 'supernova'
  if (level >= 25) return 'meteor'
  if (level >= 10) return 'dust'
  return 'junk'
}
