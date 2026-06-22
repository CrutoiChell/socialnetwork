# socialnetworkfrontend — Стелар Frontend

Фронтенд космической социальной сети **Стелар** на Next.js 16 + React 19 + Mantine.

Стек:
- **Next.js 16** + TypeScript + React 19
- **Mantine 9** (UI-кит)
- **Redux Toolkit Query** для кеша API
- **Socket.io-client** для realtime-чата
- **Sass** для стилей (Liquid Glass)
- **lucide-react** для иконок

## Быстрый старт (локально)

```bash
git clone https://github.com/CrutoiChell/socialnetworkfrontend.git
cd socialnetworkfrontend

# 1. Установить зависимости
npm install

# 2. Скопировать шаблон env
cp .env.example .env.local
# Отредактируй .env.local — укажи URL бэкенда

# 3. Запустить в dev-режиме
npm run dev
```

Откроется на `http://localhost:3000`.

> Важно: бэкенд должен быть запущен и доступен по `NEXT_PUBLIC_API_URL`.

## Запуск через Docker

```bash
docker build -t stelar-frontend \
  --build-arg NEXT_PUBLIC_API_URL=https://your-backend.example.com \
  --build-arg NEXT_PUBLIC_WS_URL=https://your-backend.example.com \
  .

docker run -p 3000:3000 stelar-frontend
```

## Production-деплой

### Vercel (рекомендуется)

1. Подключи репозиторий к Vercel.
2. В настройках проекта добавь Environment Variables:
   - `NEXT_PUBLIC_API_URL` — URL бэкенда
   - `NEXT_PUBLIC_WS_URL` — URL WebSocket (обычно тот же)
3. Vercel автоматически выполнит `npm run build` и задеплоит.

### Netlify / Cloudflare Pages

Рабочий конфиг для статики:
- Build command: `npm run build`
- Output directory: `.next`
- Environment Variables: те же, что выше

### Self-hosted (VPS, Docker, Railway, Render, Fly.io)

Используй приложенный `Dockerfile`. Передай build args:

```bash
docker build \
  --build-arg NEXT_PUBLIC_API_URL=https://api.yourdomain.com \
  --build-arg NEXT_PUBLIC_WS_URL=https://api.yourdomain.com \
  -t stelar-frontend .
```

Рекомендуется поставить Nginx/Caddy как обратный прокси с HTTPS.

## Переменные окружения

| Переменная             | Описание                                       |
| ---------------------- | ---------------------------------------------- |
| `NEXT_PUBLIC_API_URL`  | URL REST API бэкенда (без `/` в конце)         |
| `NEXT_PUBLIC_WS_URL`   | URL WebSocket-сервера (обычно тот же, что API) |

## Структура проекта

```
src/
├── app/                 # Next.js App Router
│   ├── auth/           # Логин/регистрация + OAuth
│   ├── feed/           # Лента (грид с медиа, опросы, лайки)
│   ├── posts/          # Создание и детальный просмотр поста
│   ├── chat/           # Личные и глобальный чат
│   ├── profile/        # Профиль с XP, кастомизацией, вкладками
│   ├── premium/        # Premium-страница с ЮKassa
│   ├── admin/          # Панель админа (создание рекламы, модерация)
│   ├── bookmarks/      # Закладки
│   ├── notifications/  # Уведомления
│   ├── search/         # Поиск пользователей + Discover
│   ├── users/[id]/     # Чужой профиль
│   └── about/          # О проекте
├── components/
│   ├── Navbar/                # Сайдбар + мобильный bottom nav
│   ├── PostCard/              # Карточка поста (Liquid Glass)
│   ├── Poll/                  # Виджет опросов
│   ├── UserLevelBadge/        # Уровень + XP-прогресс
│   ├── PremiumCustomization/  # Стили ника и темы фона
│   ├── ThemeApplier/          # Применение Premium-темы
│   ├── LoadingScreen/         # Стартовый экран
│   ├── OrbitalSystem/         # Орбитальная схема на главной
│   ├── Stars/                 # Звёздный фон
│   └── route-skeletons/       # Скелетоны загрузки
├── contexts/
│   └── AuthContext.tsx        # JWT + user state
├── store/
│   ├── api.ts                 # RTK Query — все эндпоинты
│   ├── store.ts               # Redux store
│   └── StoreProvider.tsx
├── lib/
│   ├── socket.ts              # Singleton-сокет
│   ├── cosmic-rank.ts         # Уровни, тиры, стили ника
│   └── mediaUrl.ts            # Хелпер для абсолютных URL
├── data/
│   └── planets.ts             # Орбитальная карта
└── styles/
    └── cosmic.scss            # SCSS-миксины

src/app/globals.scss            # Глобальные дизайн-токены
```

## Дизайн

Используется **Cosmic Liquid Glass** — единый стиль интерфейса:
- Космический радиальный фон (с возможностью смены на Premium-темы Nebula/Supernova)
- Полупрозрачные стеклянные поверхности с `backdrop-filter: blur(20px) saturate(180%)`
- Неоновая палитра: cyan `#00f0ff`, purple `#9d4edd`, blue `#3b82f6`
- Анимации `cubic-bezier(0.25, 0.8, 0.25, 1)` для интерактивности

## Скрипты

```bash
npm run dev    # dev-сервер с Turbopack
npm run build  # production-сборка
npm run start  # запуск собранной версии
npm run lint   # ESLint
```

## Лицензия

MIT
