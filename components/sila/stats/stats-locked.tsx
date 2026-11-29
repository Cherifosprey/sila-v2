import Link from 'next/link'
import { Check, Lock } from 'lucide-react'
import { PageHeader } from '@/components/sila/primitives'

const INCLUS = [
  'Distance, temps sur la route et vitesse moyenne',
  'Analyses de vos dépenses de carburant en GNF',
  'Temps et argent économisés grâce aux itinéraires',
  'Rapport à envoyer par WhatsApp, SMS ou e-mail',
]

export function StatsLocked() {
  return (
    <main className="flex flex-col gap-5 pb-32">
      <PageHeader title="Statistiques" subtitle="Réservées à Sila Ultime" />

      <section className="mx-4 flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft" aria-labelledby="stats-locked-title">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-primary">
          <Lock className="size-6" aria-hidden />
        </span>
        <div className="flex flex-col gap-1.5">
          <h2 id="stats-locked-title" className="text-xl font-bold text-balance">
            Payez d’abord l’abonnement Ultime pour accéder aux statistiques
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
            Avec Sila Standard, les statistiques et les analyses ne sont pas disponibles. Passez à Sila Ultime pour les débloquer tout de suite.
          </p>
        </div>

        <ul className="flex flex-col gap-2 text-sm">
          {INCLUS.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              {item}
            </li>
          ))}
        </ul>

        <Link
          href="/abonnements"
          className="flex min-h-12 items-center justify-center rounded-2xl bg-primary px-4 font-semibold text-primary-foreground shadow-lift active:scale-[0.98]"
        >
          Passer à Sila Ultime · 50 000 GNF /mois
        </Link>
      </section>
    </main>
  )
}
