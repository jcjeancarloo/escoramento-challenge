import { Analytics } from '@vercel/analytics/next'
import { Lexend, Geist_Mono } from 'next/font/google'
import Head from 'next/head'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import { DemoStoreProvider } from '@/components/demo-store'
import { QueryProvider } from '@/components/providers/query-provider'

const lexend = Lexend({ subsets: ['latin'], variable: '--font-lexend' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'Escora — Gestão de solicitações',
  description: 'Crie, acompanhe e administre solicitações de locação de escoramento.',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#151619',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR" className="bg-background" data-scroll-behavior="smooth">
      <Head>
        <script
          id="theme-init"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `(() => {
              try {
                const theme = localStorage.getItem('escora-theme') || 'dark'
                const root = document.documentElement
                root.dataset.theme = theme
                root.classList.toggle('theme-light', theme === 'light')
              } catch {}
            })()`,
          }}
        />
      </Head>
      <body className={`${lexend.variable} ${geistMono.variable} antialiased font-sans`}>
        <DemoStoreProvider>
          <QueryProvider>{children}</QueryProvider>
        </DemoStoreProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
