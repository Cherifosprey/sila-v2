'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Bell, Mic, Search, User } from 'lucide-react'
import { InfosHeroCard } from '@/components/sila/infos/infos-hero-card'
import { SilaLogo } from '@/components/sila/primitives'
import { useSila } from '@/components/sila/sila-provider'

export function HomeHero() {
  const { prenom } = useSila()
  const router = useRouter()
  const [query, setQuery] = useState('')

  return (
    <section className="relative isolate">
      <div className="absolute inset-x-0 top-0 -z-10 h-[540px] overflow-hidden">
        <Image src="/images/conakry-hero.webp" alt="" fill priority sizes="448px" className="object-cover object-[70%_center]" />
        <div className="absolute inset-0 bg-gradient-to-b from-primary/85 via-primary/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent" />
      </div>

      <div className="pt-safe flex items-start justify-between gap-3 px-5 pt-4">
        <SilaLogo className="logo-in" />
        <div className="flex items-center gap-2.5">
          <Link href="/notifications" aria-label="Notifications, 2 non lues" className="glass-dark relative flex size-12 items-center justify-center rounded-full text-deep-foreground transition active:scale-95">
            <Bell className="size-5" />
            <span className="absolute right-2.5 top-2.5 size-2.5 rounded-full bg-dense ring-2 ring-primary" />
          </Link>
          <Link href="/profil" aria-label="Mon profil" className="glass-dark flex size-12 items-center justify-center rounded-full text-deep-foreground transition active:scale-95">
            <User className="size-5" />
          </Link>
        </div>
      </div>

      <InfosHeroCard />

      <div className="rise px-5 pb-6 pt-8">
        <h1 className="text-[40px] font-extrabold leading-[1.05] text-deep-foreground text-balance drop-shadow-sm">
          Bonjour
          <br />
          {prenom}
        </h1>
        <p className="mt-2 text-lg text-deep-foreground/90 drop-shadow-sm">Où allez-vous aujourd&apos;hui ?</p>
      </div>

      <form
        role="search"
        className="px-4"
        onSubmit={(e) => {
          e.preventDefault()
          router.push(`/traffic/itineraire${query ? `?to=${encodeURIComponent(query)}` : ''}`)
        }}
      >
        <label className="glass flex min-h-15 items-center gap-3 rounded-full px-5 shadow-soft">
          <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="sr-only">Rechercher un lieu ou un itinéraire</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un lieu, un itinéraire…"
            className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
          />
          <button type="button" aria-label="Recherche vocale" className="-mr-2 flex size-11 items-center justify-center rounded-full text-muted-foreground">
            <Mic className="size-5" />
          </button>
        </label>
      </form>
    </section>
  )
}
