'use client'

import { useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { Building2, ChevronRight, MapPin, Phone, Search, Truck } from 'lucide-react'
import { EmptyState, PageHeader } from '@/components/sila/primitives'
import { Chargement, inputClass } from '@/components/sila/flotte/flotte-parts'
import { FormulaireDemande } from '@/components/sila/flotte/client/flotte-client'
import { fetcher } from '@/lib/flotte-fetch'
import type { EntreprisePublique } from '@/lib/flotte-types'
import { cn } from '@/lib/utils'

type Annuaire = { entreprises: EntreprisePublique[] }

const sansAccents = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function Initiales({ nom, grand }: { nom: string; grand?: boolean }) {
  const lettres = nom
    .replace(/\(.*?\)/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m[0]?.toUpperCase())
    .join('')
  return (
    <span aria-hidden className={cn('flex shrink-0 items-center justify-center rounded-2xl bg-accent font-bold text-accent-foreground', grand ? 'size-14 text-lg' : 'size-12')}>
      {lettres || <Building2 className="size-5" />}
    </span>
  )
}

function lienTel(tel: string) {
  return `tel:${tel.replace(/[^\d+]/g, '')}`
}

export function ListeEntreprises() {
  const { data, error } = useSWR<Annuaire>('/api/flotte/entreprises', fetcher)
  const [q, setQ] = useState('')

  if (error) return <p className="px-4 text-sm text-destructive">Impossible de charger les entreprises.</p>
  if (!data) return <Chargement />

  const terme = sansAccents(q.trim())
  const liste = terme
    ? data.entreprises.filter((e) => sansAccents([e.nom, e.ville, ...e.zones].join(' ')).includes(terme))
    : data.entreprises

  return (
    <section aria-labelledby="titre-entreprises" className="rise flex flex-col gap-3 px-4">
      <h2 id="titre-entreprises" className="text-pretty text-sm leading-relaxed text-muted-foreground">
        Choisissez l’entreprise de transport à qui envoyer votre demande.
      </h2>

      {data.entreprises.length > 3 && (
        <label className="relative flex items-center">
          <span className="sr-only">Rechercher une entreprise</span>
          <Search className="pointer-events-none absolute left-4 size-4 text-muted-foreground" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, ville ou zone" className={cn(inputClass, 'pl-11')} />
        </label>
      )}

      {liste.length === 0 ? (
        <EmptyState
          icon={<Truck className="size-6" aria-hidden />}
          title={data.entreprises.length ? 'Aucun résultat' : 'Aucune entreprise disponible'}
          message={data.entreprises.length ? 'Essayez un autre nom ou une autre ville.' : 'Les entreprises de transport abonnées apparaîtront ici.'}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {liste.map((e) => (
            <li key={e.id}>
              <Link
                href={`/flotte/transporteurs/${e.id}`}
                className="flex min-h-11 items-center gap-3 rounded-3xl bg-card p-4 shadow-soft transition active:scale-[0.99]"
              >
                <Initiales nom={e.nom} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate font-bold">{e.nom}</span>
                  {e.ville && (
                    <span className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="size-3.5 shrink-0" aria-hidden /> {e.ville}
                    </span>
                  )}
                  {e.zones.length > 0 && <span className="truncate text-xs text-muted-foreground">{e.zones.join(' · ')}</span>}
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function DemandeEntreprise({ id }: { id: string }) {
  const { data, error } = useSWR<Annuaire>('/api/flotte/entreprises', fetcher)
  const entreprise = data?.entreprises.find((e) => e.id === id)

  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader title={entreprise?.nom ?? 'Entreprise'} subtitle="Demande de transport" back="/flotte" icon={<Truck className="size-5" aria-hidden />} />

      {error ? (
        <p className="px-4 text-sm text-destructive">Impossible de charger cette entreprise.</p>
      ) : !data ? (
        <Chargement />
      ) : !entreprise ? (
        <EmptyState
          icon={<Building2 className="size-6" aria-hidden />}
          title="Entreprise indisponible"
          message="Cette entreprise ne prend plus de demandes pour le moment."
          action={
            <Link href="/flotte" className="flex min-h-11 items-center font-semibold text-primary">
              Voir les autres entreprises
            </Link>
          }
        />
      ) : (
        <>
          <section aria-label="Coordonnées de l’entreprise" className="rise mx-4 flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft">
            <div className="flex items-center gap-3">
              <Initiales nom={entreprise.nom} grand />
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-balance font-bold leading-snug">{entreprise.nom}</p>
                {entreprise.ville && (
                  <p className="flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="size-3.5 shrink-0" aria-hidden /> {entreprise.ville}
                  </p>
                )}
              </div>
            </div>
            {entreprise.description && <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{entreprise.description}</p>}
            {entreprise.zones.length > 0 && (
              <ul className="flex flex-wrap gap-2" aria-label="Zones desservies">
                {entreprise.zones.map((z) => (
                  <li key={z} className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">
                    {z}
                  </li>
                ))}
              </ul>
            )}
            <a
              href={lienTel(entreprise.telephone)}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-accent px-4 font-semibold text-accent-foreground"
            >
              <Phone className="size-5" aria-hidden />
              <span>
                <span className="sr-only">Appeler </span>
                {entreprise.telephone}
              </span>
            </a>
          </section>

          <FormulaireDemande entreprise={entreprise} />
        </>
      )}
    </main>
  )
}
