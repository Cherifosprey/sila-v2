'use client'

import { useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { Building2, ChevronRight, MapPin, MessageCircle, Phone, Search, ShieldCheck, Truck } from 'lucide-react'
import { EmptyState, PageHeader } from '@/components/sila/primitives'
import { Chargement, inputClass } from '@/components/sila/flotte/flotte-parts'
import { FormulaireDemande } from '@/components/sila/flotte/client/flotte-client'
import { fetcher } from '@/lib/flotte-fetch'
import type { EntreprisePublique, EntrepriseReferencee } from '@/lib/flotte-types'
import { cn } from '@/lib/utils'

type Annuaire = { entreprises: EntreprisePublique[]; referencees: EntrepriseReferencee[] }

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
  const filtrees = data.entreprises.filter((e) => !terme || sansAccents([e.nom, e.ville, ...e.zones].join(' ')).includes(terme))
  const referencees = (data.referencees ?? []).filter(
    (e) => !terme || sansAccents([e.nom, e.ville ?? '', e.quartier ?? '', e.adresse ?? ''].join(' ')).includes(terme),
  )
  const total = data.entreprises.length + (data.referencees?.length ?? 0)

  return (
    <section aria-labelledby="titre-entreprises" className="rise flex flex-col gap-3 px-4">
      <h2 id="titre-entreprises" className="text-pretty text-sm leading-relaxed text-muted-foreground">
        Choisissez une entreprise inscrite sur Sila pour lui envoyer une demande, ou contactez directement une entreprise référencée.
      </h2>

      {total > 3 && (
        <label className="relative flex items-center">
          <span className="sr-only">Rechercher une entreprise</span>
          <Search className="pointer-events-none absolute left-4 size-4 text-muted-foreground" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, ville ou zone" className={cn(inputClass, 'pl-11')} />
        </label>
      )}

      {filtrees.length === 0 && referencees.length === 0 ? (
        <EmptyState
          icon={<Truck className="size-6" aria-hidden />}
          title={total ? 'Aucun résultat' : 'Aucune entreprise disponible'}
          message={total ? 'Essayez un autre nom ou une autre ville.' : 'Les entreprises de transport apparaîtront ici.'}
        />
      ) : (
        <>
          {filtrees.length > 0 && (
            <ul className="flex flex-col gap-3">
              {filtrees.map((e) => (
                <li key={e.id}>
                  <Link
                    href={`/flotte/transporteurs/${e.id}`}
                    className="flex min-h-11 items-center gap-3 rounded-3xl bg-card p-4 shadow-soft transition active:scale-[0.99]"
                  >
                    <Initiales nom={e.nom} />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-bold">{e.nom}</span>
                        <span className="flex shrink-0 items-center gap-1 rounded-full bg-fluide/15 px-2 py-0.5 text-[11px] font-semibold text-fluide">
                          <ShieldCheck className="size-3" aria-hidden /> Vérifiée
                        </span>
                      </span>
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

          {referencees.length > 0 && (
            <div className="mt-2 flex flex-col gap-3">
              <h3 className="flex items-center gap-2 text-sm font-bold">
                Entreprises référencées
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">Contact direct</span>
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Ces entreprises existent réellement mais ne sont pas inscrites sur Sila : elles ne reçoivent pas de demandes numériques. Seules leurs coordonnées vérifiées sont affichées.
              </p>
              <ul className="flex flex-col gap-3">
                {referencees.map((e) => (
                  <li key={e.id}>
                    <Link href={`/flotte/transporteurs/${e.id}`} className="flex min-h-11 items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-soft transition active:scale-[0.99]">
                      <Initiales nom={e.nom} />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate font-bold">{e.nom}</span>
                        <span className="truncate text-sm text-muted-foreground">{[e.quartier, e.ville].filter(Boolean).join(' · ') || 'Localisation non renseignée'}</span>
                        <span className="text-xs text-muted-foreground">{e.telephone ?? 'Téléphone non renseigné'}</span>
                      </span>
                      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  )
}

export function DemandeEntreprise({ id }: { id: string }) {
  const { data, error } = useSWR<Annuaire>('/api/flotte/entreprises', fetcher)
  const entreprise = data?.entreprises.find((e) => e.id === id)
  const referencee = data?.referencees?.find((e) => e.id === id)

  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader
        title={entreprise?.nom ?? referencee?.nom ?? 'Entreprise'}
        subtitle={referencee ? 'Entreprise référencée' : 'Demande de transport'}
        back="/flotte"
        icon={<Truck className="size-5" aria-hidden />}
      />

      {error ? (
        <p className="px-4 text-sm text-destructive">Impossible de charger cette entreprise.</p>
      ) : !data ? (
        <Chargement />
      ) : referencee ? (
        <section aria-label="Coordonnées de l’entreprise référencée" className="rise mx-4 flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft">
          <div className="flex items-center gap-3">
            <Initiales nom={referencee.nom} grand />
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="text-balance font-bold leading-snug">{referencee.nom}</p>
              <p className="flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="size-3.5 shrink-0" aria-hidden /> {[referencee.quartier, referencee.ville].filter(Boolean).join(', ') || 'Localisation non renseignée'}
              </p>
            </div>
          </div>
          <p className="rounded-2xl bg-muted/60 p-3 text-sm leading-relaxed text-muted-foreground">
            Cette entreprise est référencée dans l’annuaire Sila mais n’est pas inscrite sur la plateforme : elle ne peut pas recevoir de demandes numériques. Contactez-la directement.
          </p>
          {referencee.description && <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{referencee.description}</p>}
          <div className="flex flex-wrap gap-2">
            {referencee.telephone ? (
              <a href={lienTel(referencee.telephone)} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-4 font-semibold text-primary-foreground">
                <Phone className="size-5" aria-hidden /> Appeler
              </a>
            ) : (
              <span className="rounded-2xl bg-muted px-3 py-2 text-sm text-muted-foreground">Téléphone non renseigné</span>
            )}
            {referencee.whatsapp && (
              <a
                href={`https://wa.me/${referencee.whatsapp.replace(/\D/g, '')}`}
                className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-fluide/15 px-4 font-semibold text-fluide"
              >
                <MessageCircle className="size-5" aria-hidden /> WhatsApp
              </a>
            )}
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Source : {referencee.source}
            {referencee.verifieLe ? ` · vérifié le ${new Date(referencee.verifieLe).toLocaleDateString('fr-FR')}` : ''}
          </p>
        </section>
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
            {entreprise.categories.length > 0 && <p className="text-sm"><strong>Véhicules :</strong> {entreprise.categories.join(' · ')}</p>}
            {entreprise.marchandises.length > 0 && <p className="text-sm"><strong>Marchandises :</strong> {entreprise.marchandises.join(' · ')}</p>}
            <p className="rounded-2xl bg-accent p-3 text-sm text-accent-foreground">Envoyez votre demande pour retrouver les coordonnées du transporteur et discuter directement de votre transport.</p>
          </section>

          <FormulaireDemande entreprise={entreprise} />
        </>
      )}
    </main>
  )
}
