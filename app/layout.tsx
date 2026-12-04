import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { SilaProvider } from '@/components/sila/sila-provider'
import { BottomNav } from '@/components/sila/bottom-nav'
import { AppFrame } from '@/components/sila/app-frame'
import { CollecteRunner } from '@/components/sila/collecte-runner'
import { ServiceWorkerRegister } from '@/components/sila/service-worker-register'
import { NativeRuntime } from '@/components/native/native-runtime'
import './globals.css'

export const metadata: Metadata = {
  title: 'Sila — La mobilité pour l’Afrique',
  description: 'Traffic en temps réel, axes de circulation, services à proximité et gestion de flottes. Conakry, Kinshasa, Abidjan, Dakar.',
  generator: 'v0.app',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'Sila', statusBarStyle: 'black-translucent' },
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0066FF' },
    { media: '(prefers-color-scheme: dark)', color: '#0B0B0F' },
  ],
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className="bg-background" suppressHydrationWarning>
      <body className="antialiased">
        <SilaProvider>
          <AppFrame>{children}</AppFrame>
          <BottomNav />
          <CollecteRunner />
          <ServiceWorkerRegister />
          <NativeRuntime />
        </SilaProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
