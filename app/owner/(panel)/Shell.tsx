'use client'
import { CarFront, ChartColumn, Inbox, Settings } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Logo } from '@/components/Logo'
import { InstallButton } from '@/components/Pwa'

const TABS = [['/owner', Inbox, 'Requests'], ['/owner/dashboard', ChartColumn, 'Dashboard'], ['/owner/cars', CarFront, 'Cars'], ['/owner/settings', Settings, 'Settings']] as const

export function OwnerShell({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  return (
    <>
      <header className="top"><Link href="/owner"><Logo /></Link><InstallButton /></header>
      <nav className="tabs">
        {TABS.map(([href, Icon, label]) => {
          const on = href === '/owner' ? path === href || path.startsWith('/owner/requests') : path.startsWith(href)
          return <Link key={href} href={href} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}><Icon size={22} aria-hidden />{label}</Link>
        })}
      </nav>
      <main className="page stack">{children}</main>
    </>
  )
}
