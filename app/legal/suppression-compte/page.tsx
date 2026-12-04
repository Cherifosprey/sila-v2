import type { Metadata } from 'next'
import { PageHeader } from '@/components/sila/primitives'
import { SuppressionComptePublic } from '@/components/sila/legal/suppression-compte-public'

export const metadata: Metadata = {
  title: 'Supprimer mon compte — Sila',
  description:
    'Demander la suppression définitive de votre compte SILA et des données personnelles associées, sans installer l’application.',
}

// Page publique exigée par Google Play : suppression du compte accessible
// depuis le navigateur, sans connexion, à l'adresse /legal/suppression-compte.
export default function SuppressionComptePage() {
  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader title="Supprimer mon compte" back="/legal" />
      <div className="mx-4 flex flex-col gap-2">
        <h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Demande en ligne</h2>
        <p className="px-1 text-sm leading-relaxed text-muted-foreground">
          Un code est envoyé par SMS au numéro du compte. Une fois le code validé, le compte et les données personnelles
          sont supprimés immédiatement.
        </p>
      </div>
      <SuppressionComptePublic />
      <div className="mx-4 flex flex-col gap-2 rounded-3xl bg-card p-5 shadow-soft">
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">Données conservées</h2>
        <ul className="flex list-disc flex-col gap-1 pl-4 text-sm leading-relaxed text-muted-foreground">
          <li>Reçus de paiement conservés sans identité (obligation comptable).</li>
          <li>Mesures de trafic agrégées, sans lien avec une personne.</li>
          <li>Trace interne de la suppression : empreinte du numéro, jamais le numéro en clair.</li>
        </ul>
      </div>
    </main>
  )
}
