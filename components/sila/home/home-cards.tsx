'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Car, ChevronRight, Crown, Fuel, BedDouble, Cross, TreePalm, Wrench, Route, ShoppingBag } from 'lucide-react'
import { SectionTitle, TrafficBadge } from '@/components/sila/primitives'
import { SilaMap } from '@/components/sila/map/sila-map'
import { corridor } from '@/lib/sila-network'

import { JeBougeCard } from '@/components/sila/je-bouge-card'
import { useSila } from '@/components/sila/sila-provider'

const HOME_ROUTE = corridor(['202', '203', '204', '205', '206', '207', '208', '209', '210', '211', '501', '503'], { depart: 'Kagbelen', arrivee: 'Kaloum' })

export function UniverseCards() {
  return (
    <div className="grid grid-cols-2 gap-3 px-4">
      <Link href="/traffic" className="group relative isolate flex min-h-44 flex-col justify-between overflow-hidden rounded-3xl bg-card shadow-lift transition active:scale-[0.98]">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
          <SilaMap
            center={HOME_ROUTE.path[5]}
            interactive={false}
            fitTo={HOME_ROUTE.path}
            lines={HOME_ROUTE.segments.map((s) => ({ path: s.trace, etat: s.etat, weight: 4 }))}
          />
        </div>
        <span className="m-3 flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft">
          <Car className="size-5" aria-hidden />
        </span>
        <div className="m-2 flex items-center justify-between gap-2 rounded-2xl bg-primary py-2 pl-3 pr-2 text-primary-foreground">
          <div className="min-w-0">
            <h2 className="text-lg font-bold leading-tight">Traffic</h2>
            <p className="truncate text-xs text-primary-foreground/85">En direct</p>
          </div>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-foreground text-primary">
            <ChevronRight className="size-4" aria-hidden />
          </span>
        </div>
      </Link>
      <Link href="/axes" className="glass group relative flex min-h-44 flex-col justify-between overflow-hidden rounded-3xl p-4 shadow-soft transition active:scale-[0.98]">
        <Route className="size-8 text-primary" aria-hidden />
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold leading-tight">Axes de circulation</h2>
          <p className="pr-8 text-sm leading-snug text-muted-foreground">La liste des axes, leur état en direct</p>
        </div>
        <span className="absolute bottom-4 right-4 flex size-9 items-center justify-center rounded-full bg-card text-foreground shadow-soft">
          <ChevronRight className="size-5" aria-hidden />
        </span>
      </Link>
    </div>
  )
}

export function RouteCard() {
  const axe = HOME_ROUTE
  return (
    <Link
      href={`/traffic/itineraire?from=${axe.depart}&to=${axe.arrivee}`}
      className="mx-4 flex items-center gap-3 rounded-3xl bg-card p-3 shadow-soft transition active:scale-[0.99]"
    >
      <div className="pointer-events-none relative h-24 w-28 shrink-0 overflow-hidden rounded-2xl" aria-hidden>
        <SilaMap center={axe.path[5]} interactive={false} fitTo={axe.path} lines={axe.segments.map((s) => ({ path: s.trace, etat: s.etat, weight: 4 }))} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate text-base font-bold">
          {axe.depart} <ArrowRight className="size-4 shrink-0" aria-hidden /> {axe.arrivee}
        </p>
        <p className="text-sm text-muted-foreground">
          {axe.duree} min · {axe.distance.toLocaleString('fr-FR')} km
        </p>
        <TrafficBadge etat={axe.etat} className="mt-2" />
      </div>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <ArrowRight className="size-5" aria-hidden />
        <span className="sr-only">Voir l&apos;itinéraire</span>
      </span>
    </Link>
  )
}

const SERVICES = [
  { href: '/services/boutique', label: 'Boutique Total', icon: ShoppingBag, tone: 'text-dense' },
  { href: '/services/stations', label: 'Stations', icon: Fuel, tone: 'text-primary' },
  { href: '/services/hotels', label: 'Hôtels', icon: BedDouble, tone: 'text-primary' },
  { href: '/services/pharmacies', label: 'Pharmacies', icon: Cross, tone: 'text-dense' },
  { href: '/services/tourisme', label: 'Tourisme', icon: TreePalm, tone: 'text-fluide' },
  { href: '/services/pieces', label: 'Pièces détachées', icon: Wrench, tone: 'text-deep dark:text-foreground' },
]

export function ServicesRow() {
  return (
    <section className="flex flex-col gap-3">
      <SectionTitle title="Services à proximité" href="/services" className="px-4" />
      <ul className="no-scrollbar flex gap-2.5 overflow-x-auto px-4 pb-1">
        <li className="shrink-0">
          <Link
            href="/services/boutique"
            className="relative isolate flex h-24 w-[84px] flex-col items-center justify-end overflow-hidden rounded-2xl px-1 pb-2 text-center shadow-soft transition active:scale-95"
          >
            <Image src="/images/total-logo-bois.jpg" alt="" fill sizes="84px" className="-z-10 object-cover" />
            <span className="absolute inset-0 -z-10 bg-gradient-to-t from-deep/85 via-deep/20 to-transparent" aria-hidden />
            <span className="text-xs font-semibold leading-tight text-deep-foreground">Boutique Total</span>
          </Link>
        </li>
        {SERVICES.filter((s) => s.href !== '/services/boutique').map(({ href, label, icon: Icon, tone }) => (
          <li key={href} className="shrink-0">
            <Link href={href} className="flex h-24 w-[84px] flex-col items-center justify-center gap-2 rounded-2xl bg-card px-1 text-center shadow-soft transition active:scale-95">
              <Icon className={`size-7 ${tone}`} aria-hidden />
              <span className="text-xs font-semibold leading-tight">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function PremiumBanner() {
  const { plan } = useSila()
  const actif = plan === 'ultime'
  return (
    <Link href="/abonnements" className="relative mx-4 flex items-center gap-4 overflow-hidden rounded-3xl bg-deep p-4 text-deep-foreground transition active:scale-[0.99]">
      <div className="absolute -right-10 -top-6 h-40 w-40 rotate-12 rounded-[40px] bg-primary/50" aria-hidden />
      <span className="relative flex size-14 shrink-0 items-center justify-center rounded-2xl bg-deep-foreground/10">
        <Crown className="size-7 text-gold" aria-hidden />
      </span>
      <div className="relative min-w-0 flex-1">
        <p className="text-lg font-bold">Sila Ultime</p>
        <p className="text-sm leading-snug text-deep-foreground/80">
          {actif ? 'Votre abonnement est actif jusqu’au 12 mars 2027' : 'Statistiques, analyses carburant et itinéraires malins'}
        </p>
      </div>
      <span className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-primary">
        <ArrowRight className="size-5" aria-hidden />
      </span>
    </Link>
  )
}

export function VehiculeStrip() {
  const { vehicules, activeVehiculeId } = useSila()
  const v = vehicules.find((x) => x.id === activeVehiculeId) ?? vehicules[0]
  if (!v) return null
  return (
    <Link href="/vehicules" className="mx-4 flex items-center gap-3 rounded-3xl bg-card p-3 shadow-soft">
      <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-surface">
        {v.image ? <Image src={v.image} alt="" fill sizes="80px" className="object-cover" /> : <Car className="m-auto mt-4 size-6 text-primary" aria-hidden />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-muted-foreground">Mon véhicule</span>
        <span className="block truncate font-semibold">
          {v.marque} {v.modele} {v.annee}
        </span>
      </span>
      <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
    </Link>
  )
}

export function HomeJeBouge() {
  return (
    <div className="px-4">
      <JeBougeCard />
    </div>
  )
}
