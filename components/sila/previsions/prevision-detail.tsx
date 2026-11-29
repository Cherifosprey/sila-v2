'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { AlertTriangle, ChevronLeft, ChevronRight, CloudRain, ShieldQuestion, Target } from 'lucide-react'
import { Legende, NiveauBadge, ProfilGrid, SensToggle, useMaintenant } from '@/components/sila/previsions/prevision-ui'
import {
  AVERTISSEMENT,
  CONFIANCE_LABEL,
  FACTEUR_LABEL,
  NOTE_CONFIANCE,
  OBJECTIF,
  PREVISIONS,
  libelleSens,
  type AxePrevision,
  type Sens,
} from '@/lib/sila-previsions'

export function PrevisionDetail({ prevision: p }: { prevision: AxePrevision }) {
  const searchParams = useSearchParams()
  const [sens, setSens] = useState<Sens>(searchParams.get('sens') === 'retour' ? 'retour' : 'aller')
  const now = useMaintenant()
  const { de, a } = libelleSens(p, sens)
  const niveau = now?.creneau ? p.profils[sens][now.jour][now.creneau] : null
  const idx = PREVISIONS.findIndex((x) => x.id === p.id)
  const prev = PREVISIONS[idx - 1]
  const next = PREVISIONS[idx + 1]

  return (
    <div className="flex flex-col gap-4 px-4">
      <SensToggle value={sens} onChange={setSens} labels={{ aller: `${p.depart} →`, retour: `${p.arrivee} →` }} />

      <section aria-label="Prévision actuelle" className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">Maintenant, dans ce sens</p>
            <p className="text-pretty font-bold">
              {de} → {a}
            </p>
          </div>
          {niveau ? <NiveauBadge niveau={niveau} className="shrink-0" /> : <span className="shrink-0 rounded-lg bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">Nuit</span>}
        </div>
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldQuestion className="size-4 shrink-0" aria-hidden />
          Confiance : <span className="font-semibold text-foreground">{CONFIANCE_LABEL[p.confiance]}</span> · prévision estimative
        </p>
      </section>

      <section aria-labelledby="profil-title" className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
        <div className="flex items-center justify-between gap-2">
          <h2 id="profil-title" className="font-bold">
            Profil horaire
          </h2>
          <span className="text-xs text-muted-foreground">{sens === 'aller' ? 'Sens aller' : 'Sens retour'}</span>
        </div>
        <ProfilGrid profil={p.profils[sens]} current={now} />
        <Legende />
        <p className="text-xs leading-relaxed text-muted-foreground">
          L’aller et le retour sont évalués séparément : ils ne partagent jamais automatiquement le même état.
        </p>
      </section>

      <section aria-labelledby="facteurs-title" className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
        <h2 id="facteurs-title" className="font-bold">
          Facteurs publics à vérifier
        </h2>
        <ul className="flex flex-col gap-2">
          {p.facteurs.map((f) => (
            <li key={f} className="flex gap-3 text-sm leading-relaxed">
              {f === 'meteo' || f === 'alerte' ? (
                <CloudRain className="mt-0.5 size-4 shrink-0 text-modere" aria-hidden />
              ) : (
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              )}
              {FACTEUR_LABEL[f]}
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Méthode" className="flex flex-col gap-2 rounded-3xl bg-accent p-4 text-sm leading-relaxed text-accent-foreground">
        <p>{AVERTISSEMENT}</p>
        <p>{NOTE_CONFIANCE}</p>
        <p className="flex gap-2">
          <Target className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          {OBJECTIF}
        </p>
      </section>

      <nav aria-label="Axes voisins" className="grid grid-cols-2 gap-2">
        {prev ? (
          <Link href={`/previsions/${prev.id}?sens=${sens}`} className="flex min-h-14 items-center gap-2 rounded-2xl bg-card px-3 shadow-soft active:scale-[0.98]">
            <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="min-w-0">
              <span className="block text-[11px] text-muted-foreground">Axe {prev.id}</span>
              <span className="block truncate text-sm font-semibold">{prev.depart}</span>
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/previsions/${next.id}?sens=${sens}`} className="flex min-h-14 items-center justify-end gap-2 rounded-2xl bg-card px-3 text-right shadow-soft active:scale-[0.98]">
            <span className="min-w-0">
              <span className="block text-[11px] text-muted-foreground">Axe {next.id}</span>
              <span className="block truncate text-sm font-semibold">{next.depart}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        )}
      </nav>
    </div>
  )
}
