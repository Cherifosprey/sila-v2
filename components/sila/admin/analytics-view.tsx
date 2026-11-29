'use client'

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Percent, Repeat, TrendingDown, Wallet } from 'lucide-react'
import type { Plage, PointCroissance } from '@/lib/admin-extra'
import { formatCompact, formatGnf, formatNombre } from '@/lib/admin-format'
import { GrowthChart } from './growth-chart'
import { Card, CHART_AXIS, ChartTip, Kpi, PageHeader, ProgressBar, SectionTitle } from './ui'

type Analytics = {
  conversion: number
  mrr: number
  renouvellement: number
  resiliation: number
  usageFonctions: { nom: string; sessions: number }[]
  activiteQuotidienne: { jour: string; actifs: number }[]
  parAbonnement: { nom: string; abonnes: number; revenus: number }[]
  parPays: { nom: string; utilisateurs: number; revenus: number }[]
  parVille: { nom: string; utilisateurs: number; revenus: number }[]
}

export function AnalyticsView({ data, series }: { data: Analytics; series: Record<Plage, PointCroissance[]> }) {
  const maxVille = Math.max(...data.parVille.map((v) => v.utilisateurs), 1)
  const maxPays = Math.max(...data.parPays.map((v) => v.utilisateurs), 1)
  return (
    <>
      <PageHeader title="Analytics" description="Croissance, conversion, rétention et usage des fonctionnalités." />

      <section className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4" aria-label="Indicateurs">
        <Kpi label="Conversion en payant" value={`${data.conversion.toFixed(1).replace('.', ',')} %`} icon={Percent} delta={2.4} spark={[8, 9, 9, 10, 11, 11, 12, 13]} />
        <Kpi label="Revenu mensuel récurrent" value={`${formatCompact(data.mrr)} GNF`} icon={Wallet} delta={9.6} spark={series.mois.map((p) => p.revenus)} delay={40} />
        <Kpi label="Renouvellement" value={`${data.renouvellement.toFixed(1).replace('.', ',')} %`} icon={Repeat} delta={1.3} spark={[76, 77, 79, 78, 80, 81, 81]} delay={80} />
        <Kpi label="Résiliation" value={`${data.resiliation.toFixed(1).replace('.', ',')} %`} icon={TrendingDown} delta={-0.8} spark={[8, 7.6, 7.4, 7, 6.8, 6.4, 6.2]} delay={120} inverse />
      </section>

      <section className="mt-6">
        <GrowthChart series={series} title="Croissance" />
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Utilisateurs actifs par jour" hint="30 derniers jours" />
          <div className="h-64 px-2 pb-4 pt-4 md:px-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.activiteQuotidienne} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="dau-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="jour" tick={CHART_AXIS} tickLine={false} axisLine={false} interval={6} />
                <YAxis tick={CHART_AXIS} tickLine={false} axisLine={false} width={32} />
                <Tooltip content={<ChartTip format={(v) => formatNombre(v)} />} cursor={{ stroke: 'var(--border)' }} />
                <Area type="monotone" name="Actifs" dataKey="actifs" stroke="var(--chart-2)" strokeWidth={2} fill="url(#dau-fill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <SectionTitle title="Fonctionnalités les plus utilisées" hint="Sessions sur 30 jours" />
          <div className="h-64 px-2 pb-4 pt-4 md:px-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.usageFonctions} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 8 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tick={CHART_AXIS} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="nom" tick={CHART_AXIS} tickLine={false} axisLine={false} width={92} />
                <Tooltip content={<ChartTip format={(v) => formatNombre(v)} />} cursor={{ fill: 'var(--muted)' }} />
                <Bar name="Sessions" dataKey="sessions" radius={[0, 8, 8, 0]} maxBarSize={22}>
                  {data.usageFonctions.map((_, i) => (
                    <Cell key={i} fill={i === 0 ? 'var(--primary)' : 'var(--chart-3)'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <SectionTitle title="Par abonnement" />
          <ul className="divide-y px-5 pb-2">
            {data.parAbonnement.map((a) => (
              <li key={a.nom} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-medium">{a.nom}</p>
                  <p className="text-xs text-muted-foreground">{formatNombre(a.abonnes)} abonnés</p>
                </div>
                <span className="font-medium tabular-nums">{formatGnf(a.revenus)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <SectionTitle title="Par pays" />
          <ul className="flex flex-col gap-4 px-5 pb-5 pt-4">
            {data.parPays.map((p) => (
              <li key={p.nom}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span>{p.nom}</span>
                  <span className="tabular-nums text-muted-foreground">{formatNombre(p.utilisateurs)}</span>
                </div>
                <ProgressBar value={(p.utilisateurs / maxPays) * 100} />
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <SectionTitle title="Par ville" />
          <ul className="flex flex-col gap-4 px-5 pb-5 pt-4">
            {data.parVille.map((p) => (
              <li key={p.nom}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span>{p.nom}</span>
                  <span className="tabular-nums text-muted-foreground">{formatNombre(p.utilisateurs)}</span>
                </div>
                <ProgressBar value={(p.utilisateurs / maxVille) * 100} />
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </>
  )
}
