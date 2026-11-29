'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { CRENEAUX, JOUR_LABEL, NIVEAU_LABEL, creneauOf, jourTypeOf, type CreneauId, type JourType, type Niveau, type Profil, type Sens } from '@/lib/sila-previsions'

export const NIVEAU_CELL: Record<Niveau, string> = {
  fluide: 'bg-fluide text-primary-foreground',
  ralenti: 'bg-modere text-primary-foreground',
  sature: 'bg-dense text-primary-foreground',
}

export const NIVEAU_SOFT: Record<Niveau, string> = {
  fluide: 'bg-fluide-soft text-fluide',
  ralenti: 'bg-modere-soft text-modere',
  sature: 'bg-dense-soft text-dense',
}

export function NiveauBadge({ niveau, className }: { niveau: Niveau; className?: string }) {
  return <span className={cn('inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold', NIVEAU_SOFT[niveau], className)}>{NIVEAU_LABEL[niveau]}</span>
}

export function useMaintenant() {
  const [now, setNow] = useState<{ jour: JourType; creneau: CreneauId | null } | null>(null)
  useEffect(() => {
    const tick = () => {
      const d = new Date()
      setNow({ jour: jourTypeOf(d), creneau: creneauOf(d) })
    }
    tick()
    const t = setInterval(tick, 60_000)
    return () => clearInterval(t)
  }, [])
  return now
}

export function SensToggle({ value, onChange, labels }: { value: Sens; onChange: (s: Sens) => void; labels: Record<Sens, string> }) {
  return (
    <div role="tablist" aria-label="Sens de circulation" className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
      {(['aller', 'retour'] as const).map((s) => (
        <button
          key={s}
          role="tab"
          type="button"
          aria-selected={value === s}
          onClick={() => onChange(s)}
          className={cn(
            'flex min-h-11 flex-col items-center justify-center rounded-xl px-2 py-1 text-sm font-semibold transition',
            value === s ? 'bg-primary text-primary-foreground shadow-lift' : 'text-muted-foreground',
          )}
        >
          <span>{s === 'aller' ? 'Sens aller' : 'Sens retour'}</span>
          <span className={cn('max-w-full truncate text-[11px] font-medium', value === s ? 'opacity-90' : '')}>{labels[s]}</span>
        </button>
      ))}
    </div>
  )
}

export function ProfilGrid({ profil, current }: { profil: Profil; current?: { jour: JourType; creneau: CreneauId | null } | null }) {
  const jours = Object.keys(JOUR_LABEL) as JourType[]
  return (
    <div className="no-scrollbar -mx-4 overflow-x-auto px-4">
      <table className="w-full min-w-[22rem] border-separate border-spacing-1 text-center">
        <caption className="sr-only">Profil horaire prévisionnel par type de jour</caption>
        <thead>
          <tr>
            <th scope="col" className="w-20 text-left text-[11px] font-medium text-muted-foreground">
              <span className="sr-only">Jour</span>
            </th>
            {CRENEAUX.map((c) => (
              <th key={c.id} scope="col" className="text-[11px] font-medium tabular-nums text-muted-foreground">
                {c.id.replace('-', '–')}h
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {jours.map((j) => (
            <tr key={j}>
              <th scope="row" className="pr-1 text-left text-xs font-semibold">
                {JOUR_LABEL[j]}
              </th>
              {CRENEAUX.map((c) => {
                const n = profil[j][c.id]
                const isNow = current?.jour === j && current.creneau === c.id
                return (
                  <td key={c.id} className="p-0">
                    <span
                      title={`${JOUR_LABEL[j]} ${c.id}h : ${NIVEAU_LABEL[n]}`}
                      className={cn(
                        'flex h-9 items-center justify-center rounded-lg text-[10px] font-bold',
                        NIVEAU_CELL[n],
                        isNow && 'ring-2 ring-foreground ring-offset-2 ring-offset-card',
                      )}
                    >
                      <span className="sr-only">{NIVEAU_LABEL[n]}</span>
                      <span aria-hidden>{n === 'fluide' ? 'F' : n === 'ralenti' ? 'R' : 'S'}</span>
                    </span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Legende() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {(['fluide', 'ralenti', 'sature'] as const).map((n) => (
        <span key={n} className="flex items-center gap-1.5">
          <span aria-hidden className={cn('size-3 rounded', NIVEAU_CELL[n])} />
          {NIVEAU_LABEL[n]}
        </span>
      ))}
      <span className="flex items-center gap-1.5">
        <span aria-hidden className="size-3 rounded ring-2 ring-foreground" />
        Maintenant
      </span>
    </div>
  )
}
