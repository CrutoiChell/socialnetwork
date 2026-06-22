import type { Metadata } from 'next'
import { Orbitron } from 'next/font/google'
import { MantineProvider } from '@mantine/core'
import { MantineColorSchemeScript } from '@/components/MantineColorSchemeScript'
import { Notifications } from '@mantine/notifications'
import { ModalsProvider } from '@mantine/modals'
import { Stars } from '@/components/Stars/Stars'
import { Navbar } from '@/components/Navbar/Navbar'
import { AuthProvider } from '@/contexts/AuthContext'
import { StoreProvider } from '@/store/StoreProvider'
import { ThemeApplier } from '@/components/ThemeApplier/ThemeApplier'
import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import '@mantine/dates/styles.css'
import '@mantine/carousel/styles.css'
import '@mantine/code-highlight/styles.css'
import '@mantine/tiptap/styles.css'
import '@mantine/dropzone/styles.css'
import '@mantine/spotlight/styles.css'
import '@mantine/nprogress/styles.css'
import './globals.scss'

const orbitron = Orbitron({
  subsets: ['latin'],
  variable: '--font-orbitron',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Стелар — Космическая социальная сеть',
  description: 'Стелар — социальная сеть нового поколения. Общайся, делись, прокачивайся.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ru" className={orbitron.variable} suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        <MantineColorSchemeScript />
      </head>
      <body>
        <MantineProvider defaultColorScheme="dark">
          <StoreProvider>
            <ModalsProvider>
              <Notifications position="top-right" />
              <AuthProvider>
                <ThemeApplier />
                <Stars />
                <Navbar />
                <main>{children}</main>
              </AuthProvider>
            </ModalsProvider>
          </StoreProvider>
        </MantineProvider>
      </body>
    </html>
  )
}
