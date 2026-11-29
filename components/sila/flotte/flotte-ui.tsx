'use client'

import { Check } from 'lucide-react'
import { ETAPES_DEMANDE, STATUTS_DEMANDE, dateFr, formatGNF, type HistoriqueEntree, type StatutDemande } from '@/lib/flotte-types'
import { cn } from '@/lib/utils'

export function Badge({ statut, className }: { statut: StatutDemande; className?: string }) {
  const s = STATUTS_DEMANDE[statut]
  return <span className={cn('inline-flex min-h-7 shrink-0 items-center rounded-full px-3 text-xs font-semibold', s.className, className)}>{s.label}</span>
}

export function Etapes({ statut }: { statut: StatutDemande }) {
  if (statut === 'refusee') return null
  const courant = ETAPES_DEMANDE.indexOf(statut)
  return (
    <ol className="flex flex-col" aria-label="Avancement de la demande">
      {ETAPES_DEMANDE.map((e, i) => {
        const fait = i < courant
        const actuel = i === courant
        return (
          <li key={e} className="flex items-start gap-3">
            <span className="flex flex-col items-center">
              <span
                className={cn(
                  'flex size-6 items-center justify-center rounded-full text-xs font-bold',
                  fait ? 'bg-primary text-primary-foreground' : actuel ? 'bg-primary/15 text-primary ring-2 ring-primary' : 'bg-muted text-muted-foreground',
                )}
              >
                {fait ? <Check className="size-3.5" aria-hidden /> : i + 1}
              </span>
              {i < ETAPES_DEMANDE.length - 1 && <span className={cn('h-5 w-0.5', fait ? 'bg-primary' : 'bg-muted')} aria-hidden />}
            </span>
            <span className={cn('pt-0.5 text-sm', actuel ? 'font-bold' : fait ? 'text-foreground' : 'text-muted-foreground')}>
              {STATUTS_DEMANDE[e].label}
              {actuel && <span className="sr-only"> (étape actuelle)</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export function Historique({ entrees }: { entrees: HistoriqueEntree[] }) {
  if (entrees.length === 0) return null
  const auteur = { client: 'Client', pro: 'Transporteur', systeme: 'Sila' }
  return (
    <section aria-labelledby="historique-titre" className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
      <h2 id="historique-titre" className="font-bold">
        Historique
      </h2>
      <ol className="flex flex-col gap-3">
        {entrees.map((h, i) => (
          <li key={i} className="flex flex-col gap-1 border-b border-border pb-3 last:border-b-0 last:pb-0">
            <div className="flex items-center justify-between gap-2">
              <Badge statut={h.statut} />
              <span className="text-xs text-muted-foreground">{dateFr(h.createdAt)}</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {auteur[h.auteur]}
              {h.tarifGnf !== null && <> · {formatGNF(h.tarifGnf)}</>}
            </p>
            {h.note && <p className="text-sm leading-relaxed">{h.note}</p>}
          </li>
        ))}
      </ol>
    </section>
  )
}

export function Erreur({ message }: { message: string }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm leading-relaxed text-destructive">
      {message}
    </p>
  )
}

export function ChoixMultiples({
  legende,
  options,
  valeurs,
  onChange,
}: {
  legende: string
  options: string[]
  valeurs: string[]
  onChange: (v: string[]) => void
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-semibold">{legende}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const actif = valeurs.includes(o)
          return (
            <button
              key={o}
              type="button"
              aria-pressed={actif}
              onClick={() => onChange(actif ? valeurs.filter((x) => x !== o) : [...valeurs, o])}
              className={cn(
                'min-h-11 rounded-full px-4 text-sm font-medium transition',
                actif ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground',
              )}
            >
              {o}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
