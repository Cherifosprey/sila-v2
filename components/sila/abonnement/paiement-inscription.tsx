'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { CreditCard, LoaderCircle } from 'lucide-react'
import { ouvrirPaiementUltime } from '@/lib/sila-inscription-paiement'
import { OFFRE_PRIX_GNF } from '@/lib/admin-data'
import { PrimaryButton } from '@/components/sila/primitives'
import { useSila } from '@/components/sila/sila-provider'

export function PaiementInscription() {
  const { ready, connecte, onboarded } = useSila()
  const demarre = useRef(false)
  const enCours = useRef(false)
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(true)

  async function ouvrir() {
    if (enCours.current) return
    enCours.current = true
    setErreur('')
    setChargement(true)
    try {
      const url = await ouvrirPaiementUltime()
      // Remplace l'écran d'ouverture : le retour du prestataire mène aux abonnements.
      window.location.replace(url)
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Connexion impossible. Vérifiez votre réseau.')
      setChargement(false)
      enCours.current = false
    }
  }

  useEffect(() => {
    if (!ready || !connecte || !onboarded || demarre.current) return
    demarre.current = true
    void ouvrir()
  }, [ready, connecte, onboarded])

  const sessionInvalide = ready && (!connecte || !onboarded)
  return (
    <main className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col items-center justify-center gap-6 bg-background px-6 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-accent text-primary">
        <CreditCard className="size-9" aria-hidden />
      </span>
      <h1 className="font-display text-2xl font-bold">Paiement SILA Ultime</h1>
      <p className="font-display text-3xl font-bold">{OFFRE_PRIX_GNF.ultime.toLocaleString('fr-FR')} GNF<span className="text-base font-medium"> / mois</span></p>
      {sessionInvalide ? (
        <>
          <p role="alert" className="text-sm text-muted-foreground">Votre session doit être ouverte pour continuer.</p>
          <Link href="/onboarding" className="font-semibold text-primary">Se connecter</Link>
        </>
      ) : chargement ? (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-5 animate-spin" aria-hidden /> Ouverture du paiement sécurisé…</p>
      ) : (
        <>
          <p role="alert" className="text-sm text-destructive">{erreur}</p>
          <p className="text-sm text-muted-foreground">Votre inscription est enregistrée. Vous pouvez réessayer sans choisir à nouveau votre offre.</p>
          <PrimaryButton onClick={() => void ouvrir()}>Réessayer le paiement</PrimaryButton>
          <Link href="/" className="font-semibold text-primary">Continuer avec Standard pour le moment</Link>
        </>
      )}
    </main>
  )
}
