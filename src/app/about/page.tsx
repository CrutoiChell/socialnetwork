'use client'

import {
  Container, Stack, Paper, Title, Text, SimpleGrid, ThemeIcon, Group, Badge, Anchor,
} from '@mantine/core'
import {
  Sparkles, Users, MessageCircle, Crown, Rocket, ShieldCheck, Heart, Globe2, Lock, TrendingUp,
} from 'lucide-react'
import Link from 'next/link'
import styles from './page.module.scss'

const FEATURES = [
  {
    icon: MessageCircle,
    title: 'Реальный чат',
    text: 'Личные диалоги с друзьями и общий космический чат для всех — мгновенно, через WebSocket.',
    color: { from: 'cyan', to: 'blue', deg: 45 } as const,
  },
  {
    icon: Users,
    title: 'Друзья и подписки',
    text: 'Подписывайтесь на интересных людей, добавляйте друзей и стройте свою орбиту общения.',
    color: { from: 'grape', to: 'pink', deg: 45 } as const,
  },
  {
    icon: Sparkles,
    title: 'Геймификация',
    text: 'Уровни, опыт и тиры — от Космического мусора до Звёздного лорда. Получай XP за активность.',
    color: { from: 'yellow', to: 'orange', deg: 45 } as const,
  },
  {
    icon: Crown,
    title: 'Premium-возможности',
    text: 'Эксклюзивные стили ника, темы фона, GIF-аватары, бусты постов и приоритет в ленте.',
    color: { from: 'violet', to: 'pink', deg: 45 } as const,
  },
  {
    icon: Rocket,
    title: 'Бусты постов',
    text: 'Поднимай свои публикации в самый верх общей ленты. Premium-подписчикам — 3 токена в неделю.',
    color: { from: 'teal', to: 'cyan', deg: 45 } as const,
  },
  {
    icon: ShieldCheck,
    title: 'Безопасность',
    text: 'Авторизация через GitHub, Yandex и Google. Безопасная оплата через ЮKassa.',
    color: { from: 'indigo', to: 'blue', deg: 45 } as const,
  },
] as const

const PRINCIPLES = [
  {
    icon: Lock,
    title: 'Приватность прежде всего',
    text: 'Мы собираем только то, что действительно нужно для работы сервиса, и никогда не продаём ваши данные рекламодателям.',
  },
  {
    icon: Users,
    title: 'Настоящее общение',
    text: 'Никаких манипулятивных алгоритмов и навязчивой рекламы — в приоритете живые разговоры с друзьями и сообществом.',
  },
  {
    icon: ShieldCheck,
    title: 'Безопасная атмосфера',
    text: 'Команда модерации следит за порядком и быстро реагирует на жалобы, чтобы общение оставалось комфортным для всех.',
  },
  {
    icon: TrendingUp,
    title: 'Развитие вместе с вами',
    text: 'Мы регулярно выпускаем новые функции и опираемся на обратную связь сообщества — Стелар растёт благодаря своим пользователям.',
  },
] as const

export default function AboutPage() {
  return (
    <div className={styles.page}>
      <Container size="lg" py="xl">
        <Stack gap="xl">
          {/* HERO */}
          <Paper p="xl" radius="xl" className={styles.hero}>
            <div className={styles.heroGrid} aria-hidden />
            <Stack gap="md" align="center" ta="center" pos="relative">
              <Badge size="lg" variant="light" color="cyan" leftSection={<Globe2 size={12} />}>
                Космическая социальная сеть
              </Badge>
              <Title order={1} className={styles.title}>
                Стелар
              </Title>
              <Text c="dimmed" size="md" maw={620}>
                Социальная сеть нового поколения для тех, кто любит общаться, делиться идеями и расти.
                Найди своих, прокачай профиль и стань Звёздным лордом.
              </Text>
            </Stack>
          </Paper>

          {/* MISSION */}
          <Paper p="xl" radius="xl" className={styles.section}>
            <Group gap="sm" mb="md">
              <Heart size={20} className={styles.sectionIcon} />
              <Title order={3} m={0}>Наша миссия</Title>
            </Group>
            <Text c="dimmed">
              Мы создаём место, где люди свободно выражают себя, находят единомышленников и получают
              удовольствие от общения. Без агрессивной рекламы, без алгоритмов, которые навязывают
              контент. Только вы, ваши друзья и космос идей.
            </Text>
          </Paper>

          {/* FEATURES */}
          <div>
            <Group gap="sm" mb="lg">
              <Sparkles size={20} className={styles.sectionIcon} />
              <Title order={3} m={0}>Возможности</Title>
            </Group>
            <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="md">
              {FEATURES.map(({ icon: Icon, title, text, color }) => (
                <Paper key={title} p="lg" radius="xl" className={styles.featureCard}>
                  <ThemeIcon size={44} radius="xl" variant="gradient" gradient={color}>
                    <Icon size={22} />
                  </ThemeIcon>
                  <Text fw={700} mt="md" mb={4}>{title}</Text>
                  <Text size="sm" c="dimmed">{text}</Text>
                </Paper>
              ))}
            </SimpleGrid>
          </div>

          {/* PRINCIPLES */}
          <div>
            <Group gap="sm" mb="lg">
              <ShieldCheck size={20} className={styles.sectionIcon} />
              <Title order={3} m={0}>Наши принципы</Title>
            </Group>
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              {PRINCIPLES.map(({ icon: Icon, title, text }) => (
                <Paper key={title} p="lg" radius="xl" className={styles.featureCard}>
                  <Group gap="sm" align="flex-start" wrap="nowrap">
                    <ThemeIcon size={40} radius="xl" variant="light" color="cyan">
                      <Icon size={20} />
                    </ThemeIcon>
                    <div>
                      <Text fw={700} mb={4}>{title}</Text>
                      <Text size="sm" c="dimmed">{text}</Text>
                    </div>
                  </Group>
                </Paper>
              ))}
            </SimpleGrid>
          </div>

          {/* CONTACT / LINKS */}
          <Paper p="xl" radius="xl" className={styles.section}>
            <Title order={3} mb="md">Связаться с нами</Title>
            <Stack gap="xs">
              <Text size="sm">
                Поддержка: <Anchor href="mailto:support@stelar.local">support@stelar.local</Anchor>
              </Text>
              <Text size="sm">
                Партнёры:{' '}
                <Anchor component={Link} href="/partners">
                  страница партнёров
                </Anchor>
              </Text>
              <Text size="sm">
                Документы:{' '}
                <Anchor component={Link} href="/policy">Политика конфиденциальности</Anchor>
                {' · '}
                <Anchor component={Link} href="/terms">Условия использования</Anchor>
              </Text>
            </Stack>
          </Paper>
        </Stack>
      </Container>
    </div>
  )
}
