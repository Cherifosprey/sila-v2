'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ChevronDown,
  CreditCard,
  Globe,
  Handshake,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Map as MapIcon,
  Megaphone,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PlugZap,
  Search,
  ShieldCheck,
  Smartphone,
  Sun,
  Tag,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { ToastProvider, useToast } from './ui'

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }>; keywords?: string }

const GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Pilotage',
    items: [
      { href: '/admin', label: 'Tableau de bord', icon: LayoutDashboard, keywords: 'accueil kpi vue globale' },
      { href: '/admin/analytics', label: 'Analytics', icon: BarChart3, keywords: 'croissance conversion rétention' },
    ],
  },
  {
    title: 'Clients',
    items: [
      { href: '/admin/utilisateurs', label: 'Utilisateurs', icon: Users, keywords: 'comptes suspension bannir' },
      { href: '/admin/abonnements', label: 'Abonnements', icon: CreditCard, keywords: 'formules tarifs ultime standard' },
      { href: '/admin/flottes', label: 'Flottes', icon: Building2, keywords: 'entreprises véhicules pro' },
      { href: '/admin/partenaires', label: 'Partenaires Total', icon: Handshake, keywords: 'total admin stations agents invitation' },
      { href: '/admin/promotions', label: 'Promotions', icon: Tag, keywords: 'codes promo réductions' },
    ],
  },
  {
    title: 'Finance',
    items: [{ href: '/admin/finances', label: 'Finances', icon: Wallet, keywords: 'revenus transactions remboursements mobile money' }],
  },
  {
    title: 'Mobilité',
    items: [
      { href: '/admin/trafic', label: 'Trafic et données', icon: MapIcon, keywords: 'carte axes collecte anomalies' },
      { href: '/admin/geographie', label: 'Géographie', icon: Globe, keywords: 'pays villes zones conakry' },
    ],
  },
  {
    title: 'Communication',
    items: [
      { href: '/admin/notifications', label: 'Notifications', icon: Megaphone, keywords: 'envoyer push sms ciblage' },
      { href: '/admin/support', label: 'Support', icon: LifeBuoy, keywords: 'tickets signalements réclamations' },
    ],
  },
  {
    title: 'Système',
    items: [
      { href: '/admin/monitoring', label: 'Monitoring', icon: Activity, keywords: 'serveur api incidents sauvegardes' },
      { href: '/admin/integrations', label: 'Intégrations API', icon: PlugZap, keywords: 'sakitoo sms otp chapchap paiement webhook clés mode test production' },
      { href: '/admin/securite', label: 'Sécurité', icon: ShieldCheck, keywords: 'rôles permissions sessions journal 2fa' },
    ],
  },
]

const ALL_ITEMS = GROUPS.flatMap((g) => g.items)

const ALERTS = [
  { id: 1, titre: 'Pic de trafic sur l’axe Le Prince', detail: 'Niveau dense depuis 18 minutes.', temps: 'il y a 12 min' },
  { id: 2, titre: '3 paiements Orange Money en attente', detail: 'À vérifier dans Finances.', temps: 'il y a 1 h' },
  { id: 3, titre: 'Nouveau ticket prioritaire', detail: 'Paiement débité sans abonnement activé.', temps: 'il y a 2 h' },
]

function isActive(pathname: string, href: string) {
  return href === '/admin' ? pathname === '/admin' : pathname.startsWith(href)
}

export function AdminShell({ children, utilisateur }: { children: React.ReactNode; utilisateur: { nom: string; telephone: string } }) {
  return (
    <ToastProvider>
      <ShellInner utilisateur={utilisateur}>{children}</ShellInner>
    </ToastProvider>
  )
}

