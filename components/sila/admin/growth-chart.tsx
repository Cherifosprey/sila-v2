'use client'

import { useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Plage, PointCroissance } from '@/lib/admin-extra'
import { formatCompact, formatGnf, formatNombre } from '@/lib/admin-format'
import { Card, CHART_AXIS, ChartTip, Segmented, SectionTitle } from './ui'

type Metrique = 'utilisateurs' | 'nouveaux' | 'revenus' | 'trajets'

const METRIQUES: { value: Metrique; label: string; nom: string }[] = [
  { value: 'utilisateurs', label: 'Utilisateurs', nom: 'Utilisateurs' },
  { value: 'nouveaux', label: 'Inscriptions', nom: 'Nouveaux inscrits' },
  { value: 'revenus', label: 'Revenus', nom: 'Revenus' },
  { value: 'trajets', label: 'Trajets', nom: 'Trajets' },
]

const PLAGES: { value: Plage; label: string }[] = [
  { value: 'jour', label: 'Jour' },
  { value: 'semaine', label: 'Semaine' },
  { value: 'mois', label: 'Mois' },
  { value: 'annee', label: 'Année' },
]

export function GrowthChart({ series, title = 'Croissance de Sila', defaultMetric = 'utilisateurs' }: { series: Record<Plage, PointCroissance[]>; title?: string; defaultMetric?: Metrique }) {
  const [plage, setPlage] = useState<Plage>('mois')
  const [metrique, setMetrique] = useState<Metrique>(defaultMetric)
  const data = series[plage]
  const meta = METRIQUES.find((m) => m.value === metrique)!
  const fmt = (v: number) => (metrique === 'revenus' ? formatGnf(v) : formatNombre(v))

  return (
    <Card>
      <SectionTitle title={title} hint="Évolution sur la période choisie" />
      <div className="flex flex-col gap-3 px-5 pt-4 md:flex-row md:items-center md:justify-between">
        <Segmented label="Indicateur" options={METRIQUES} value={metrique} onChange={setMetrique} />
        <Segmented label="Période" options={PLAGES} value={plage} onChange={setPlage} />
      </div>
      <div className="h-72 px-2 pb-4 pt-4 md:px-4">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="growth-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.25} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tick={CHART_AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" />
            <YAxis tick={CHART_AXIS} tickLine={false} axisLine={false} width={44} tickFormatter={(v) => formatCompact(Number(v))} />
            <Tooltip content={<ChartTip format={(v) => fmt(v)} />} cursor={{ stroke: 'var(--border)' }} />
            <Area type="monotone" name={meta.nom} dataKey={metrique} stroke="var(--primary)" strokeWidth={2} fill="url(#growth-fill)" animationDuration={600} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
