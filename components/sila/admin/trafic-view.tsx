'use client'

import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Check, Gauge, MapPin, Route, Users } from 'lucide-react'
import type { Anomalie, AxeAdmin } from '@/lib/admin-extra'
import { formatCompact, formatNombre, formatRelative } from '@/lib/admin-format'
import { TRONCONS } from '@/lib/sila-network'
import { SilaMap } from '@/components/sila/map/sila-map'
import { Badge, Btn, Card, CHART_AXIS, ChartTip, EmptyState, Kpi, PageHeader, ProgressBar, SearchField, SectionTitle, SelectField, Switch, TableWrap, Td, Th, useToast } from './ui'

const ETAT = { fluide: { label: 'Fluide', tone: 'green' }, modere: { label: 'Modéré', tone: 'amber' }, dense: { label: 'Dense', tone: 'red' } } as const
const GRAVITE = { faible: { label: 'Faible', tone: 'neutral' }, moyenne: { label: 'Moyenne', tone: 'amber' }, elevee: { label: 'Élevée', tone: 'red' } } as const

type Stats = {
  collectes: { jour: string; km: number; contributeurs: number }[]
  algo: { jour: string; precision: number; erreurMin: number }[]
  anomalies: Anomalie[]
}

export function TraficView({ axes: initial, stats }: { axes: AxeAdmin[]; stats: Stats }) {
  const toast = useToast()
  const [axes, setAxes] = useState(initial)
  const [anomalies, setAnomalies] = useState(stats.anomalies)
  const [q, setQ] = useState('')
  const [etat, setEtat] = useState('tous')

  const lines = useMemo(() => TRONCONS.flatMap((t) => t.segments.map((s) => ({ path: s.trace, etat: t.etat, weight: 4 }))), [])
  const filtered = axes.filter((a) => (etat === 'tous' || a.etat === etat) && (!q.trim() || `${a.nom} ${a.groupe} ${a.code}`.toLowerCase().includes(q.trim().toLowerCase())))

  const totalKm = axes.reduce((s, a) => s + a.kmCollectes, 0)
  const contributeurs = Math.max(...stats.collectes.map((c) => c.contributeurs))
  const calibrationMoy = Math.round(axes.reduce((s, a) => s + a.calibration, 0) / axes.length)
  const precision = stats.algo[stats.algo.length - 1].precision

  return (
    <>
      <PageHeader title="Trafic et données" description="Carte des axes, collecte des contributeurs, calibration et qualité de l’algorithme." />

      <section className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4" aria-label="Indicateurs">
        <Kpi label="Axes suivis" value={formatNombre(axes.length)} icon={Route} delta={4.8} spark={[40, 42, 44, 45, 46, 48, axes.length]} />
        <Kpi label="Kilomètres collectés" value={`${formatCompact(totalKm)} km`} icon={MapPin} delta={11.2} spark={stats.collectes.map((c) => c.km)} delay={40} />
        <Kpi label="Contributeurs (pic)" value={formatNombre(contributeurs)} icon={Users} delta={7.5} spark={stats.collectes.map((c) => c.contributeurs)} delay={80} />
        <Kpi label="Précision de l’algorithme" value={`${precision.toFixed(1).replace('.', ',')} %`} icon={Gauge} delta={1.9} spark={stats.algo.map((a) => a.precision)} delay={120} />
      </section>

      <Card className="mt-6 overflow-hidden">
        <SectionTitle title="Carte du trafic" hint="État actuel de chaque tronçon à Conakry" action={<MapLegend />} />
        <div className="relative z-0 mt-3 h-[340px] border-t md:h-[440px]">
          <SilaMap center={[9.6, -13.63]} zoom={12} lines={lines} interactive />
        </div>
      </Card>

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Collecte quotidienne" hint="Kilomètres collectés sur 14 jours" />
          <div className="h-60 px-2 pb-4 pt-4 md:px-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.collectes} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="jour" tick={CHART_AXIS} tickLine={false} axisLine={false} interval={2} />
                <YAxis tick={CHART_AXIS} tickLine={false} axisLine={false} width={40} tickFormatter={(v) => formatCompact(Number(v))} />
                <Tooltip content={<ChartTip format={(v) => `${formatNombre(v)} km`} />} cursor={{ fill: 'var(--muted)' }} />
                <Bar name="Kilomètres" dataKey="km" fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <SectionTitle title="Performance de l’algorithme" hint="Précision des prévisions de durée" />
          <div className="h-60 px-2 pb-4 pt-4 md:px-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.algo} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="jour" tick={CHART_AXIS} tickLine={false} axisLine={false} interval={2} />
                <YAxis tick={CHART_AXIS} tickLine={false} axisLine={false} width={36} domain={[80, 100]} unit=" %" />
                <Tooltip content={<ChartTip format={(v) => `${v.toFixed(1).replace('.', ',')} %`} />} cursor={{ stroke: 'var(--border)' }} />
                <Line type="monotone" name="Précision" dataKey="precision" stroke="var(--chart-2)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>

      <Card className="mt-6">
        <SectionTitle title="Anomalies détectées" hint={`${anomalies.filter((a) => !a.traitee).length} à traiter`} />
        <ul className="mt-2 divide-y px-5 pb-2">
          {anomalies.map((a) => (
            <li key={a.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">{a.type}</p>
                  <Badge tone={GRAVITE[a.gravite].tone}>{GRAVITE[a.gravite].label}</Badge>
                  {a.traitee && <Badge tone="green">Traitée</Badge>}
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground">{a.detail}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {a.axe} · {formatRelative(a.date)}
                </p>
              </div>
              {!a.traitee && (
                <Btn
                  size="sm"
                  onClick={() => {
                    setAnomalies((l) => l.map((x) => (x.id === a.id ? { ...x, traitee: true } : x)))
                    toast('Anomalie marquée comme traitée')
                  }}
                >
                  <Check className="size-4" /> Marquer traitée
                </Btn>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mt-6">
        <SectionTitle title="Axes et calibration" hint={`Calibration moyenne : ${calibrationMoy} %`} />
        <div className="grid gap-3 p-4 sm:grid-cols-2">
          <SearchField value={q} onChange={setQ} placeholder="Rechercher un axe" />
          <SelectField label="État du trafic" value={etat} onChange={setEtat} options={[{ value: 'tous', label: 'Tous les états' }, { value: 'fluide', label: 'Fluide' }, { value: 'modere', label: 'Modéré' }, { value: 'dense', label: 'Dense' }]} />
        </div>
        {filtered.length === 0 ? (
          <EmptyState title="Aucun axe trouvé" description="Aucun axe ne correspond à cette recherche." />
        ) : (
          <TableWrap>
            <table className="w-full border-t">
              <thead className="bg-muted/40">
                <tr>
                  <Th>Axe</Th>
                  <Th>État</Th>
                  <Th className="hidden md:table-cell">Contributeurs</Th>
                  <Th className="hidden lg:table-cell">Dernière collecte</Th>
                  <Th>Calibration</Th>
                  <Th className="text-right">Suivi</Th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map((a) => (
                  <tr key={a.code}>
                    <Td>
                      <span className="block font-medium">{a.nom}</span>
                      <span className="block text-xs text-muted-foreground">
                        {a.code} · {a.groupe} · {a.distance} km
                      </span>
                    </Td>
                    <Td>
                      <Badge tone={ETAT[a.etat].tone}>{ETAT[a.etat].label}</Badge>
                    </Td>
                    <Td className="hidden tabular-nums md:table-cell">{a.contributeurs}</Td>
                    <Td className="hidden text-muted-foreground lg:table-cell">{formatRelative(a.derniereCollecte)}</Td>
                    <Td className="min-w-28">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={a.calibration} className="w-16" />
                        <span className="text-xs tabular-nums text-muted-foreground">{a.calibration} %</span>
                      </div>
                    </Td>
                    <Td className="text-right">
                      <Switch
                        checked={a.instrumente}
                        label={`Suivi de l’axe ${a.nom}`}
                        onChange={(v) => {
                          setAxes((l) => l.map((x) => (x.code === a.code ? { ...x, instrumente: v } : x)))
                          toast(v ? 'Collecte activée sur cet axe' : 'Collecte désactivée sur cet axe')
                        }}
                      />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>
    </>
  )
}

function MapLegend() {
  return (
    <ul className="flex items-center gap-3 text-xs text-muted-foreground">
      {[
        ['bg-fluide', 'Fluide'],
        ['bg-modere', 'Modéré'],
        ['bg-dense', 'Dense'],
      ].map(([c, l]) => (
        <li key={l} className="flex items-center gap-1.5">
          <span className={`size-2 rounded-full ${c}`} aria-hidden />
          {l}
        </li>
      ))}
    </ul>
  )
}
