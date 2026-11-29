'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { MessageCircle, Phone, Truck } from 'lucide-react'
import { EmptyState, PageHeader, PrimaryButton, SecondaryButton } from '@/components/sila/primitives'
import { Chargement, DetailLigne, Field, inputClass } from '@/components/sila/flotte/flotte-parts'
import { Badge, Erreur, Etapes, Historique } from '@/components/sila/flotte/flotte-ui'
import { appel, fetcher } from '@/lib/flotte-fetch'
import { dateFr, formatGNF, telephoneWhatsApp, type Demande, type HistoriqueEntree } from '@/lib/flotte-types'
import { cn } from '@/lib/utils'

type Detail = { demande: Demande; historique: HistoriqueEntree[] }

export function DemandePro({ id }: { id: string }) {
  const { data, error, mutate } = useSWR<Detail>(`/api/flotte/pro/demandes/${id}`, fetcher, { refreshInterval: 15_000 })
  const [tarif, setTarif] = useState('')
  const [note, setNote] = useState('')
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)

  if (error)
    return (
      <main className="flex flex-col gap-4 pb-32">
        <PageHeader title="Demande" back="/flotte/pro" />
        <div className="px-4">
          <EmptyState icon={<Truck className="size-6" aria-hidden />} title="Demande indisponible" message={error.message} />
        </div>
      </main>
    )
  if (!data) return <Chargement />
  const d = data.demande

  const agir = async (corps: Record<string, unknown>) => {
    setErreur('')
    setEnCours(true)
    try {
      await appel(`/api/flotte/pro/demandes/${id}`, 'PATCH', corps)
      setNote('')
      await mutate()
    } catch (e) {
      setErreur((e as Error).message)
    } finally {
      setEnCours(false)
    }
  }

  const ouverte = ['en-attente', 'recue', 'en-traitement'].includes(d.statut) && d.decision !== 'refusee'
  const tarifValide = Number(tarif) > 0

  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader title="Demande reçue" subtitle={`${d.depart} → ${d.destination}`} back="/flotte/pro" />
      <div className="rise flex flex-col gap-4 px-4">
        <section className="flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <Badge statut={d.statut} />
            <span className="text-xs text-muted-foreground">{dateFr(d.createdAt)}</span>
          </div>
          <Etapes statut={d.statut} />
        </section>

        <section className="rounded-3xl bg-card px-4 py-1 shadow-soft">
          <dl>
            <DetailLigne label="Client">{d.nom}</DetailLigne>
            <DetailLigne label="Marchandise">
              {d.quantite} · {d.categorieMarchandise}
              {d.poidsKg !== null && ` · ${d.poidsKg} kg`}
            </DetailLigne>
            <DetailLigne label="Description">{d.description}</DetailLigne>
            <DetailLigne label="Véhicule souhaité">{d.typeVehicule}</DetailLigne>
            <DetailLigne label="Zone">{d.zone}</DetailLigne>
            <DetailLigne label="Date souhaitée">{dateFr(d.dateSouhaitee)}</DetailLigne>
            {d.infos && <DetailLigne label="Informations">{d.infos}</DetailLigne>}
            {d.tarifGnf !== null && <DetailLigne label="Votre offre">{formatGNF(d.tarifGnf)}</DetailLigne>}
          </dl>
        </section>

        {d.telephone && (d.statut === 'acceptee' || d.statut === 'terminee') && (
          <div className="grid grid-cols-2 gap-2">
            <a href={`tel:${d.telephone}`} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary font-semibold text-primary-foreground">
              <Phone className="size-5" aria-hidden /> Appeler
            </a>
            <a
              href={`https://wa.me/${telephoneWhatsApp(d.telephone)}`}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-accent font-semibold text-accent-foreground"
            >
              <MessageCircle className="size-5" aria-hidden /> WhatsApp
            </a>
          </div>
        )}

        <Erreur message={erreur} />

        {ouverte && (
          <section aria-labelledby="offre-titre" className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
            <h2 id="offre-titre" className="font-bold">
              Proposer un tarif
            </h2>
            <Field label="Tarif (GNF)" htmlFor="tarif">
              <input id="tarif" type="number" inputMode="numeric" min={1} value={tarif} onChange={(e) => setTarif(e.target.value)} placeholder="1500000" className={inputClass} />
            </Field>
            <Field label="Message au client" htmlFor="note" hint="facultatif">
              <textarea id="note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className={cn(inputClass, 'py-3 leading-6')} />
            </Field>
            <PrimaryButton type="button" disabled={enCours || !tarifValide} onClick={() => agir({ action: 'offre', tarifGnf: Number(tarif), note })}>
              Envoyer l’offre
            </PrimaryButton>
            {d.statut !== 'en-traitement' && (
              <SecondaryButton type="button" disabled={enCours} onClick={() => agir({ action: 'traitement' })}>
                Marquer en traitement
              </SecondaryButton>
            )}
            <button
              type="button"
              disabled={enCours}
              onClick={() => agir({ action: 'refuser', note })}
              className="min-h-11 text-sm font-semibold text-destructive disabled:opacity-40"
            >
              Refuser cette demande
            </button>
          </section>
        )}

        {d.statut === 'offre-proposee' && <p className="rounded-3xl bg-accent p-4 text-sm text-accent-foreground">Offre envoyée. En attente de la réponse du client.</p>}

        {d.statut === 'acceptee' && (
          <PrimaryButton type="button" disabled={enCours} onClick={() => agir({ action: 'terminer' })}>
            Marquer le transport comme terminé
          </PrimaryButton>
        )}

        <Historique entrees={data.historique} />
      </div>
    </main>
  )
}
