'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import useSWR from 'swr'
import { CheckCircle2, MessageCircle, Phone, Truck } from 'lucide-react'
import { EmptyState, PageHeader, PrimaryButton, SecondaryButton } from '@/components/sila/primitives'
import { Chargement, DetailLigne } from '@/components/sila/flotte/flotte-parts'
import { Badge, Erreur, Etapes, Historique } from '@/components/sila/flotte/flotte-ui'
import { appel, fetcher } from '@/lib/flotte-fetch'
import { dateFr, formatGNF, telephoneWhatsApp, type Demande, type HistoriqueEntree } from '@/lib/flotte-types'

type Detail = { demande: Demande; historique: HistoriqueEntree[] }

export function DemandeClient({ id }: { id: string }) {
  const params = useSearchParams()
  const envoyee = params.get('envoyee')
  const entrepriseCible = params.get('entreprise')
  const { data, error, mutate } = useSWR<Detail>(`/api/flotte/demandes/${id}`, fetcher, { refreshInterval: 15_000 })
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)

  if (error)
    return (
      <main className="flex flex-col gap-4 pb-32">
        <PageHeader title="Ma demande" back="/flotte?onglet=demandes" />
        <div className="px-4">
          <EmptyState icon={<Truck className="size-6" aria-hidden />} title="Demande introuvable" message={error.message} />
        </div>
      </main>
    )
  if (!data) return <Chargement />
  const d = data.demande

  const agir = async (action: 'accepter-offre' | 'refuser-offre') => {
    setErreur('')
    setEnCours(true)
    try {
      await appel(`/api/flotte/demandes/${id}`, 'PATCH', { action })
      await mutate()
    } catch (e) {
      setErreur((e as Error).message)
    } finally {
      setEnCours(false)
    }
  }

  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader title="Ma demande" subtitle={`${d.depart} → ${d.destination}`} back="/flotte?onglet=demandes" />

      <div className="rise flex flex-col gap-4 px-4">
        {envoyee !== null && d.statut === 'en-attente' && (
          <p role="status" className="flex items-start gap-2 rounded-3xl bg-accent p-4 text-sm leading-relaxed text-accent-foreground">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden />
            {entrepriseCible && Number(envoyee) > 0
              ? `Demande envoyée à ${entrepriseCible}. Vous serez notifié de sa réponse.`
              : Number(envoyee) > 0
              ? `Demande envoyée à ${envoyee} transporteur${Number(envoyee) > 1 ? 's' : ''} de la zone. Vous serez notifié de chaque réponse.`
              : 'Demande enregistrée. Aucun transporteur abonné ne couvre encore cette zone : elle leur sera visible dès leur inscription.'}
          </p>
        )}

        <section className="flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <Badge statut={d.statut} />
            <span className="text-xs text-muted-foreground">Créée le {dateFr(d.createdAt)}</span>
          </div>
          <Etapes statut={d.statut} />
        </section>

        {d.statut === 'offre-proposee' && d.tarifGnf !== null && (
          <section aria-labelledby="offre-titre" className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft ring-2 ring-primary">
            <h2 id="offre-titre" className="font-bold">
              Offre de {d.entrepriseNom ?? 'un transporteur'}
            </h2>
            <p className="text-2xl font-bold text-primary">{formatGNF(d.tarifGnf)}</p>
            <Erreur message={erreur} />
            <PrimaryButton type="button" disabled={enCours} onClick={() => agir('accepter-offre')}>
              Accepter l’offre
            </PrimaryButton>
            <SecondaryButton type="button" disabled={enCours} onClick={() => agir('refuser-offre')}>
              Refuser
            </SecondaryButton>
          </section>
        )}

        {d.entrepriseTelephone && (
          <section aria-labelledby="contact-titre" className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
            <h2 id="contact-titre" className="font-bold">
              {d.entrepriseNom ?? 'Votre transporteur'}
            </h2>
            <p className="text-lg font-bold tabular-nums">{d.entrepriseTelephone}</p>
            <p className="text-sm text-muted-foreground">Contactez directement l’entreprise pour convenir du prix, de la disponibilité et des modalités du transport.</p>
            {d.tarifGnf !== null && <p className="text-sm text-muted-foreground">Tarif convenu : {formatGNF(d.tarifGnf)}</p>}
            <div className="grid grid-cols-2 gap-2">
              <a href={`tel:${d.entrepriseTelephone}`} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary font-semibold text-primary-foreground">
                <Phone className="size-5" aria-hidden /> Appeler
              </a>
              <a
                href={`https://wa.me/${telephoneWhatsApp(d.entrepriseTelephone)}`}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-accent font-semibold text-accent-foreground"
              >
                <MessageCircle className="size-5" aria-hidden /> WhatsApp
              </a>
            </div>
          </section>
        )}

        <section className="rounded-3xl bg-card px-4 py-1 shadow-soft">
          <dl>
            <DetailLigne label="Marchandise">
              {d.quantite} · {d.categorieMarchandise}
              {d.poidsKg !== null && ` · ${d.poidsKg} kg`}
            </DetailLigne>
            <DetailLigne label="Description">{d.description}</DetailLigne>
            <DetailLigne label="Véhicule souhaité">{d.typeVehicule}</DetailLigne>
            <DetailLigne label="Zone">{d.zone}</DetailLigne>
            <DetailLigne label="Date souhaitée">{dateFr(d.dateSouhaitee)}</DetailLigne>
            {d.infos && <DetailLigne label="Informations">{d.infos}</DetailLigne>}
          </dl>
        </section>

        <Historique entrees={data.historique} />
      </div>
    </main>
  )
}
