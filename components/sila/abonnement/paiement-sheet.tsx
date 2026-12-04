'use client'

import { useState } from 'react'
import { Lock, X } from 'lucide-react'
import { cn } from '@/lib/utils'

// Moyens de paiement réellement renvoyés par Chap Chap Pay pour l'opération.
export const MOYENS_PAIEMENT: Record<string, string> = {
  orange_money: 'Orange Money',
  mtn_momo: 'MTN MoMo',
  paycard: 'PayCard',
  cc: 'Carte bancaire',
  kulu: 'Kulu',
  soutra_money: 'Soutra Money',
  akiba: 'Akiba',
}

export type PaiementOuvert = {
  offre: string
  montant: number
  url: string
  moyens: string[]
}

export function PaiementSheet({
  paiement,
  onFermer,
}: {
  paiement: PaiementOuvert
  onFermer: () => void
}) {
  const [choix, setChoix] = useState<string | null>(paiement.moyens[0] ?? null)

  return (
    <div className="fixed inset-0 z-60 flex items-end justify-center bg-deep/60 px-0 pb-0 pt-10 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="paiement-titre">
      <div className="flex w-full max-w-md flex-col gap-4 rounded-t-4xl bg-card p-5 pb-8 shadow-lift sm:rounded-4xl sm:pb-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="paiement-titre" className="font-display text-xl font-bold">
              Payer l’abonnement
            </h2>
            <p className="text-sm text-muted-foreground">Montant à régler</p>
          </div>
          <button type="button" onClick={onFermer} className="flex size-9 items-center justify-center rounded-full bg-muted" aria-label="Fermer">
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <p className="font-display text-3xl font-bold tabular-nums">
          {paiement.montant.toLocaleString('fr-FR')} <span className="text-lg">GNF</span>
        </p>

        {paiement.moyens.length > 0 ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium">Moyen de paiement</legend>
            <div className="grid grid-cols-2 gap-2" role="radiogroup">
              {paiement.moyens.map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={choix === m}
                  onClick={() => setChoix(m)}
                  className={cn(
                    'min-h-12 rounded-2xl border-2 px-3 text-sm font-semibold',
                    choix === m ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-muted',
                  )}
                >
                  {MOYENS_PAIEMENT[m] ?? m}
                </button>
              ))}
            </div>
          </fieldset>
        ) : (
          <p className="rounded-2xl bg-muted p-3 text-sm text-muted-foreground">
            Les moyens de paiement s’afficheront sur la page sécurisée Chap Chap Pay.
          </p>
        )}

        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          Vous serez redirigé vers la page sécurisée Chap Chap Pay. SILA ne demande jamais votre code PIN.
        </p>

        {/* Lien réel : sur le web, navigation directe (aucun pop-up) ;
            dans les applications Capacitor, le navigateur système est ouvert
            par la couche native (components/native/native-runtime.tsx). */}
        <a
          href={paiement.url}
          rel="noopener noreferrer"
          className="flex min-h-12 items-center justify-center rounded-2xl bg-primary font-semibold text-primary-foreground shadow-lift"
        >
          Continuer vers le paiement
        </a>
      </div>
    </div>
  )
}
