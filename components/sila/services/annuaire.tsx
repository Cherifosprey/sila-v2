'use client'

import { useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { MapPin, Navigation, Phone, Search, Store } from 'lucide-react'
import { Chip, EmptyState, PageHeader } from '@/components/sila/primitives'
import { fetcher } from '@/lib/flotte-fetch'
import { CATEGORIE_DESCRIPTION, CATEGORIES_ETABLISSEMENTS, lienTelephone, type CategorieEtablissement, type Etablissement } from '@/lib/etablissements-types'
import { cn } from '@/lib/utils'

type Reponse = { etablissements: Etablissement[] }

const sansAccents = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function Annuaire({ categorieInitiale }: { categorieInitiale?: CategorieEtablissement }) {
  const [categorie, setCategorie] = useState<CategorieEtablissement | ''>(categorieInitiale ?? '')
  const [q, setQ] = useState('')
  const cle = `/api/etablissements?${new URLSearchParams({ ...(categorie ? { categorie } : {}), ...(q.trim() ? { q: q.trim() } : {}) })}`
  const { data, error } = useSWR<Reponse>(cle, fetcher, { keepPreviousData: true })

  const liste = (data?.etablissements ?? []).filter((e) => !q.trim() || sansAccents(`${e.nom} ${e.quartier ?? ''} ${e.adresse ?? ''} ${e.commune ?? ''}`).includes(sansAccents(q.trim())))

  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader
        title={categorie || 'Annuaire'}
        subtitle={categorie ? CATEGORIE_DESCRIPTION[categorie] : 'Établissements réels de Conakry'}
        back="/services"
        icon={<Store className="size-5" aria-hidden />}
      />

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Catégorie">
        <Chip active={!categorie} onClick={() => setCategorie('')}>Tout</Chip>
        {CATEGORIES_ETABLISSEMENTS.map((c) => (
          <Chip key={c} active={categorie === c} onClick={() => setCategorie(c)}>
            {c}
          </Chip>
        ))}
      </div>

      <label className="relative mx-4 flex items-center">
        <span className="sr-only">Rechercher un établissement</span>
        <Search className="pointer-events-none absolute left-4 size-4 text-muted-foreground" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Nom, quartier, adresse"
          className="min-h-12 w-full rounded-2xl bg-card pl-11 pr-4 text-base shadow-soft outline-none focus:ring-2 focus:ring-primary"
        />
      </label>

      {error ? (
        <p className="mx-4 rounded-2xl bg-destructive/10 p-4 text-sm font-medium text-destructive">L’annuaire est momentanément indisponible.</p>
      ) : !data ? (
        <div className="mx-4 flex flex-col gap-3" aria-busy="true">
          {[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-3xl bg-muted" />)}
        </div>
      ) : liste.length === 0 ? (
        <div className="mx-4">
          <EmptyState icon={<Store className="size-6" aria-hidden />} title="Aucun établissement" message="Essayez une autre catégorie ou un autre mot-clé." />
        </div>
      ) : (
        <ul className="flex flex-col gap-3 px-4">
          {liste.map((e) => (
            <li key={e.id}>
              <div className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
                <Link href={`/services/annuaire/${e.id}`} className="flex min-h-11 items-start gap-3">
                  <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent font-bold text-accent-foreground">
                    {e.nom.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-balance font-bold leading-snug">{e.nom}</span>
                    <span className="text-sm text-muted-foreground">{e.categorie}</span>
                    {(e.quartier || e.adresse) && (
                      <span className="flex items-center gap-1 truncate text-sm text-muted-foreground">
                        <MapPin className="size-3.5 shrink-0" aria-hidden /> {[e.quartier, e.adresse].filter(Boolean).join(' · ')}
                      </span>
                    )}
                  </span>
                </Link>
                <div className="flex flex-wrap items-center gap-2">
                  {e.telephone ? (
                    <a href={lienTelephone(e.telephone)} className="flex min-h-11 items-center gap-2 rounded-2xl bg-accent px-4 text-sm font-semibold text-accent-foreground">
                      <Phone className="size-4" aria-hidden /> Appeler
                    </a>
                  ) : (
                    <span className="rounded-2xl bg-muted px-3 py-2 text-xs text-muted-foreground">Téléphone non renseigné</span>
                  )}
                  <Link href={`/services/annuaire/${e.id}`} className="flex min-h-11 items-center rounded-2xl bg-muted px-4 text-sm font-semibold">
                    Voir la fiche
                  </Link>
                  <Link href={`/services/itineraire?lat=${e.lat}&lng=${e.lng}&nom=${encodeURIComponent(e.nom)}&retour=${encodeURIComponent(`/services/annuaire/${e.id}`)}`} className="flex min-h-11 items-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-foreground"><Navigation className="size-4" aria-hidden /> Itinéraire</Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className={cn('px-4 text-xs leading-relaxed text-muted-foreground')}>
        Fiches issues d’OpenStreetMap (© contributeurs OSM, licence ODbL) et des informations publiées par les établissements.
        Les informations non disponibles ne sont pas inventées.
      </p>
    </main>
  )
}
