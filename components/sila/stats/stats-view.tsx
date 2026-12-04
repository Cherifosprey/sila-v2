'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { ArrowRight, Clock, FlaskConical, Gauge, Route } from 'lucide-react'
import { Chip, DemoBadge, EmptyState, PageHeader, TrafficBadge } from '@/components/sila/primitives'
import { STATS_WEEK, STATS_YEAR, TRAJETS } from '@/lib/sila-data'
import { FuelAnalysis } from '@/components/sila/stats/fuel-analysis'
import { StatsLocked } from '@/components/sila/stats/stats-locked'
import { useSila } from '@/components/sila/sila-provider'
import { useModeDemo } from '@/lib/use-mode-demo'
import { fetcher } from '@/lib/flotte-fetch'
import type { Statistiques } from '@/lib/statistiques-types'

export function StatsView() {
  const { plan, ready } = useSila()

  if (!ready) return <main className="min-h-dvh" aria-busy="true" />
  if (plan === 'standard') return <StatsLocked />

  return <StatsContent />
}

function StatsContent() {
  const [periode, setPeriode] = useState<'semaine' | 'annee'>('semaine')
  const { data, error } = useSWR<Statistiques>('/api/statistiques', fetcher)
  const mode = useModeDemo()

  const serie = data ? (periode === 'semaine' ? data.semaine : data.annee) : []
  const data0 = serie.map((p) => ({ x: p.x, km: p.km, minutes: p.minutes }))
  const totalKm = data0.reduce((s, d) => s + d.km, 0)
  const totalMin = data0.reduce((s, d) => s + d.minutes, 0)
  const moyenne = totalMin > 0 ? Math.round((totalKm / (totalMin / 60)) * 10) / 10 : 0
  const vide = !!data && data.total.trajets === 0

  return (
    <main className="flex flex-col gap-5 pb-32">
      <PageHeader title="Statistiques" subtitle="Vos déplacements à Conakry" />

      <div className="flex gap-2 px-4" role="group" aria-label="Période">
        <Chip active={periode === 'semaine'} onClick={() => setPeriode('semaine')}>Cette semaine</Chip>
        <Chip active={periode === 'annee'} onClick={() => setPeriode('annee')}>Cette année</Chip>
      </div>

      {error ? (
        <p className="mx-4 rounded-2xl bg-destructive/10 p-4 text-sm font-medium text-destructive">
          Impossible de charger vos statistiques pour le moment.
        </p>
      ) : !data ? (
        <div className="mx-4 h-64 animate-pulse rounded-3xl bg-muted" aria-busy="true" />
      ) : (
        <>
          <section className="mx-4 flex flex-col gap-4 rounded-3xl bg-deep p-5 text-deep-foreground shadow-lift">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-deep-foreground/70">Distance parcourue</p>
                <p className="font-display text-4xl font-bold">
                  {totalKm.toLocaleString('fr-FR')} <span className="text-lg font-semibold">km</span>
                </p>
                <p className="mt-1 text-xs text-deep-foreground/60">
                  Mesures réelles enregistrées avec « Je bouge » · {data.total.trajets} trajet{data.total.trajets > 1 ? 's' : ''} au total
                </p>
              </div>
            </div>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data0} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                  <XAxis dataKey="x" tickLine={false} axisLine={false} tick={{ fill: 'var(--deep-foreground)', opacity: 0.7, fontSize: 12 }} interval={0} />
                  <Tooltip
                    cursor={{ fill: 'transparent' }}
                    contentStyle={{ background: 'var(--card)', color: 'var(--card-foreground)', borderRadius: 12, border: 'none' }}
                    formatter={(v) => [`${v} km`, 'Distance']}
                  />
                  <Bar dataKey="km" fill="var(--primary)" radius={[8, 8, 8, 8]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {vide && (
            <div className="mx-4">
              <EmptyState
                icon={<Route className="size-6" aria-hidden />}
                title="Aucun déplacement enregistré"
                message="Vos statistiques commencent à zéro. Activez « Je bouge » pour enregistrer vos trajets réels."
              />
            </div>
          )}

          <ul className="grid grid-cols-2 gap-3 px-4">
            <Stat icon={<Clock className="size-5" />} label="Temps sur la route" value={`${Math.floor(totalMin / 60)} h ${totalMin % 60} min`} />
            <Stat icon={<Gauge className="size-5" />} label="Vitesse moyenne" value={`${moyenne.toLocaleString('fr-FR')} km/h`} />
          </ul>

          <FuelAnalysis data={data0} periodeLabel={periode === 'semaine' ? 'cette semaine' : 'cette année'} />

          <section className="flex flex-col gap-3 px-4">
            <h2 className="text-lg font-bold">Trajets récents</h2>
            {data.recents.length === 0 ? (
              <p className="rounded-3xl bg-card p-4 text-sm text-muted-foreground shadow-soft">Aucun trajet enregistré pour le moment.</p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {data.recents.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary">
                      <Route className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">Trajet enregistré</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(t.debut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} · {t.minutes} min · {t.km.toLocaleString('fr-FR')} km
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {mode.actif && <EspaceDemonstration />}
    </main>
  )
}

/** Espace séparé : jamais mélangé aux données personnelles. */
function EspaceDemonstration() {
  const totalKm = STATS_WEEK.reduce((s, d) => s + d.km, 0)
  return (
    <section aria-labelledby="demo-titre" className="mx-4 flex flex-col gap-3 rounded-3xl border-2 border-dashed border-border p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="demo-titre" className="flex items-center gap-2 font-bold">
          <FlaskConical className="size-4 text-muted-foreground" aria-hidden /> Espace démonstration
        </h2>
        <DemoBadge label="Données fictives" />
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Pour les présentations commerciales uniquement. Ces chiffres ne proviennent d’aucun déplacement et ne sont pas rattachés à votre compte.
      </p>
      <div className="h-32">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={STATS_WEEK.map((d) => ({ x: d.jour, km: d.km }))} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
            <XAxis dataKey="x" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} interval={0} />
            <Bar dataKey="km" fill="var(--muted-foreground)" radius={[6, 6, 6, 6]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-muted-foreground">{totalKm} km simulés sur la semaine · {STATS_YEAR.length} mois d’historique de démonstration</p>
      <ul className="flex flex-col gap-2">
        {TRAJETS.map((t) => (
          <li key={t.id} className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                {t.de} <ArrowRight className="size-3.5" aria-label="vers" /> {t.a}
              </p>
              <p className="text-xs text-muted-foreground">{t.date} · {t.duree} min · {t.distance.toLocaleString('fr-FR')} km</p>
            </div>
            <TrafficBadge etat={t.etat} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <li className="flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft">
      <span className="text-primary">{icon}</span>
      <span className="text-xl font-bold">{value}</span>
      <span className="text-sm text-muted-foreground">{label}</span>
    </li>
  )
}
