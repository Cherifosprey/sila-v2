'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Banknote, Calendar, CircleAlert, Clock, Download, FileText, Receipt, TriangleAlert, Wallet } from 'lucide-react'
import { OFFRE_LABEL, type OffreId } from '@/lib/admin-data'
import type { Plage, PointCroissance, StatutTransaction, Transaction } from '@/lib/admin-extra'
import { downloadCsv, formatCompact, formatDate, formatGnf, formatNombre, toCsv } from '@/lib/admin-format'
import { GrowthChart } from './growth-chart'
import { Badge, Btn, Card, CHART_AXIS, ChartTip, EmptyState, Kpi, PageHeader, SearchField, SectionTitle, SelectField, TableWrap, Td, Th, useToast } from './ui'

const STATUT: Record<StatutTransaction, { label: string; tone: 'green' | 'red' | 'amber' | 'neutral' }> = {
  reussie: { label: 'Réussie', tone: 'green' },
  echouee: { label: 'Échouée', tone: 'red' },
  'en-attente': { label: 'En attente', tone: 'amber' },
  annulee: { label: 'Annulée', tone: 'neutral' },
  expiree: { label: 'Expirée', tone: 'neutral' },
  erreur: { label: 'Erreur technique', tone: 'red' },
}

const PIE_COLORS = ['var(--chart-1)', 'var(--chart-2)']

