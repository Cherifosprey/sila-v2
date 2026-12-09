'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { ChartColumn, House, Map, Route, User } from 'lucide-react'
import { cn } from '@/lib/utils'

const TABS = [
  { href: '/', label: 'Accueil', icon: House, match: (p: string) => p === '/' || p.startsWith('/services') || p.startsWith('/infos') },
  { href: '/traffic', label: 'Traffic', icon: Map, match: (p: string) => p.startsWith('/traffic') },
  { href: '/axes', label: 'Axes', icon: Route, match: (p: string) => p.startsWith('/axes') || p.startsWith('/previsions') },
  { href: '/statistiques', label: 'Statistiques', icon: ChartColumn, match: (p: string) => p.startsWith('/statistiques') },
  {
    href: '/profil',
    label: 'Profil',
    icon: User,
    match: (p: string) => ['/profil', '/abonnements', '/vehicules', '/notifications', '/parametres'].some((r) => p.startsWith(r)),
  },
]

const HIDDEN = ['/services/itineraire', '/onboarding', '/design-system', '/admin', '/portail', '/total', '/agent']

export function BottomNav() {
  const pathname = usePathname()
  const router = useRouter()
  const [pending, setPending] = useState<string | null>(null)

  useEffect(() => {
    setPending(null)
  }, [pathname])

  useEffect(() => {
    TABS.forEach((t) => router.prefetch(t.href))
  }, [router])

  if (HIDDEN.some((h) => pathname.startsWith(h))) return null

  const current = pending ?? pathname

  return (
    <nav aria-label="Navigation principale" className="pb-safe fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md px-3">
      <ul className="glass flex items-stretch justify-between rounded-[28px] px-2 py-1.5 shadow-soft">
        {TABS.map(({ href, label, icon: Icon, match }) => {
          const active = match(current)
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={match(pathname) ? 'page' : undefined}
                onPointerDown={() => setPending(href)}
                onClick={() => setPending(href)}
                className={cn(
                  'flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold transition-transform duration-100 active:scale-90',
                  active ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                <span className={cn('flex h-7 w-12 items-center justify-center rounded-full', active && 'bg-accent')}>
                  <Icon className="size-5" strokeWidth={active ? 2.4 : 1.8} aria-hidden />
                </span>
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
