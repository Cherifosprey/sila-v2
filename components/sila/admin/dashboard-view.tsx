'use client'

import Link from 'next/link'
import { Activity, Banknote, CircleAlert, CreditCard, Gauge, Globe, Radio, Route, UserPlus, Users, Wallet } from 'lucide-react'
import type { Evenement } from '@/lib/admin-data'
import type { KpiData, Plage, PointCroissance, ServiceStatus } from '@/lib/admin-extra'
import { formatCompact, formatNombre, formatRelative } from '@/lib/admin-format'
import { GrowthChart } from './growth-chart'
import { Badge, Card, Dot, Kpi, PageHeader, SectionTitle } from './ui'

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  users: Users,
  activity: Activity,
  userplus: UserPlus,
  radio: Radio,
  card: CreditCard,
  wallet: Wallet,
  banknote: Banknote,
  route: Route,
  gauge: Gauge,
  globe: Globe,
  alert: CircleAlert,
}

function formatKpi(k: KpiData) {
  if (k.format === 'gnf') return `${formatCompact(k.value)} GNF`
  if (k.format === 'km') return `${formatCompact(k.value)} km`
  return formatNombre(k.value)
}

const STATUT: Record<ServiceStatus['statut'], { label: string; tone: 'green' | 'amber' | 'red' }> = {
  ok: { label: 'Opérationnel', tone: 'green' },
  degrade: { label: 'Dégradé', tone: 'amber' },
  panne: { label: 'En panne', tone: 'red' },
}

export function DashboardView({ kpis, series, events, services }: { kpis: KpiData[]; series: Record<Plage, PointCroissance[]>; events: Evenement[]; services: ServiceStatus[] }) {
  const allOk = services.every((s) => s.statut === 'ok')
  return (
    <>
      <PageHeader title="Tableau de bord" description="Vue globale de la plateforme Sila : utilisateurs, revenus, collecte de données et état des services." />

      <section aria-label="Indicateurs clés" className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
        {kpis.map((k, i) => (
          <Kpi key={k.id} label={k.label} value={formatKpi(k)} delta={k.delta} spark={k.spark} icon={ICONS[k.icon] ?? Users} delay={i * 40} inverse={k.id === 'signalements'} />
        ))}
      </section>

      <section className="mt-6 grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <GrowthChart series={series} />
        </div>
        <Card>
          <SectionTitle
            title="État de la plateforme"
            action={<Badge tone={allOk ? 'green' : 'amber'}>{allOk ? 'Tout fonctionne' : 'Attention requise'}</Badge>}
          />
          <ul className="mt-3 divide-y px-5 pb-2">
            {services.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Dot tone={STATUT[s.statut].tone} />
                  <span className="truncate text-sm">{s.nom}</span>
                </div>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{s.latenceMs} ms</span>
              </li>
            ))}
          </ul>
          <div className="border-t px-5 py-3">
            <Link href="/admin/monitoring" className="inline-flex min-h-10 items-center text-sm font-medium text-primary">
              Ouvrir le monitoring
            </Link>
          </div>
        </Card>
      </section>

      <section className="mt-6">
        <Card>
          <SectionTitle title="Activité récente" hint="Les derniers événements importants" />
          <ul className="mt-3 divide-y px-5 pb-2">
            {events.map((e) => (
              <li key={e.id} className="flex items-start gap-3 py-3.5">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                  {e.utilisateur
                    .split(' ')
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join('')}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    <span className="font-medium">{e.utilisateur}</span> <span className="text-muted-foreground">{e.action}</span>
                  </p>
                  <p className="truncate text-sm text-muted-foreground">{e.detail}</p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{formatRelative(e.date)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </>
  )
}