function ShellInner({ children, utilisateur }: { children: React.ReactNode; utilisateur: { nom: string; telephone: string } }) {
  const initiales = utilisateur.nom
    .split(/\s+/)
    .map((m) => m[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  const pathname = usePathname()
  const router = useRouter()
  const toast = useToast()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [dark, setDark] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [menu, setMenu] = useState<'notifs' | 'profil' | null>(null)
  const [readAll, setReadAll] = useState(false)

  useEffect(() => {
    setDark(localStorage.getItem('sila-admin-theme') === 'dark')
    setCollapsed(localStorage.getItem('sila-admin-collapsed') === '1')
  }, [])

  useEffect(() => {
    setMobileOpen(false)
    setMenu(null)
  }, [pathname])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
      if (e.key === 'Escape') setMenu(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const toggleDark = () => {
    setDark((d) => {
      localStorage.setItem('sila-admin-theme', d ? 'light' : 'dark')
      return !d
    })
  }
  const toggleCollapsed = () => {
    setCollapsed((c) => {
      localStorage.setItem('sila-admin-collapsed', c ? '0' : '1')
      return !c
    })
  }
  const go = useCallback(
    (href: string) => {
      setSearchOpen(false)
      router.push(href)
    },
    [router],
  )

  const current = ALL_ITEMS.find((i) => isActive(pathname, i.href))

  return (
    <div className={cn(dark && 'dark')} style={{ colorScheme: dark ? 'dark' : 'light' }}>
      <div className="flex min-h-dvh bg-background text-foreground">
        {/* Desktop sidebar */}
        <aside
          className={cn(
            'sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground transition-[width] duration-300 lg:flex',
            collapsed ? 'w-[76px]' : 'w-[264px]',
          )}
        >
          <SidebarContent collapsed={collapsed} pathname={pathname} />
        </aside>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <button type="button" aria-label="Fermer le menu" className="absolute inset-0 bg-deep/40 backdrop-blur-[2px] animate-in fade-in duration-200" onClick={() => setMobileOpen(false)} />
            <aside className="relative flex h-full w-[280px] max-w-[85vw] flex-col border-r bg-sidebar text-sidebar-foreground shadow-2xl animate-in slide-in-from-left duration-300">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Fermer le menu"
                className="absolute right-3 top-3 flex size-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted"
              >
                <X className="size-5" />
              </button>
              <SidebarContent collapsed={false} pathname={pathname} />
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur-md md:px-6">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Ouvrir le menu"
              className="flex size-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted lg:hidden"
            >
              <Menu className="size-5" />
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Agrandir la barre latérale' : 'Réduire la barre latérale'}
              className="hidden size-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted lg:flex"
            >
              {collapsed ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
            </button>
            <p className="hidden text-sm font-medium text-muted-foreground md:block">{current?.label ?? 'Administration'}</p>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="ml-auto flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border bg-card px-3 text-sm text-muted-foreground transition-colors hover:bg-muted md:max-w-sm md:flex-none md:basis-80"
            >
              <Search className="size-4 shrink-0" aria-hidden />
              <span className="truncate">Rechercher…</span>
              <kbd className="ml-auto hidden rounded-md border bg-muted px-1.5 py-0.5 text-[11px] font-medium md:inline">Ctrl K</kbd>
            </button>

            <button
              type="button"
              onClick={toggleDark}
              aria-label={dark ? 'Passer en mode clair' : 'Passer en mode sombre'}
              className="flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted"
            >
              {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenu(menu === 'notifs' ? null : 'notifs')}
                aria-label="Notifications"
                aria-expanded={menu === 'notifs'}
                className="relative flex size-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted"
              >
                <Bell className="size-5" />
                {!readAll && <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-dense ring-2 ring-background" />}
              </button>
              {menu === 'notifs' && (
                <Popover onClose={() => setMenu(null)} className="w-[min(92vw,360px)]">
                  <div className="flex items-center justify-between px-4 py-3">
                    <p className="text-sm font-semibold">Alertes</p>
                    <button
                      type="button"
                      className="text-sm font-medium text-primary"
                      onClick={() => {
                        setReadAll(true)
                        toast('Alertes marquées comme lues')
                      }}
                    >
                      Tout marquer lu
                    </button>
                  </div>
                  <ul className="divide-y border-t">
                    {ALERTS.map((a) => (
                      <li key={a.id} className="flex gap-3 px-4 py-3">
                        <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', readAll ? 'bg-input' : 'bg-primary')} aria-hidden />
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{a.titre}</p>
                          <p className="text-sm text-muted-foreground">{a.detail}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{a.temps}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Popover>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenu(menu === 'profil' ? null : 'profil')}
                aria-label="Profil administrateur"
                aria-expanded={menu === 'profil'}
                className="flex min-h-10 items-center gap-2 rounded-xl pl-1 pr-1 hover:bg-muted md:pr-2"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{initiales || 'SA'}</span>
                <ChevronDown className="hidden size-4 text-muted-foreground md:block" aria-hidden />
              </button>
              {menu === 'profil' && (
                <Popover onClose={() => setMenu(null)} className="w-[min(92vw,260px)]">
                  <div className="px-4 py-3">
                    <p className="text-sm font-semibold">{utilisateur.nom}</p>
                    <p className="text-sm text-muted-foreground">{utilisateur.telephone}</p>
                  </div>
                  <div className="border-t p-1.5">
                    <MenuLink onClick={() => go('/admin/securite')} icon={ShieldCheck} label="Sécurité et accès" />
                    <MenuLink onClick={() => go('/')} icon={Smartphone} label="Ouvrir l’app Sila" />
                    <MenuLink
                      onClick={async () => {
                        await fetch('/api/auth/deconnexion', { method: 'POST' })
                        await fetch('/api/portail/deconnexion', { method: 'POST' }).catch(() => {})
                        router.push('/connexion-admin')
                      }}
                      icon={LogOut}
                      label="Se déconnecter"
                    />
                  </div>
                </Popover>
              )}
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 md:px-8 md:py-8">
            {children}
          </main>
        </div>
      </div>

      {searchOpen && <CommandPalette onClose={() => setSearchOpen(false)} onGo={go} />}
    </div>
  )
}

function SidebarContent({ collapsed, pathname }: { collapsed: boolean; pathname: string }) {
  return (
    <>
      <div className={cn('flex h-14 shrink-0 items-center gap-3 border-b px-5', collapsed && 'justify-center px-0')}>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">S</span>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <p className="text-sm font-semibold">Sila Admin</p>
            <p className="text-xs text-muted-foreground">Centre de commandement</p>
          </div>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Administration">
        {GROUPS.map((g) => (
          <div key={g.title} className="mb-4">
            {collapsed ? <div className="mx-3 mb-2 h-px bg-border" /> : <p className="mb-1.5 px-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">{g.title}</p>}
            <ul className="flex flex-col gap-0.5">
              {g.items.map((item) => {
                const active = isActive(pathname, item.href)
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        'flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors',
                        collapsed && 'justify-center px-0',
                        active ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      <item.icon className="size-[18px] shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                      {collapsed && <span className="sr-only">{item.label}</span>}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>
    </>
  )
}

function Popover({ children, onClose, className }: { children: React.ReactNode; onClose: () => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    const t = setTimeout(() => document.addEventListener('mousedown', onDown), 0)
    return () => {
      clearTimeout(t)
      document.removeEventListener('mousedown', onDown)
    }
  }, [onClose])
  return (
    <div ref={ref} className={cn('absolute right-0 top-12 z-40 overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-xl animate-in fade-in zoom-in-95 duration-150', className)}>
      {children}
    </div>
  )
}

function MenuLink({ icon: Icon, label, onClick }: { icon: React.ComponentType<{ className?: string }>; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-sm hover:bg-muted">
      <Icon className="size-4 text-muted-foreground" />
      {label}
    </button>
  )
}

function CommandPalette({ onClose, onGo }: { onClose: () => void; onGo: (href: string) => void }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const results = ALL_ITEMS.filter((i) => !q || `${i.label} ${i.keywords ?? ''}`.toLowerCase().includes(q))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[65] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Recherche globale">
      <button type="button" aria-label="Fermer la recherche" className="absolute inset-0 bg-deep/40 backdrop-blur-[2px] animate-in fade-in duration-150" onClick={onClose} />
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center gap-3 border-b px-4">
          <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && results[0] && onGo(results[0].href)}
            placeholder="Aller à : utilisateurs, finances, trafic…"
            aria-label="Rechercher une page"
            className="min-h-14 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">Aucun résultat pour « {query} »</li>}
          {results.map((r) => (
            <li key={r.href}>
              <button type="button" onClick={() => onGo(r.href)} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm hover:bg-muted">
                <r.icon className="size-4 text-muted-foreground" />
                {r.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
