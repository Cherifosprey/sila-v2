'use client'

import { useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Bar, BarChart } from 'recharts'
import { DatabaseBackup, Server, TriangleAlert } from 'lucide-react'
import type { ServiceStatus } from '@/lib/admin-extra'
import { formatRelative } from '@/lib/admin-format'
import { Badge, Btn, Card, CHART_AXIS, ChartTip, Dot, PageHeader, SectionTitle, Switch, useToast } from './ui'

type Monitoring = {
  latence: { heure: string; api: number; db: number }[]
  erreurs: { heure: string; erreurs: number }[]
  incidents: { id: string; titre: string; gravite: string; debut: string; duree: string; resolu: boolean }[]
  sauvegardes: { id: string; type: string; date: string; taille: string; ok: boolean }[]
  versions: { nom: string; version: string; date: string }[]
}

const STATUT = {
  ok: { label: 'Opérationnel', tone: 'green' },
  degrade: { label: 'Dégradé', tone: 'amber' },
  panne: { label: 'En panne', tone: 'red' },
} as const
const GRAVITE = { faible: 'neutral', moyenne: 'amber', elevee: 'red' } as const

export function MonitoringView({ services, data }: { services: ServiceStatus[]; data: Monitoring }) {
  const toast = useToast()
  const [sauvegardes, setSauvegardes] = useState(data.sauvegardes)
  const [enCours, setEnCours] = useState(false)
  const [alertes, setAlertes] = useState({ latence: true, erreurs: true, paiements: true, sauvegarde: false })

  const problemes = services.filter((s) => s.statut !== 'ok').length

  const lancer = () => {
    setEnCours(true)
    window.setTimeout(() => {
      setSauvegardes((l) => [{ id: `b${l.length + 1}`, type: 'Complète', date: new Date().toISOString(), taille: '414 Mo', ok: true }, ...l])
      setEnCours(false)
      toast('Sauvegarde terminée')
    }, 1400)
  }

  return (
    <>
      <PageHeader title="Monitoring" description="État des services, performances, incidents et sauvegardes." />

      <Card className={`flex items-center gap-3 p-5 ${problemes ? 'border-modere/40' : 'border-fluide/40'}`} role="status">
        <span className={`flex size-10 items-center justify-center rounded-xl ${problemes ? 'bg-modere/15 text-modere' : 'bg-fluide/15 text-fluide'}`}>
          {problemes ? <TriangleAlert className="size-5" /> : <Server className="size-5" />}
        </span>
        <div>
          <p className="font-semibold">{problemes ? `${problemes} service dégradé` : 'Tous les services fonctionnent'}</p>
          <p className="text-sm text-muted-foreground">{problemes ? 'Orange Money répond lentement. L’équipe est informée.' : 'Aucun incident en cours.'}</p>
        </div>
      </Card>

      <section className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Services">
        {services.map((s) => (
          <Card key={s.id} className="p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-medium">{s.nom}</p>
              <Dot tone={STATUT[s.statut].tone} />
            </div>
            <p className="mt-2 text-xl font-semibold tabular-nums">{s.latenceMs} ms</p>
            <p className="text-xs text-muted-foreground">
              {STATUT[s.statut].label} · {s.uptime.toFixed(2).replace('.', ',')} % disponibilité
            </p>
          </Card>
        ))}
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Temps de réponse" hint="Dernières 24 heures, en millisecondes" />
          <div className="h-56 px-2 pb-4 pt-4 md:px-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.latence} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="heure" tick={CHART_AXIS} tickLine={false} axisLine={false} interval={5} />
                <YAxis tick={CHART_AXIS} tickLine={false} axisLine={false} width={36} />
                <Tooltip content={<ChartTip format={(v) => `${v} ms`} />} cursor={{ stroke: 'var(--border)' }} />
                <Line type="monotone" name="API" dataKey="api" stroke="var(--primary)" strokeWidth={2} dot={false} />
                <Line type="monotone" name="Base de données" dataKey="db" stroke="var(--chart-3)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <SectionTitle title="Erreurs" hint="Erreurs serveur par heure" />
          <div className="h-56 px-2 pb-4 pt-4 md:px-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.erreurs} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="heure" tick={CHART_AXIS} tickLine={false} axisLine={false} interval={5} />
                <YAxis tick={CHART_AXIS} tickLine={false} axisLine={false} width={28} allowDecimals={false} />
                <Tooltip content={<ChartTip format={(v) => `${v} erreurs`} />} cursor={{ fill: 'var(--muted)' }} />
                <Bar name="Erreurs" dataKey="erreurs" fill="var(--dense)" radius={[4, 4, 0, 0]} maxBarSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Incidents" />
          <ul className="mt-2 divide-y px-5 pb-2">
            {data.incidents.map((i) => (
              <li key={i.id} className="py-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">{i.titre}</p>
                  <Badge tone={i.resolu ? 'green' : GRAVITE[i.gravite as keyof typeof GRAVITE]}>{i.resolu ? 'Résolu' : 'En cours'}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatRelative(i.debut)} · durée {i.duree}
                </p>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <SectionTitle
            title="Sauvegardes"
            action={
              <Btn size="sm" onClick={lancer} disabled={enCours}>
                <DatabaseBackup className="size-4" /> {enCours ? 'En cours…' : 'Sauvegarder'}
              </Btn>
            }
          />
          <ul className="mt-2 divide-y px-5 pb-2">
            {sauvegardes.slice(0, 5).map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-3.5 text-sm">
                <div>
                  <p className="font-medium">{b.type}</p>
                  <p className="text-xs text-muted-foreground">{formatRelative(b.date)}</p>
                </div>
                <span className="tabular-nums text-muted-foreground">{b.taille}</span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Versions déployées" />
          <ul className="mt-2 divide-y px-5 pb-2">
            {data.versions.map((v) => (
              <li key={v.nom} className="flex items-center justify-between gap-3 py-3.5 text-sm">
                <span>{v.nom}</span>
                <span className="text-right">
                  <span className="block font-mono font-medium">{v.version}</span>
                  <span className="block text-xs text-muted-foreground">{v.date}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <SectionTitle title="Alertes" hint="Recevoir un SMS à l’équipe technique" />
          <ul className="mt-2 divide-y px-5 pb-2">
            {(
              [
                ['latence', 'Temps de réponse supérieur à 1 s'],
                ['erreurs', 'Pic d’erreurs serveur'],
                ['paiements', 'Échec des paiements Mobile Money'],
                ['sauvegarde', 'Sauvegarde échouée'],
              ] as const
            ).map(([k, l]) => (
              <li key={k} className="flex items-center justify-between gap-3 py-3.5 text-sm">
                {l}
                <Switch checked={alertes[k]} label={l} onChange={(v) => setAlertes((a) => ({ ...a, [k]: v }))} />
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </>
  )
}
