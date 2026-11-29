'use client'

import { useState } from 'react'
import { Building2, ClipboardList, Truck } from 'lucide-react'
import type { DemandeTransport, Entreprise } from '@/lib/admin-extra'
import { formatDate, formatNombre, formatRelative } from '@/lib/admin-format'
import { Badge, Btn, Card, Drawer, Kpi, PageHeader, ProgressBar, SectionTitle, SelectField, TableWrap, Td, Th, useToast } from './ui'

const DEMANDE = { traitee: { label: 'Traitée', tone: 'green' }, 'en-cours': { label: 'En cours', tone: 'amber' }, 'non-traitee': { label: 'Non traitée', tone: 'red' } } as const

export function FlottesView({ entreprises: initial, demandes: initialDemandes }: { entreprises: Entreprise[]; demandes: DemandeTransport[] }) {
  const toast = useToast()
  const [entreprises, setEntreprises] = useState(initial)
  const [demandes, setDemandes] = useState(initialDemandes)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = entreprises.find((e) => e.id === selectedId) ?? null

  const vehicules = entreprises.reduce((s, e) => s + e.vehicules, 0)
  const nonTraitees = demandes.filter((d) => d.statut === 'non-traitee').length

  const toggleStatut = (e: Entreprise) => {
    const next = e.statut === 'active' ? 'suspendue' : 'active'
    setEntreprises((l) => l.map((x) => (x.id === e.id ? { ...x, statut: next } : x)))
    toast(next === 'active' ? `${e.nom} réactivée` : `${e.nom} suspendue`)
  }

  return (
    <>
      <PageHeader title="Flottes" description="Entreprises de transport, véhicules déclarés et demandes de transport." />

      <section className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-3" aria-label="Indicateurs">
        <Kpi label="Entreprises" value={formatNombre(entreprises.length)} icon={Building2} spark={[3, 4, 5, 6, 7, 9, entreprises.length]} />
        <Kpi label="Véhicules déclarés" value={formatNombre(vehicules)} icon={Truck} spark={[40, 80, 120, 160, 200, 240, vehicules]} delay={40} />
        <Kpi label="Demandes à traiter" value={formatNombre(nonTraitees)} icon={ClipboardList} spark={[2, 4, 3, 5, 4, 3, nonTraitees]} delay={80} inverse className="col-span-2 xl:col-span-1" />
      </section>

      <Card className="mt-6">
        <SectionTitle title="Entreprises" hint="Touchez une ligne pour voir la fiche" />
        <TableWrap>
          <table className="mt-3 w-full border-t">
            <thead className="bg-muted/40">
              <tr>
                <Th>Entreprise</Th>
                <Th className="hidden md:table-cell">Véhicules</Th>
                <Th>Abonnement</Th>
                <Th>Statut</Th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {entreprises.map((e) => (
                <tr key={e.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedId(e.id)}>
                  <Td>
                    <button type="button" className="text-left" onClick={() => setSelectedId(e.id)}>
                      <span className="block font-medium">{e.nom}</span>
                      <span className="block text-xs text-muted-foreground">
                        {e.contact} · {e.ville}
                      </span>
                    </button>
                  </Td>
                  <Td className="hidden tabular-nums md:table-cell">{e.vehicules}</Td>
                  <Td>
                    <Badge tone={e.abonnement === 'actif' ? 'green' : 'amber'}>{e.abonnement === 'actif' ? 'Actif' : 'Expiré'}</Badge>
                  </Td>
                  <Td>
                    <Badge tone={e.statut === 'active' ? 'green' : 'red'}>{e.statut === 'active' ? 'Active' : 'Suspendue'}</Badge>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </Card>

      <Card className="mt-6">
        <SectionTitle title="Demandes de transport" hint="Mettez à jour leur statut de traitement" />
        <ul className="mt-2 divide-y px-5 pb-2">
          {demandes.map((d) => (
            <li key={d.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-medium">{d.trajet}</p>
                <p className="text-xs text-muted-foreground">
                  {d.entreprise} · {formatRelative(d.date)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge tone={DEMANDE[d.statut].tone}>{DEMANDE[d.statut].label}</Badge>
                <SelectField
                  label={`Statut de la demande ${d.trajet}`}
                  value={d.statut}
                  className="w-40"
                  onChange={(s) => {
                    setDemandes((l) => l.map((x) => (x.id === d.id ? { ...x, statut: s as DemandeTransport['statut'] } : x)))
                    toast('Demande mise à jour')
                  }}
                  options={[{ value: 'non-traitee', label: 'Non traitée' }, { value: 'en-cours', label: 'En cours' }, { value: 'traitee', label: 'Traitée' }]}
                />
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Drawer
        open={!!selected}
        onClose={() => setSelectedId(null)}
        title={selected?.nom ?? ''}
        subtitle={selected ? `${selected.contact} · ${selected.telephone}` : undefined}
        footer={
          selected && (
            <Btn variant={selected.statut === 'active' ? 'danger' : 'primary'} onClick={() => toggleStatut(selected)}>
              {selected.statut === 'active' ? 'Suspendre l’entreprise' : 'Réactiver l’entreprise'}
            </Btn>
          )
        }
      >
        {selected && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap gap-2">
              <Badge tone={selected.statut === 'active' ? 'green' : 'red'}>{selected.statut === 'active' ? 'Active' : 'Suspendue'}</Badge>
              <Badge tone={selected.abonnement === 'actif' ? 'green' : 'amber'}>Abonnement {selected.abonnement === 'actif' ? 'actif' : 'expiré'}</Badge>
            </div>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Ville</dt>
                <dd className="font-medium">{selected.ville}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Véhicules déclarés</dt>
                <dd className="font-medium">{selected.vehicules}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Inscrite le</dt>
                <dd className="font-medium">{formatDate(selected.inscritLe)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Demandes</dt>
                <dd className="font-medium">{selected.demandes}</dd>
              </div>
            </dl>
            <div>
              <div className="mb-2 flex justify-between text-sm">
                <span>Demandes traitées</span>
                <span className="tabular-nums text-muted-foreground">
                  {selected.traitees} / {selected.demandes}
                </span>
              </div>
              <ProgressBar value={(selected.traitees / selected.demandes) * 100} />
            </div>
          </div>
        )}
      </Drawer>
    </>
  )
}
