'use client'

import Link from 'next/link'
import { ArrowRight, ChevronRight, Route } from 'lucide-react'
import { PageHeader, TrafficBadge } from '@/components/sila/primitives'
import {
  CRENEAUX,
  JOUR_LABEL,
  NIVEAU_ETAT,
  NIVEAU_LABEL,
  PREVISIONS,
  creneauOf,
  jourTypeOf,
  libelleSens,
  type AxePrevision,
  type CreneauId,
  type JourType,
  type Niveau,
  type Sens,
} from '@/lib/sila-previsions'

function niveauActuel(axe: AxePrevision, sens: Sens, jour: JourType, creneau: CreneauId | null): Niveau {
  return creneau ? axe.profils[sens][jour][creneau] : 'fluide'
}

export function AxesList() {
  const now = new Date()
  const jour = jourTypeOf(now)
  const creneau = creneauOf(now)
  const plage = CRENEAUX.find((c) => c.id === creneau)
  const moment = plage ? `${plage.start} h – ${plage.end} h` : 'Hors heures de pointe'

  return (
    <main className="flex flex-col gap-5 pb-32">
      <PageHeader
        title="Axes de circulation"
        subtitle={`${PREVISIONS.length} axes · aller et retour`}
        icon={<Route className="size-5" aria-hidden />}
      />

      <p className="px-5 text-base text-muted-foreground" suppressHydrationWarning>
        {JOUR_LABEL[jour]} · {moment}
      </p>

      <ul className="flex flex-col gap-3 px-4">
        {PREVISIONS.map((axe) => (
          <AxeCard key={axe.id} axe={axe} jour={jour} creneau={creneau} />
        ))}
      </ul>
    </main>
  )
}

function AxeCard({ axe, jour, creneau }: { axe: AxePrevision; jour: JourType; creneau: CreneauId | null }) {
  return (
    <li>
      <Link
        href={`/previsions/${axe.id}`}
        className="flex flex-col overflow-hidden rounded-2xl bg-card shadow-soft transition active:scale-[0.99]"
      >
        <div className="flex items-center gap-3 px-4 pt-3 pb-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
            {axe.numero}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-bold leading-snug text-pretty">
              {axe.depart} ↔ {axe.arrivee}
            </span>
            {axe.via && <span className="block text-xs text-muted-foreground">Via {axe.via}</span>}
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </div>

        <div className="flex flex-col border-t border-border">
          {(['aller', 'retour'] as const).map((sens) => (
            <SensRow key={sens} axe={axe} sens={sens} niveau={niveauActuel(axe, sens, jour, creneau)} />
          ))}
        </div>
      </Link>
    </li>
  )
}

function SensRow({ axe, sens, niveau }: { axe: AxePrevision; sens: Sens; niveau: Niveau }) {
  const { de, a } = libelleSens(axe, sens)
  return (
    <div className="flex min-h-11 items-center gap-3 border-b border-border px-4 py-2 last:border-0">
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {sens === 'aller' ? 'Aller' : 'Retour'}
        </span>
        <span className="flex flex-wrap items-center gap-x-1 text-sm font-medium leading-snug">
          {de}
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          {a}
        </span>
      </span>
      <TrafficBadge etat={NIVEAU_ETAT[niveau]} label={NIVEAU_LABEL[niveau]} className="shrink-0" />
    </div>
  )
}
