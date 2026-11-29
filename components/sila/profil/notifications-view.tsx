'use client'

import { useState } from 'react'
import { Bell, BellOff, CarFront, CreditCard, MapPin, Route, Truck, User } from 'lucide-react'
import { Chip, EmptyState, PageHeader } from '@/components/sila/primitives'
import { NOTIFICATIONS, type Notif } from '@/lib/sila-data'
import { cn } from '@/lib/utils'

const ICONS: Record<Notif['categorie'], React.ElementType> = {
  Traffic: CarFront,
  Axes: Route,
  Compte: User,
  Abonnement: CreditCard,
  Flottes: Truck,
  Services: MapPin,
  Promotion: Bell,
}

export function NotificationsView() {
  const [items, setItems] = useState(NOTIFICATIONS)
  const [filter, setFilter] = useState<Notif['categorie'] | null>(null)
  const cats = Array.from(new Set(NOTIFICATIONS.map((n) => n.categorie)))
  const list = filter ? items.filter((n) => n.categorie === filter) : items
  const unread = items.filter((n) => !n.lu).length

  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader
        title="Notifications"
        subtitle={unread ? `${unread} non lue${unread > 1 ? 's' : ''}` : 'Tout est à jour'}
        back="/"
        action={
          unread > 0 && (
            <button type="button" onClick={() => setItems(items.map((n) => ({ ...n, lu: true })))} className="min-h-11 px-2 text-sm font-semibold text-primary">
              Tout lire
            </button>
          )
        }
      />

      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4" role="group" aria-label="Filtrer">
        <Chip active={filter === null} onClick={() => setFilter(null)}>Toutes</Chip>
        {cats.map((c) => (
          <Chip key={c} active={filter === c} onClick={() => setFilter(c)}>{c}</Chip>
        ))}
      </div>

      <ul className="flex flex-col gap-2.5 px-4">
        {list.length === 0 && (
          <li><EmptyState icon={<BellOff className="size-6" />} title="Aucune notification" message="Rien de nouveau dans cette catégorie." /></li>
        )}
        {list.map((n) => {
          const Icon = ICONS[n.categorie]
          return (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => setItems(items.map((x) => (x.id === n.id ? { ...x, lu: true } : x)))}
                className={cn('flex w-full gap-3 rounded-3xl p-4 text-left shadow-soft transition active:scale-[0.99]', n.lu ? 'bg-card' : 'bg-accent')}
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-card text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-bold">{n.titre}</span>
                    {!n.lu && <span className="size-2.5 shrink-0 rounded-full bg-primary" aria-label="Non lue" />}
                  </span>
                  <span className="block text-sm leading-relaxed text-muted-foreground">{n.message}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{n.categorie} · {n.temps}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
