'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Receipt, Truck } from 'lucide-react'
import { OffreChooser } from '@/components/sila/abonnement/offre-chooser'
import { PaiementSheet, type PaiementOuvert } from '@/components/sila/abonnement/paiement-sheet'
import { PageHeader } from '@/components/sila/primitives'
import { AchatsStore } from '@/components/sila/profil/achats-store'
import { useSila } from '@/components/sila/sila-provider'
import { OFFRE_LABEL, type OffreId } from '@/lib/admin-data'
import { formatDate, formatGnf } from '@/lib/admin-format'

type PaiementHistorique = {
  reference: string
  offre: OffreId
  montant: number
  moyen: string | null
  statut: string
  date: string
  url: string | null
}

const STATUT_PAIEMENT: Record<string, { label: string; classe: string }> = {
  en_attente: { label: 'En attente', classe: 'bg-amber-100 text-amber-900' },
  en_cours: { label: 'En cours', classe: 'bg-amber-100 text-amber-900' },
  reussi: { label: 'Payé', classe: 'bg-emerald-100 text-emerald-900' },
  echoue: { label: 'Échoué', classe: 'bg-red-100 text-red-900' },
  annule: { label: 'Annulé', classe: 'bg-muted text-muted-foreground' },
  expire: { label: 'Expiré', classe: 'bg-muted text-muted-foreground' },
  erreur: { label: 'Erreur', classe: 'bg-red-100 text-red-900' },
}

export function AbonnementsView() {
  const { plan, setPlan, entreprise, activerPro, rafraichir } = useSila()
  const [paiement, setPaiement] = useState<PaiementOuvert | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [historique, setHistorique] = useState<PaiementHistorique[]>([])
  const [verification, setVerification] = useState<string | null>(null)

  const chargerHistorique = useCallback(async () => {
    try {
      const r = await fetch('/api/paiements', { cache: 'no-store' })
      if (!r.ok) return
      const d = (await r.json()) as { paiements?: PaiementHistorique[] }
      setHistorique(d.paiements ?? [])
    } catch {}
  }, [])

  useEffect(() => {
    chargerHistorique()
  }, [chargerHistorique])

  const lancerPaiement = async (offre: 'ultime' | 'pro') => {
    setErreur(null)
    try {
      const r = await fetch('/api/paiements/initier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offre }),
      })
      const d = (await r.json().catch(() => ({}))) as { erreur?: string; montant?: number; url?: string; moyens?: string[] }
      if (!r.ok || !d.url || !d.montant) {
        setErreur(d.erreur ?? 'Le paiement est momentanément indisponible.')
        return
      }
      setPaiement({ offre, montant: d.montant, url: d.url, moyens: d.moyens ?? [] })
    } catch {
      setErreur('Connexion impossible. Vérifiez votre réseau.')
    }
  }

  const verifier = async (reference: string) => {
    setVerification(reference)
    try {
      const r = await fetch('/api/paiements/verifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference }),
      })
      const d = (await r.json().catch(() => ({}))) as { actif?: boolean }
      if (r.ok && d.actif) await rafraichir()
    } catch {
    } finally {
      setVerification(null)
      await chargerHistorique()
    }
  }

  // Retour depuis Chap Chap Pay : on vérifie une fois le paiement en cours
  // pour afficher l'abonnement actif sans demander de clic supplémentaire.
  const verificationAuto = useRef(false)
  useEffect(() => {
    if (verificationAuto.current) return
    const enCours = historique.find((p) => p.statut === 'en_attente' || p.statut === 'en_cours')
    if (!enCours) return
    verificationAuto.current = true
    void verifier(enCours.reference)
  }, [historique])

  const enAttente = historique.filter((p) => p.statut === 'en_attente' || p.statut === 'en_cours')

  return (
    <main className="flex flex-col gap-5 pb-32">
      <PageHeader title="Abonnements" subtitle="Choisissez l’offre qui vous correspond" back="/profil" />

      <AchatsStore />

      {entreprise && (
        <Link href="/flotte/pro" className="mx-4 flex items-center gap-3 rounded-3xl bg-deep p-4 text-deep-foreground shadow-soft">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Truck className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold">Flotte Pro actif</span>
            <span className="block truncate text-sm text-deep-foreground/75">{entreprise} · Ouvrir ma flotte</span>
          </span>
          <ChevronRight className="size-5" aria-hidden />
        </Link>
      )}

      <div className="px-4">
        <OffreChooser
          plan={plan}
          onSelectPlan={(id) => (id === 'standard' ? setPlan(id) : lancerPaiement('ultime'))}
          entreprise={entreprise}
          onActiverPro={async (nom) => {
            await activerPro(nom)
            await lancerPaiement('pro')
          }}
          proLabel={entreprise ? 'Renouveler Flotte Pro' : 'Activer Flotte Pro'}
        />
      </div>

      {erreur && (
        <p role="alert" className="mx-4 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
          {erreur}
        </p>
      )}

      {enAttente.length > 0 && (
        <section className="mx-4 flex flex-col gap-2">
          {enAttente.map((p) => (
            <div key={p.reference} className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{OFFRE_LABEL[p.offre]} · {formatGnf(p.montant)}</span>
                <span className="block text-xs text-muted-foreground">Paiement en attente de confirmation</span>
              </span>
              <button
                type="button"
                onClick={() => verifier(p.reference)}
                disabled={verification === p.reference}
                className="min-h-10 rounded-2xl bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {verification === p.reference ? 'Vérification…' : 'Vérifier'}
              </button>
            </div>
          ))}
        </section>
      )}

      {historique.length > 0 && (
        <section className="mx-4 flex flex-col gap-2" aria-label="Historique des paiements">
          <h2 className="flex items-center gap-2 px-1 text-sm font-semibold text-muted-foreground">
            <Receipt className="size-4" aria-hidden /> Historique
          </h2>
          <ul className="divide-y rounded-3xl bg-card shadow-soft">
            {historique.map((p) => {
              const statut = STATUT_PAIEMENT[p.statut] ?? { label: p.statut, classe: 'bg-muted text-muted-foreground' }
              return (
                <li key={p.reference} className="flex items-center gap-3 p-4">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{OFFRE_LABEL[p.offre]}</span>
                    <span className="block text-xs text-muted-foreground">
                      {formatDate(p.date)} · {p.reference}
                    </span>
                  </span>
                  <span className="text-sm font-semibold tabular-nums">{formatGnf(p.montant)}</span>
                  <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${statut.classe}`}>{statut.label}</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <p className="px-4 text-center text-xs text-muted-foreground">
        Paiement sécurisé par Chap Chap Pay (Orange Money, MTN MoMo et autres moyens disponibles sur votre compte).
      </p>

      {paiement && <PaiementSheet paiement={paiement} onFermer={() => setPaiement(null)} />}
    </main>
  )
}
