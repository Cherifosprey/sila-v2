'use client'

import { useEffect, useState } from 'react'
import { Loader2, RotateCcw, ShoppingBag } from 'lucide-react'
import { useSila } from '@/components/sila/sila-provider'
import { acheterSurStore, achatsStoreDisponibles, plateformeStore, restaurerSurStore } from '@/components/native/achats-store'

// Abonnement par achat intégré, affiché uniquement dans l'application native.
// Sur le web, ce bloc ne rend rien : Chap Chap Pay reste la seule voie.
// Le serveur revérifie chaque reçu avant d'activer l'abonnement.

type Produits = { ultime: string; pro: string }

export function AchatsStore() {
  const { rafraichir } = useSila()
  const [disponible, setDisponible] = useState(false)
  const [produits, setProduits] = useState<Produits | null>(null)
  const [occupe, setOccupe] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    if (!achatsStoreDisponibles()) return
    setDisponible(true)
    const plateforme = plateformeStore()
    fetch(`/api/paiements/mobile/produits?plateforme=${plateforme}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { produits?: Produits } | null) => setProduits(d?.produits ?? null))
      .catch(() => {})
  }, [])

  if (!disponible) return null

  const magasin = plateformeStore() === 'ios' ? 'l’App Store' : 'Google Play'

  const acheter = async (offre: 'ultime' | 'pro') => {
    if (!produits) return
    setErreur(null)
    setMessage(null)
    setOccupe(offre)
    try {
      const achat = await acheterSurStore(produits[offre])
      if (!achat || achat.statut !== 'actif' || !('transactionId' in achat) || !achat.transactionId) {
        setErreur(achat && 'motif' in achat ? String(achat.motif) : 'Achat non finalisé.')
        return
      }
      const r = await fetch('/api/paiements/mobile/verifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plateforme: plateformeStore(), transactionId: achat.transactionId }),
      })
      const d = (await r.json().catch(() => ({}))) as { erreur?: string; actif?: boolean }
      if (!r.ok || !d.actif) {
        setErreur(d.erreur ?? 'Le reçu n’a pas pu être vérifié.')
        return
      }
      await rafraichir()
      setMessage('Abonnement activé. Merci !')
    } catch {
      setErreur('Achat impossible. Réessayez.')
    } finally {
      setOccupe(null)
    }
  }

  const restaurer = async () => {
    setErreur(null)
    setMessage(null)
    setOccupe('restauration')
    try {
      const achats = await restaurerSurStore()
      if (!achats.length) {
        setErreur('Aucun achat à restaurer sur ce compte.')
        return
      }
      const r = await fetch('/api/paiements/mobile/restaurer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plateforme: plateformeStore(),
          transactions: achats.map((a) => a.transactionId),
        }),
      })
      const d = (await r.json().catch(() => ({}))) as { resultats?: { ok: boolean }[] }
      const actifs = d.resultats?.filter((x) => x.ok).length ?? 0
      if (actifs) {
        await rafraichir()
        setMessage(`${actifs} abonnement${actifs > 1 ? 's' : ''} restauré${actifs > 1 ? 's' : ''}.`)
      } else {
        setErreur('Aucun abonnement actif retrouvé.')
      }
    } catch {
      setErreur('Restauration impossible. Réessayez.')
    } finally {
      setOccupe(null)
    }
  }

  return (
    <section className="mx-4 flex flex-col gap-3 rounded-3xl bg-deep p-4 text-deep-foreground shadow-soft" aria-label="Abonnement via la boutique">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <ShoppingBag className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold">Abonnement dans l’application</p>
          <p className="text-sm text-deep-foreground/75">
            Paiement sécurisé par {magasin}, géré par votre compte {magasin}.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => acheter('ultime')}
          disabled={!produits || occupe !== null}
          className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-bold text-primary-foreground disabled:opacity-60"
        >
          {occupe === 'ultime' && <Loader2 className="size-4 animate-spin" aria-hidden />}
          S’abonner à Sila Ultime
        </button>
        <button
          type="button"
          onClick={() => acheter('pro')}
          disabled={!produits || occupe !== null}
          className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-deep-foreground/10 text-sm font-semibold disabled:opacity-60"
        >
          {occupe === 'pro' && <Loader2 className="size-4 animate-spin" aria-hidden />}
          S’abonner à Sila Pro
        </button>
        <button
          type="button"
          onClick={restaurer}
          disabled={occupe !== null}
          className="flex min-h-11 items-center justify-center gap-2 rounded-2xl text-xs font-semibold text-deep-foreground/80 disabled:opacity-60"
        >
          {occupe === 'restauration' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RotateCcw className="size-4" aria-hidden />}
          Restaurer mes achats
        </button>
      </div>

      {message && (
        <p role="status" className="text-sm font-medium text-fluide">
          {message}
        </p>
      )}
      {erreur && (
        <p role="alert" className="text-sm font-medium text-dense">
          {erreur}
        </p>
      )}
      <p className="text-xs leading-relaxed text-deep-foreground/60">
        Les reçus sont vérifiés par nos serveurs avant toute activation. La gestion et la résiliation de l’abonnement se font
        dans votre compte {magasin}.
      </p>
    </section>
  )
}
