import './globals.css'
import type { Metadata, Viewport } from 'next'
import { Pwa } from '@/components/Pwa'

export const metadata: Metadata = {
  title: { default: 'Raj Drives | Rent a car', template: '%s | Raj Drives' },
  description: 'Pick your route, pick your car, and we will call you to confirm.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg', apple: '/icon-180.png' },
  appleWebApp: { capable: true, title: 'Raj Drives', statusBarStyle: 'black' },
}
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#0e0e10' }], width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{sessionStorage.getItem('raj-drives-splash')&&document.documentElement.classList.add('seen')}catch(e){}` }} />
      </head>
      <body>
        <Pwa />
        {children}
      </body>
    </html>
  )
}
