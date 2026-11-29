import { Navigation } from 'lucide-react'
import { DemoBadge } from '@/components/sila/primitives'
import { STATS_WEEK, VALEUR_MINUTE_GNF } from '@/lib/sila-data'

const gnf = new Intl.NumberFormat('fr-FR')

export function SavingsCard() {
  const minutes = STATS_WEEK.reduce((s, d) => s + d.gainMin, 0)
  const montant = minutes * VALEUR_MINUTE_GNF

  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-deep p-5 text-deep-foreground shadow-lift" aria-labelledby="economies-title">
      <div className="flex items-start justify-between gap-2">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-deep-foreground/10 text-gold">
          <Navigation className="size-5" aria-hidden />
        </span>
        <DemoBadge label="Estimation" />
      </div>
      <h3 id="economies-title" className="text-sm font-semibold text-deep-foreground/70">
        Votre économie depuis le début de la semaine
      </h3>
      <p className="font-display text-4xl font-bold tabular-nums">
        {gnf.format(montant)} <span className="text-lg font-semibold">GNF</span>
      </p>
      <p className="text-sm leading-relaxed text-deep-foreground/80 text-pretty">
        Depuis le début de la semaine, grâce à l’utilisation de Sila, vous avez économisé{' '}
        <span className="font-semibold text-deep-foreground">{minutes} min</span> de trajet, soit environ{' '}
        <span className="font-semibold text-deep-foreground">{gnf.format(montant)} GNF</span>, en utilisant les itinéraires.
      </p>
      <p className="text-xs leading-relaxed text-deep-foreground/60">
        Estimation : {gnf.format(VALEUR_MINUTE_GNF)} GNF par minute gagnée (carburant et temps).
      </p>
    </section>
  )
}