export function FinancesView({ transactions, series }: { transactions: Transaction[]; series: Record<Plage, PointCroissance[]> }) {
  const toast = useToast()
  const router = useRouter()
  const [q, setQ] = useState('')
  const [statut, setStatut] = useState('tous')
  const [mode, setMode] = useState('tous')
  const [offre, setOffre] = useState('toutes')
  const [visible, setVisible] = useState(12)
  const [verifiant, setVerifiant] = useState<string | null>(null)

  const mois = series.mois
  const ca = mois.reduce((s, p) => s + p.revenus, 0)
  const jour = series.jour[series.jour.length - 1].revenus
  const moisCourant = mois[mois.length - 1].revenus
  const annee = series.annee[series.annee.length - 1].revenus

  const count = (s: StatutTransaction) => transactions.filter((t) => t.statut === s).length
  const sumStatut = (s: StatutTransaction) => transactions.filter((t) => t.statut === s).reduce((a, t) => a + t.montant, 0)

  const parOffre = useMemo(
    () =>
      (['ultime', 'pro', 'data', 'standard'] as OffreId[])
        .map((o) => ({ nom: OFFRE_LABEL[o], revenus: transactions.filter((t) => t.offre === o && t.statut === 'reussie').reduce((s, t) => s + t.montant, 0) }))
        .filter((o) => o.revenus > 0),
    [transactions],
  )
  const parMode = useMemo(() => {
    const totaux = new Map<string, number>()
    for (const t of transactions) {
      if (t.statut !== 'reussie') continue
      totaux.set(t.mode, (totaux.get(t.mode) ?? 0) + t.montant)
    }
    return [...totaux.entries()].map(([nom, valeur]) => ({ nom, valeur }))
  }, [transactions])

  const modes = useMemo(() => [...new Set(transactions.map((t) => t.mode))].sort(), [transactions])

  const filtered = transactions.filter(
    (t) =>
      (!q.trim() || t.utilisateur.toLowerCase().includes(q.trim().toLowerCase()) || t.id.toLowerCase().includes(q.trim().toLowerCase())) &&
      (statut === 'tous' || t.statut === statut) &&
      (mode === 'tous' || t.mode === mode) &&
      (offre === 'toutes' || t.offre === offre),
  )

  const verifier = async (reference: string) => {
    setVerifiant(reference)
    try {
      const r = await fetch('/api/admin/paiements/verifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference }),
      })
      const d = (await r.json().catch(() => ({}))) as { erreur?: string; statut?: string; actif?: boolean }
      if (!r.ok) {
        toast(d.erreur ?? 'Vérification impossible')
        return
      }
      toast(d.actif ? 'Paiement confirmé, abonnement activé' : `Statut du paiement : ${d.statut ?? 'inconnu'}`)
      router.refresh()
    } catch {
      toast('Vérification impossible')
    } finally {
      setVerifiant(null)
    }
  }

  const exportCsv = () => {
    downloadCsv(
      'transactions-sila.csv',
      toCsv(filtered.map((t) => ({ reference: t.id, utilisateur: t.utilisateur, abonnement: OFFRE_LABEL[t.offre], montant_gnf: t.montant, moyen: t.mode, statut: STATUT[t.statut].label, date: t.date.slice(0, 10) }))),
    )
    toast(`${filtered.length} transactions exportées au format Excel (CSV)`)
  }

  return (
    <>
      <PageHeader
        title="Finances"
        description="Revenus, transactions Mobile Money et remboursements."
        actions={
          <>
            <Btn onClick={exportCsv}>
              <Download className="size-4" /> Excel
            </Btn>
            <Btn onClick={() => window.print()}>
              <FileText className="size-4" /> PDF
            </Btn>
          </>
        }
      />

      <section className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4" aria-label="Revenus">
        <Kpi label="Chiffre d’affaires" value={`${formatCompact(ca)} GNF`} icon={Wallet} delta={14.2} spark={mois.map((p) => p.revenus)} />
        <Kpi label="Revenus du jour" value={`${formatCompact(jour)} GNF`} icon={Calendar} delta={3.1} spark={series.jour.map((p) => p.revenus)} delay={40} />
        <Kpi label="Revenus du mois" value={`${formatCompact(moisCourant)} GNF`} icon={Banknote} delta={9.6} spark={mois.map((p) => p.revenus)} delay={80} />
        <Kpi label="Revenus de l’année" value={`${formatCompact(annee)} GNF`} icon={Receipt} delta={41.8} spark={series.annee.map((p) => p.revenus)} delay={120} />
      </section>

      <section className="mt-3 grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4" aria-label="Transactions">
        <Mini icon={Receipt} label="Transactions réussies" value={formatNombre(count('reussie'))} sub={formatGnf(sumStatut('reussie'))} />
        <Mini icon={Clock} label="Paiements en attente" value={formatNombre(count('en-attente'))} sub={formatGnf(sumStatut('en-attente'))} />
        <Mini
          icon={CircleAlert}
          label="Échouées / annulées"
          value={formatNombre(count('echouee') + count('annulee') + count('expiree'))}
          sub={formatGnf(sumStatut('echouee') + sumStatut('annulee') + sumStatut('expiree'))}
        />
        <Mini icon={TriangleAlert} label="Erreurs techniques" value={formatNombre(count('erreur'))} sub={formatGnf(sumStatut('erreur'))} />
      </section>

      <section className="mt-6">
        <GrowthChart series={series} title="Revenus" defaultMetric="revenus" />
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Revenus par abonnement" hint="Transactions réussies uniquement" />
          <div className="h-64 px-2 pb-4 pt-4 md:px-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={parOffre} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="nom" tick={CHART_AXIS} tickLine={false} axisLine={false} />
                <YAxis tick={CHART_AXIS} tickLine={false} axisLine={false} width={44} tickFormatter={(v) => formatCompact(Number(v))} />
                <Tooltip content={<ChartTip format={(v) => formatGnf(v)} />} cursor={{ fill: 'var(--muted)' }} />
                <Bar name="Revenus" dataKey="revenus" fill="var(--primary)" radius={[8, 8, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <SectionTitle title="Moyens de paiement" hint="Répartition des revenus" />
          <div className="flex flex-col items-center gap-4 px-5 pb-5 pt-2 sm:flex-row">
            <div className="h-52 w-52 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={parMode} dataKey="valeur" nameKey="nom" innerRadius={58} outerRadius={86} paddingAngle={3} stroke="none">
                    {parMode.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTip format={(v) => formatGnf(v)} />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="w-full flex-1 divide-y text-sm">
              {parMode.map((m, i) => (
                <li key={m.nom} className="flex items-center justify-between gap-3 py-3">
                  <span className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: PIE_COLORS[i] }} aria-hidden />
                    {m.nom}
                  </span>
                  <span className="font-medium tabular-nums">{formatGnf(m.valeur)}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </section>

      <Card className="mt-6">
        <SectionTitle title="Transactions" hint="Paiements Chap Chap Pay, vérifiés côté serveur" />
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <SearchField value={q} onChange={(v) => { setQ(v); setVisible(12) }} placeholder="Client ou référence" />
          <SelectField label="Statut" value={statut} onChange={(v) => { setStatut(v); setVisible(12) }} options={[{ value: 'tous', label: 'Tous les statuts' }, ...Object.entries(STATUT).map(([v, s]) => ({ value: v, label: s.label }))]} />
          <SelectField label="Moyen de paiement" value={mode} onChange={(v) => { setMode(v); setVisible(12) }} options={[{ value: 'tous', label: 'Tous les moyens' }, ...modes.map((m) => ({ value: m, label: m }))]} />
          <SelectField label="Abonnement" value={offre} onChange={(v) => { setOffre(v); setVisible(12) }} options={[{ value: 'toutes', label: 'Tous les abonnements' }, { value: 'ultime', label: 'Ultime' }, { value: 'pro', label: 'Flotte Pro' }, { value: 'data', label: 'Sila Data' }]} />
        </div>
        {filtered.length === 0 ? (
          <EmptyState title="Aucune transaction" description="Aucune transaction ne correspond à ces filtres." />
        ) : (
          <>
            <TableWrap>
              <table className="w-full border-t">
                <thead className="bg-muted/40">
                  <tr>
                    <Th>Client</Th>
                    <Th>Montant</Th>
                    <Th className="hidden md:table-cell">Moyen</Th>
                    <Th>Statut</Th>
                    <Th className="hidden lg:table-cell">Date</Th>
                    <Th className="text-right">Action</Th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filtered.slice(0, visible).map((t) => (
                    <tr key={t.id}>
                      <Td>
                        <span className="block font-medium">{t.utilisateur}</span>
                        <span className="block text-xs text-muted-foreground">
                          {t.id} · {OFFRE_LABEL[t.offre]}
                        </span>
                        {t.referenceCcp && <span className="block truncate text-[11px] text-muted-foreground/70">Chap Chap Pay : {t.referenceCcp}</span>}
                      </Td>
                      <Td className="tabular-nums">{formatGnf(t.montant)}</Td>
                      <Td className="hidden md:table-cell">{t.mode}</Td>
                      <Td>
                        <Badge tone={STATUT[t.statut].tone}>{STATUT[t.statut].label}</Badge>
                      </Td>
                      <Td className="hidden text-muted-foreground lg:table-cell">{formatDate(t.date)}</Td>
                      <Td className="text-right">
                        {t.statut === 'en-attente' && (
                          <Btn size="sm" disabled={verifiant === t.id} onClick={() => verifier(t.id)}>
                            {verifiant === t.id ? 'Vérification…' : 'Vérifier'}
                          </Btn>
                        )}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <div className="flex items-center justify-between gap-3 border-t px-5 py-3 text-sm text-muted-foreground">
              <span>
                {Math.min(visible, filtered.length)} sur {filtered.length} transactions
              </span>
              {visible < filtered.length && (
                <Btn size="sm" onClick={() => setVisible((v) => v + 12)}>
                  Afficher plus
                </Btn>
              )}
            </div>
          </>
        )}
      </Card>
    </>
  )
}

function Mini({ icon: Icon, label, value, sub }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; sub: string }) {
  return (
    <Card className="flex items-center gap-3 p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className="text-lg font-semibold tabular-nums">{value}</p>
        <p className="truncate text-xs text-muted-foreground">{sub}</p>
      </div>
    </Card>
  )
}
