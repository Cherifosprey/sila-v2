'use client'

import { useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { Briefcase, Building2, ChevronRight, Inbox, Package, Truck } from 'lucide-react'
import { EmptyState, PageHeader } from '@/components/sila/primitives'
import { Chargement } from '@/components/sila/flotte/flotte-parts'
import { Badge, Erreur } from '@/components/sila/flotte/flotte-ui'
import { fetcher } from '@/lib/flotte-fetch'
import { STATUTS_VERIFICATION, dateFr, ilYa, type Abonnement, type Demande, type Entreprise, type NotificationFlotte, type Vehicule } from '@/lib/flotte-types'
import { cn } from '@/lib/utils'

export type Espace = {
  entreprise: Entreprise | null
  abonnement: Abonnement | null
  demandes: Demande[]
  vehicules: Vehicule[]
  notifications: NotificationFlotte[]
  mode: 'postgres' | 'memoire'
}

export function ProDashboard() {
  const { data, error } = useSWR<Espace>('/api/flotte/pro', fetcher, { refreshInterval: 20_000 })
  const [erreur] = useState('')

  const entete = <PageHeader title="Flotte Pro" subtitle={data?.entreprise?.nom ?? 'Espace transporteur'} back="/flotte" icon={<Briefcase className="size-5" aria-hidden />} />

  if (error) return <main className="flex flex-col gap-4 pb-32">{entete}<div className="px-4"><Erreur message={error.message} /></div></main>
  if (!data) return <main className="flex flex-col gap-4 pb-32">{entete}<Chargement /></main>

  if (!data.entreprise)
    return (
      <main className="flex flex-col gap-4 pb-32">
        {entete}
        <div className="rise px-4">
          <EmptyState
            icon={<Building2 className="size-6" aria-hidden="true" />}
            title="Créez votre entreprise"
            message="Renseignez votre société, vos documents, vos zones et vos véhicules. L’administration Sila vérifie chaque dossier avant l’ouverture aux demandes."
            action={
              <Link href="/flotte/pro/inscription" className="flex min-h-12 items-center rounded-2xl bg-primary px-6 font-semibold text-primary-foreground">
                Commencer l’inscription professionnelle
              </Link>
            }
          />
        </div>
      </main>
    )

  const actif = data.abonnement?.actif
  const verification = data.entreprise.statutVerification ?? 'inscription-incomplete'
  const statutInfo = STATUTS_VERIFICATION[verification]
  const nouvelles = data.demandes.filter((d) => d.decision === 'nouvelle').length
  const disponibles = data.vehicules.filter((v) => v.disponible).length

  return (
    <main className="flex flex-col gap-4 pb-32">
      {entete}
      <div className="rise flex flex-col gap-4 px-4">
        <section aria-labelledby="abo-titre" className={cn('flex flex-col gap-3 rounded-3xl p-4', actif ? 'bg-accent text-accent-foreground' : 'bg-card shadow-soft')}>
          <h2 id="abo-titre" className="font-bold">
            Abonnement Flotte Pro
          </h2>
          {actif ? (
            <p className="text-sm leading-relaxed">Actif jusqu’au {dateFr(data.abonnement!.fin)}. Vous recevez les demandes de vos zones.</p>
          ) : (
            <>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {data.abonnement ? 'Votre abonnement a expiré.' : 'Sans abonnement actif, vous ne recevez pas les demandes des clients.'}
              </p>
              <Erreur message={erreur} />
              <Link
                href="/flotte/pro/inscription"
                className="flex min-h-12 items-center justify-center rounded-2xl bg-primary px-6 font-semibold text-primary-foreground"
              >
                {data.abonnement ? 'Renouveler avec Chap Chap Pay' : 'Régler l’abonnement Flotte Pro'}
              </Link>
            </>
          )}
        </section>

        <section aria-labelledby="verif-titre" className="flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <h2 id="verif-titre" className="font-bold">
              Vérification de l’entreprise
            </h2>
            <Link href="/flotte/pro/inscription" className="text-sm font-semibold text-primary">
              Mon dossier
            </Link>
          </div>
          <p className="text-sm font-medium">{statutInfo.label}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">{statutInfo.aide}</p>
          {data.entreprise.motifStatut && <p className="text-sm text-muted-foreground">Motif : {data.entreprise.motifStatut}</p>}
          {verification !== 'validee' && (
            <p className="rounded-2xl bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">
              Tant que l’administration n’a pas validé le dossier, aucune demande commerciale n’est reçue.
            </p>
          )}
        </section>

        <div className="grid grid-cols-2 gap-3">
          <Link href="/flotte/pro/profil#vehicules" className="flex flex-col gap-1 rounded-3xl bg-card p-4 shadow-soft">
            <Truck className="size-5 text-primary" aria-hidden />
            <span className="text-sm text-muted-foreground">Véhicules</span>
            <span className="font-bold">
              {disponibles} / {data.vehicules.length} dispo.
            </span>
          </Link>
          <Link href="/flotte/pro/profil" className="flex flex-col gap-1 rounded-3xl bg-card p-4 shadow-soft">
            <Building2 className="size-5 text-primary" aria-hidden />
            <span className="text-sm text-muted-foreground">Entreprise</span>
            <span className="truncate font-bold">Modifier le profil</span>
          </Link>
        </div>

        <section aria-labelledby="demandes-titre" className="flex flex-col gap-3">
          <h2 id="demandes-titre" className="flex items-center gap-2 font-bold">
            Demandes reçues
            {nouvelles > 0 && <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">{nouvelles} nouvelle{nouvelles > 1 ? 's' : ''}</span>}
          </h2>
          {data.demandes.length === 0 ? (
            <EmptyState
              icon={<Inbox className="size-6" aria-hidden />}
              title="Aucune demande"
              message={actif ? 'Les demandes des clients de vos zones apparaîtront ici.' : 'Activez votre abonnement pour recevoir des demandes.'}
            />
          ) : (
            data.demandes.map((d) => (
              <Link key={d.id} href={`/flotte/pro/demandes/${d.id}`} className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft transition active:scale-[0.99]">
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <Badge statut={d.statut} />
                    {d.decision === 'nouvelle' && <span className="size-2 rounded-full bg-primary" aria-label="Nouvelle" />}
                  </div>
                  <p className="flex items-center gap-2 font-bold">
                    <Package className="size-4 shrink-0 text-primary" aria-hidden />
                    <span className="truncate">
                      {d.quantite} · {d.categorieMarchandise}
                    </span>
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {d.depart} → {d.destination} · {ilYa(d.createdAt)}
                  </p>
                </div>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            ))
          )}
        </section>
      </div>
    </main>
  )
}
