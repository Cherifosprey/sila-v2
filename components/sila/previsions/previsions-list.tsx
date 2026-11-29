'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ArrowLeftRight, ChevronRight, Info, Search, TrendingUp } from 'lucide-react'
import { Chip, EmptyState, PageHeader } from '@/components/sila/primitives'
import { NiveauBadge, SensToggle, useMaintenant } from '@/components/sila/previsions/prevision-ui'
import {
  AXES_ATTENDUS,
  AXES_MANQUANTS,
  FACTEUR_COURT,
  JOUR_LABEL,
  PREVISIONS,
  libelleSens,
  type Facteur,
  type Niveau,
  type Sens,
} from '@/lib/sila-previsions'

const FILTRES: Facteur[] = ['central', 'commercial', 'meteo', 'alerte']

export function PrevisionsList() {
  const now = useMaintenant()
  const [sens, setSens] = useState<Sens>('aller')
  const [facteur, setFacteur] = useState<Facteur | null>(null)
  const [q, setQ] = useState('')

  const list = useMemo(() => {
    const query = q.trim().toLowerCase()
    return PREVISIONS.filter((p) => !facteur || p.facteurs.includes(facteur)).filter(
      (p) => !query || `${p.numero} ${p.depart} ${p.arrivee} ${p.via ?? ''}`.toLowerCase().includes(query),
    )
  }, [facteur, q])

  const niveauNow = (p: (typeof PREVISIONS)[number]): Niveau | null =>
    now?.creneau ? p.profils[sens][now.jour][now.creneau] : null

  const counts = useMemo(() => {
    const c = { fluide: 0, ralenti: 0, sature: 0 }
    if (!now?.creneau) return null
    for (const p of PREVISIONS) c[p.profils[sens][now.jour][now.creneau]]++
    return c
  }, [now, sens])

  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader
        title="Prévisions par axe"
        subtitle={`${PREVISIONS.length} axes · aller et retour`}
        back="/axes"
        icon={<TrendingUp className="size-5" aria-hidden />}
      />

      <section aria-label="Situation prévue maintenant" className="mx-4 flex flex-col gap-3 rounded-3xl bg-primary p-4 text-primary-foreground shadow-lift">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold">
            {now ? (now.creneau ? `${JOUR_LABEL[now.jour]} · créneau ${now.creneau.replace('-', '–')}h` : `${JOUR_LABEL[now.jour]} · hors créneau (22h–6h)`) : 'Chargement…'}
          </p>
          <span className="rounded-full bg-primary-foreground/15 px-2.5 py-1 text-[11px] font-semibold">Prévision estimative</span>
        </div>
        {counts ? (
          <div className="grid grid-cols-3 gap-2 text-center">
            {(['fluide', 'ralenti', 'sature'] as const).map((n) => (
              <div key={n} className="rounded-2xl bg-primary-foreground/10 py-2">
                <p className="text-xl font-bold tabular-nums">{counts[n]}</p>
                <p className="text-xs opacity-90">{n === 'fluide' ? 'Fluides' : n === 'ralenti' ? 'Ralentis' : 'Saturés'}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm leading-relaxed opacity-90">Circulation généralement fluide la nuit. Consultez le profil horaire de chaque axe.</p>
        )}
      </section>

      <div className="flex flex-col gap-3 px-4">
        <SensToggle value={sens} onChange={setSens} labels={{ aller: 'Départ → arrivée', retour: 'Arrivée → départ' }} />
        <label className="flex min-h-13 items-center gap-3 rounded-2xl bg-card px-4 shadow-soft">
          <Search className="size-5 text-muted-foreground" aria-hidden />
          <span className="sr-only">Rechercher un axe</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Quartier, carrefour ou n° d’axe…"
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
        </label>
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4" role="group" aria-label="Filtrer par facteur">
        <Chip active={!facteur} onClick={() => setFacteur(null)}>
          Tous
        </Chip>
        {FILTRES.map((f) => (
          <Chip key={f} active={facteur === f} onClick={() => setFacteur(facteur === f ? null : f)}>
            {FACTEUR_COURT[f]}
          </Chip>
        ))}
      </div>

      {list.length ? (
        <ul className="mx-4 flex flex-col overflow-hidden rounded-3xl bg-card shadow-soft">
          {list.map((p) => {
            const { de, a } = libelleSens(p, sens)
            const n = niveauNow(p)
            return (
              <li key={p.id} className="border-b border-border last:border-0">
                <Link href={`/previsions/${p.id}?sens=${sens}`} className="flex min-h-16 items-center gap-3 px-4 py-3 transition active:bg-muted">
                  <span className="flex h-9 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-sm font-bold tabular-nums text-primary">{p.id}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {de} → {a}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {p.via ? `via ${p.via} · ` : ''}
                      {p.facteurs.map((f) => FACTEUR_COURT[f]).join(' · ')}
                    </span>
                  </span>
                  {n && <NiveauBadge niveau={n} className="shrink-0" />}
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="px-4">
          <EmptyState icon={<ArrowLeftRight className="size-6" />} title="Aucun axe trouvé" message="Essayez un autre quartier ou retirez le filtre." />
        </div>
      )}

      <aside className="mx-4 flex gap-3 rounded-3xl bg-accent p-4 text-sm leading-relaxed text-accent-foreground">
        <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <p>
          Profils horaires = hypothèses de départ, sans série GPS historique. Ils seront remplacés par des statistiques observées par axe, sens, jour et
          tranche horaire.
          {AXES_MANQUANTS.length > 0 &&
            ` ${PREVISIONS.length}/${AXES_ATTENDUS} axes chargés : axes ${AXES_MANQUANTS.join(', ')} illisibles dans le document reçu.`}
        </p>
      </aside>
    </main>
  )
}
