'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import useSWR from 'swr'
import { Check, ChevronRight, Clock, Droplet, Fuel, LocateFixed, MapPin, Navigation, Route, Settings, ShieldCheck } from 'lucide-react'
import { SilaMap } from '@/components/sila/map/sila-map'
import { Chip, DemoBadge, EmptyState } from '@/components/sila/primitives'
import { PhotoHero } from '@/components/sila/services/service-parts'
import { TotalEnergiesMark } from '@/components/sila/services/total-mark'
import { STATIONS } from '@/lib/sila-data'
import { useLivePosition } from '@/components/sila/map/use-live-position'

const FILTERS = [
  { id: 'proches', label: 'Autour de moi', icon: MapPin },
  { id: 'toutes', label: 'Toutes les stations', icon: Fuel },
  { id: 'trajet', label: 'Sur mon trajet', icon: Route },
] as const

const BENEFITS = [
  { icon: ShieldCheck, title: 'Protège', sub: 'le moteur' },
  { icon: Settings, title: 'Améliore', sub: 'les performances' },
  { icon: Clock, title: 'Prolonge', sub: 'sa durée de vie' },
]

export function StationsView() {
  const { position } = useLivePosition()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('proches')
  const [recenter, setRecenter] = useState(0)
  const { data: live } = useSWR<Record<string, { essence: boolean; gasoil: boolean; majLe: string }>>(
    '/api/stations/disponibilite',
    (u: string) => fetch(u).then((r) => (r.ok ? r.json() : {})),
    { refreshInterval: 30000 },
  )
  const stations = STATIONS.map((s) => {
    const d = live?.[s.id]
    if (!d) return s
    const heure = new Date(d.majLe).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    return { ...s, disponibilite: { essence: d.essence, gasoil: d.gasoil, majLe: heure } }
  })
  const list =
    filter === 'trajet' ? stations.filter((s) => s.surTrajet) : filter === 'proches' ? stations.filter((s) => s.distance < 6) : stations

  return (
    <main className="flex flex-col gap-6 pb-32">
      <PhotoHero image="/images/total-station.jpg" title="Stations TotalEnergies" subtitle="Carburants, services et entretien">
        <div className="glass-dark flex flex-col gap-4 rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <TotalEnergiesMark />
            <p className="font-display text-lg font-bold leading-tight text-balance">Le meilleur carburant pour le moteur de ta voiture</p>
          </div>
          <ul className="grid grid-cols-3 gap-2">
            {BENEFITS.map(({ icon: Icon, title, sub }) => (
              <li key={title} className="flex flex-col items-center gap-1 text-center">
                <Icon className="size-5 text-gold" aria-hidden />
                <span className="text-sm font-bold">{title}</span>
                <span className="text-xs leading-tight text-deep-foreground/80">{sub}</span>
              </li>
            ))}
          </ul>
        </div>
      </PhotoHero>

      <Link href="/services/annuaire?categorie=Stations-service" className="mx-4 rounded-2xl bg-accent p-4 font-semibold text-accent-foreground">Toutes les stations géolocalisées du répertoire →</Link>
      <h2 className="flex items-center gap-2 px-4 text-lg font-bold">
        <Fuel className="size-5 text-primary" aria-hidden />
        Stations Total
      </h2>

      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4" role="group" aria-label="Filtrer les stations">
        {FILTERS.map(({ id, label, icon: Icon }) => (
          <Chip key={id} active={filter === id} onClick={() => setFilter(id)}>
            <Icon className="size-4" aria-hidden />
            {label}
          </Chip>
        ))}
      </div>

      <div className="relative mx-4 h-56 overflow-hidden rounded-3xl shadow-soft">
        <SilaMap
          center={position}
          zoom={12}
          recenterKey={recenter}
          user={position}
          markers={list.map((s) => ({ position: s.position, label: s.name, kind: 'station' as const }))}
        />
        <button type="button" onClick={() => setRecenter((r) => r + 1)} aria-label="Recentrer la carte" className="absolute right-3 top-3 z-[400] flex size-11 items-center justify-center rounded-full bg-card text-primary shadow-soft">
          <LocateFixed className="size-5" />
        </button>
      </div>

      <section className="flex flex-col gap-3 px-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold">{list.length} station{list.length > 1 ? 's' : ''}</h3>
          <DemoBadge />
        </div>
        {list.length === 0 && <EmptyState icon={<Fuel className="size-6" />} title="Aucune station" message="Aucune station TotalEnergies pour ce filtre." />}
        {list.map((s) => (
          <article key={s.id} className="flex flex-col gap-3 rounded-3xl bg-card p-3 shadow-soft">
            <div className="flex gap-3">
              <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-2xl">
                <Image src="/images/total-station.jpg" alt={s.name} fill sizes="112px" className="object-cover" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <TotalEnergiesMark size="sm" />
                <h3 className="truncate font-bold">{s.name}</h3>
                <p className="truncate text-sm text-muted-foreground">
                  {s.distance.toLocaleString('fr-FR')} km · {s.adresse}
                </p>
                <p className="text-sm font-medium text-modere">{s.horaires}</p>
              </div>
            </div>
            <div className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-3">
              <ul className="grid grid-cols-2 gap-2" aria-label="Disponibilité des carburants">
                <FuelStatus name="Essence" available={s.disponibilite.essence} />
                <FuelStatus name="Gasoil" available={s.disponibilite.gasoil} />
              </ul>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="size-3.5" aria-hidden />
                Mis à jour à {s.disponibilite.majLe}
              </p>
            </div>
            <ul className="flex flex-wrap gap-1.5" aria-label="Services">
              {s.services.map((sv) => (
                <li key={sv} className="rounded-lg bg-muted px-2.5 py-1 text-xs font-medium">{sv}</li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-2">
              <Link href={`/services/stations/${s.id}`} className="flex min-h-12 items-center justify-center gap-1 rounded-2xl bg-accent text-sm font-semibold text-accent-foreground">
                Voir les détails <ChevronRight className="size-4" aria-hidden />
              </Link>
              <Link href={`/services/itineraire?lat=${s.position[0]}&lng=${s.position[1]}&nom=${encodeURIComponent(s.name)}&retour=/services/stations`} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-semibold text-primary-foreground">
                <Navigation className="size-4" aria-hidden /> Y aller
              </Link>
            </div>
          </article>
        ))}
      </section>

      <section className="flex flex-col gap-3 px-4">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Droplet className="size-5 text-primary" aria-hidden />
          Nos carburants TotalEnergies
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <FuelCard name="Essence" tone="bg-dense" points={['Combustion plus propre', 'Moteur plus performant', 'Moins de dépôts']} />
          <FuelCard name="Gasoil" tone="bg-primary" points={['Moteur plus puissant', 'Meilleure protection', 'Plus d’autonomie']} />
        </div>
      </section>
    </main>
  )
}

function FuelStatus({ name, available }: { name: string; available: boolean }) {
  return (
    <li className="flex flex-col gap-1">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{name}</span>
      <span
        className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold ${
          available ? 'bg-fluide-soft text-fluide' : 'bg-dense-soft text-dense'
        }`}
      >
        <span className={`size-2 rounded-full ${available ? 'bg-fluide' : 'bg-dense'}`} aria-hidden />
        {available ? 'Disponible' : 'Indisponible'}
      </span>
    </li>
  )
}

function FuelCard({ name, tone, points }: { name: string; tone: string; points: string[] }) {
  return (
    <div className={`flex flex-col gap-3 overflow-hidden rounded-3xl p-4 text-primary-foreground ${tone}`}>
      <div className="flex items-center gap-2">
        <Fuel className="size-7 shrink-0" aria-hidden />
        <div className="flex flex-col">
          <p className="font-display text-xl font-bold italic leading-none">{name}</p>
          <p className="text-xs font-semibold opacity-90">TotalEnergies</p>
        </div>
      </div>
      <ul className="flex flex-col gap-1.5">
        {points.map((p) => (
          <li key={p} className="flex items-start gap-1.5 text-sm leading-snug">
            <Check className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
            {p}
          </li>
        ))}
      </ul>
    </div>
  )
}
