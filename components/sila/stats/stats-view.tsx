'use client'

import { useState } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { ArrowRight, Clock, Gauge, Route } from 'lucide-react'
import { Chip, DemoBadge, PageHeader, TrafficBadge } from '@/components/sila/primitives'
import { STATS_WEEK, STATS_YEAR, TRAJETS } from '@/lib/sila-data'
import { FuelAnalysis } from '@/components/sila/stats/fuel-analysis'
import { StatsLocked } from '@/components/sila/stats/stats-locked'
import { useSila } from '@/components/sila/sila-provider'

export function StatsView() {
  const { plan, ready } = useSila()

  if (!ready) return <main className="min-h-dvh" aria-busy="true" />
  if (plan === 'standard') return <StatsLocked />

  return <StatsContent />
}

function StatsContent() {
  const [periode, setPeriode] = useState<'semaine' | 'annee'>('semaine')
  const data = periode === 'semaine' ? STATS_WEEK.map((d) => ({ x: d.jour, km: d.km })) : STATS_YEAR.map((d) => ({ x: d.mois, km: d.km }))
  const totalKm = data.reduce((s, d) => s + d.km, 0)
  const totalMin = periode === 'semaine' ? STATS_WEEK.reduce((s, d) => s + d.minutes, 0) : Math.round(totalKm * 2.4)
  const moyenne = Math.round((totalKm / (totalMin / 60)) * 10) / 10

  return (
    <main className="flex flex-col gap-5 pb-32">
      <PageHeader title="Statistiques" subtitle="Vos déplacements à Conakry" />

      <div className="flex gap-2 px-4" role="group" aria-label="Période">
        <Chip active={periode === 'semaine'} onClick={() => setPeriode('semaine')}>Cette semaine</Chip>
        <Chip active={periode === 'annee'} onClick={() => setPeriode('annee')}>Cette année</Chip>
      </div>

      <section className="mx-4 flex flex-col gap-4 rounded-3xl bg-deep p-5 text-deep-foreground shadow-lift">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-deep-foreground/70">Distance parcourue</p>
            <p className="font-display text-4xl font-bold">
              {totalKm.toLocaleString('fr-FR')} <span className="text-lg font-semibold">km</span>
            </p>
          </div>
          <DemoBadge label="Démo" />
        </div>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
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

      <ul className="grid grid-cols-2 gap-3 px-4">
        <Stat icon={<Clock className="size-5" />} label="Temps sur la route" value={`${Math.floor(totalMin / 60)} h ${totalMin % 60} min`} />
        <Stat icon={<Gauge className="size-5" />} label="Vitesse moyenne" value={`${moyenne.toLocaleString('fr-FR')} km/h`} />
      </ul>

      <FuelAnalysis data={data} periodeLabel={periode === 'semaine' ? 'cette semaine' : 'cette année'} />

      <section className="flex flex-col gap-3 px-4">
        <h2 className="text-lg font-bold">Trajets récents</h2>
        <ul className="flex flex-col gap-2.5">
          {TRAJETS.map((t) => (
            <li key={t.id} className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary">
                <Route className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 font-bold">
                  {t.de} <ArrowRight className="size-4" aria-label="vers" /> {t.a}
                </p>
                <p className="text-sm text-muted-foreground">{t.date} · {t.duree} min · {t.distance.toLocaleString('fr-FR')} km</p>
              </div>
              <TrafficBadge etat={t.etat} />
            </li>
          ))}
        </ul>
      </section>
    </main>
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
