'use client'

import { useMemo, useState } from 'react'
import { Ban, Download, RotateCcw, UserX } from 'lucide-react'
import { OFFRE_LABEL, OFFRE_PRIX_GNF, type Evenement, type OffreId } from '@/lib/admin-data'
import type { StatutCompte, Transaction, UserAdmin } from '@/lib/admin-extra'
import { downloadCsv, formatDate, formatDateTime, formatGnf, formatNombre, formatRelative, toCsv } from '@/lib/admin-format'
import { Badge, Btn, Card, Drawer, EmptyState, Field, inputClass, PageHeader, SearchField, SelectField, TableWrap, Td, Th, useToast } from './ui'

const PAGE = 15

const STATUT: Record<StatutCompte, { label: string; tone: 'green' | 'amber' | 'red' }> = {
  actif: { label: 'Actif', tone: 'green' },
  suspendu: { label: 'Suspendu', tone: 'amber' },
  banni: { label: 'Banni', tone: 'red' },
}

const initiales = (nom: string) =>
  nom
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')

export function UsersView({ users: initial, transactions, events }: { users: UserAdmin[]; transactions: Transaction[]; events: Evenement[] }) {
  const toast = useToast()
  const [users, setUsers] = useState(initial)
  const [q, setQ] = useState('')
  const [pays, setPays] = useState('tous')
  const [ville, setVille] = useState('toutes')
  const [offre, setOffre] = useState('toutes')
  const [statut, setStatut] = useState('tous')
  const [visible, setVisible] = useState(PAGE)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [banMode, setBanMode] = useState(false)
  const [motif, setMotif] = useState('')

  const selected = users.find((u) => u.id === selectedId) ?? null
  const paysList = useMemo(() => Array.from(new Set(users.map((u) => u.pays))), [users])
  const villesList = useMemo(() => Array.from(new Set(users.filter((u) => pays === 'tous' || u.pays === pays).map((u) => u.ville))), [users, pays])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return users.filter(
      (u) =>
        (!needle || u.nom.toLowerCase().includes(needle) || u.telephone.replace(/\s/g, '').includes(needle.replace(/\s/g, ''))) &&
        (pays === 'tous' || u.pays === pays) &&
        (ville === 'toutes' || u.ville === ville) &&
        (offre === 'toutes' || u.offre === offre) &&
        (statut === 'tous' || u.statut === statut),
    )
  }, [users, q, pays, ville, offre, statut])

  const update = (id: string, patch: Partial<UserAdmin>, message: string) => {
    setUsers((list) => list.map((u) => (u.id === id ? { ...u, ...patch } : u)))
    toast(message)
  }

  const close = () => {
    setSelectedId(null)
    setBanMode(false)
    setMotif('')
  }

  const exportCsv = () => {
    downloadCsv(
      'utilisateurs-sila.csv',
      toCsv(filtered.map((u) => ({ nom: u.nom, telephone: u.telephone, pays: u.pays, ville: u.ville, abonnement: OFFRE_LABEL[u.offre], statut: STATUT[u.statut].label, inscrit_le: u.inscritLe.slice(0, 10) }))),
    )
    toast(`${filtered.length} utilisateurs exportés`)
  }

  const paiements = selected ? transactions.filter((t) => t.utilisateur === selected.nom) : []
  const activites = selected ? events.filter((e) => e.utilisateur === selected.nom) : []

  return (
    <>
      <PageHeader
        title="Utilisateurs"
        description="Recherchez un compte, consultez son historique et gérez les suspensions."
        actions={
          <Btn onClick={exportCsv}>
            <Download className="size-4" /> Exporter
          </Btn>
        }
      />

      <Card>
        <div className="grid gap-3 border-b p-4 sm:grid-cols-2 lg:grid-cols-5">
          <SearchField value={q} onChange={(v) => { setQ(v); setVisible(PAGE) }} placeholder="Nom ou téléphone" className="sm:col-span-2 lg:col-span-1" />
          <SelectField
            label="Pays"
            value={pays}
            onChange={(v) => { setPays(v); setVille('toutes'); setVisible(PAGE) }}
            options={[{ value: 'tous', label: 'Tous les pays' }, ...paysList.map((p) => ({ value: p, label: p }))]}
          />
          <SelectField label="Ville" value={ville} onChange={(v) => { setVille(v); setVisible(PAGE) }} options={[{ value: 'toutes', label: 'Toutes les villes' }, ...villesList.map((v) => ({ value: v, label: v }))]} />
          <SelectField
            label="Abonnement"
            value={offre}
            onChange={(v) => { setOffre(v); setVisible(PAGE) }}
            options={[{ value: 'toutes', label: 'Tous les abonnements' }, ...(Object.keys(OFFRE_LABEL) as OffreId[]).map((o) => ({ value: o, label: OFFRE_LABEL[o] }))]}
          />
          <SelectField
            label="Statut"
            value={statut}
            onChange={(v) => { setStatut(v); setVisible(PAGE) }}
            options={[{ value: 'tous', label: 'Tous les statuts' }, { value: 'actif', label: 'Actifs' }, { value: 'suspendu', label: 'Suspendus' }, { value: 'banni', label: 'Bannis' }]}
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="Aucun utilisateur trouvé" description="Modifiez la recherche ou les filtres pour élargir les résultats." />
        ) : (
          <>
            <TableWrap>
              <table className="w-full">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <Th>Utilisateur</Th>
                    <Th className="hidden md:table-cell">Ville</Th>
                    <Th>Abonnement</Th>
                    <Th>Statut</Th>
                    <Th className="hidden lg:table-cell">Dernière connexion</Th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filtered.slice(0, visible).map((u) => (
                    <tr key={u.id} className="cursor-pointer transition-colors hover:bg-muted/50" onClick={() => setSelectedId(u.id)}>
                      <Td>
                        <button type="button" className="flex items-center gap-3 text-left" onClick={() => setSelectedId(u.id)}>
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">{initiales(u.nom)}</span>
                          <span>
                            <span className="block font-medium">{u.nom}</span>
                            <span className="block text-xs text-muted-foreground">{u.telephone}</span>
                          </span>
                        </button>
                      </Td>
                      <Td className="hidden md:table-cell">
                        {u.ville}
                        <span className="block text-xs text-muted-foreground">{u.pays}</span>
                      </Td>
                      <Td>
                        <Badge tone={u.offre === 'standard' ? 'neutral' : 'blue'}>{OFFRE_LABEL[u.offre]}</Badge>
                      </Td>
                      <Td>
                        <Badge tone={STATUT[u.statut].tone}>{STATUT[u.statut].label}</Badge>
                      </Td>
                      <Td className="hidden text-muted-foreground lg:table-cell">{formatRelative(u.derniereConnexion)}</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <div className="flex items-center justify-between gap-3 border-t px-5 py-3 text-sm text-muted-foreground">
              <span>
                {Math.min(visible, filtered.length)} sur {filtered.length} utilisateurs
              </span>
              {visible < filtered.length && (
                <Btn size="sm" onClick={() => setVisible((v) => v + PAGE)}>
                  Afficher plus
                </Btn>
              )}
            </div>
          </>
        )}
      </Card>

      <Drawer
        open={!!selected}
        onClose={close}
        title={selected?.nom ?? ''}
        subtitle={selected ? `${selected.telephone} · ${selected.ville}, ${selected.pays}` : undefined}
        footer={
          selected && (
            <>
              {selected.statut === 'actif' && !banMode && (
                <>
                  <Btn onClick={() => update(selected.id, { statut: 'suspendu', motif: 'Suspension manuelle par un administrateur' }, `Compte de ${selected.nom} suspendu`)}>
                    <UserX className="size-4" /> Suspendre
                  </Btn>
                  <Btn variant="danger" onClick={() => setBanMode(true)}>
                    <Ban className="size-4" /> Bannir
                  </Btn>
                </>
              )}
              {selected.statut !== 'actif' && !banMode && (
                <>
                  <Btn variant="primary" onClick={() => update(selected.id, { statut: 'actif', motif: undefined }, `Compte de ${selected.nom} réactivé`)}>
                    <RotateCcw className="size-4" /> Réactiver le compte
                  </Btn>
                  {selected.statut === 'suspendu' && (
                    <Btn variant="danger" onClick={() => setBanMode(true)}>
                      <Ban className="size-4" /> Bannir
                    </Btn>
                  )}
                </>
              )}
              {banMode && (
                <>
                  <Btn variant="ghost" onClick={() => setBanMode(false)}>
                    Annuler
                  </Btn>
                  <Btn
                    variant="danger"
                    disabled={motif.trim().length < 5}
                    onClick={() => {
                      update(selected.id, { statut: 'banni', motif: motif.trim() }, `Compte de ${selected.nom} banni`)
                      setBanMode(false)
                      setMotif('')
                    }}
                  >
                    Confirmer le bannissement
                  </Btn>
                </>
              )}
            </>
          )
        }
      >
        {selected && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4">
              <span className="flex size-14 items-center justify-center rounded-full bg-accent text-lg font-semibold text-accent-foreground">{initiales(selected.nom)}</span>
              <div className="flex flex-wrap gap-2">
                <Badge tone={STATUT[selected.statut].tone}>{STATUT[selected.statut].label}</Badge>
                <Badge tone={selected.offre === 'standard' ? 'neutral' : 'blue'}>{OFFRE_LABEL[selected.offre]}</Badge>
              </div>
            </div>

            {selected.motif && (
              <p className="rounded-xl bg-muted p-3 text-sm">
                <span className="font-medium">Motif : </span>
                {selected.motif}
              </p>
            )}

            {banMode && (
              <Field label="Justification du bannissement" hint="Obligatoire. Elle sera enregistrée dans le journal d’activité.">
                <textarea value={motif} onChange={(e) => setMotif(e.target.value)} rows={3} className={inputClass} placeholder="Expliquez la raison de cette décision" />
              </Field>
            )}

            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
              <Info label="Inscrit le" value={formatDate(selected.inscritLe)} />
              <Info label="Dernière connexion" value={formatRelative(selected.derniereConnexion)} />
              <Info label="Commune" value={selected.commune} />
              <Info label="Abonnement" value={OFFRE_PRIX_GNF[selected.offre] ? formatGnf(OFFRE_PRIX_GNF[selected.offre]) : 'Gratuit'} />
              <Info label="Trajets collectés" value={formatNombre(selected.trajets)} />
              <Info label="Kilomètres" value={`${formatNombre(selected.km)} km`} />
            </dl>

            <section>
              <h3 className="mb-2 text-sm font-semibold">Historique des paiements</h3>
              {paiements.length === 0 ? (
                <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Aucun paiement enregistré pour ce compte.</p>
              ) : (
                <ul className="divide-y rounded-xl border">
                  {paiements.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                      <div>
                        <p className="font-medium">{formatGnf(t.montant)}</p>
                        <p className="text-xs text-muted-foreground">
                          {t.mode} · {formatDate(t.date)}
                        </p>
                      </div>
                      <Badge tone={t.statut === 'reussie' ? 'green' : t.statut === 'echouee' || t.statut === 'erreur' ? 'red' : t.statut === 'en-attente' ? 'amber' : 'neutral'}>
                        {{ reussie: 'Réussi', echouee: 'Échoué', 'en-attente': 'En attente', annulee: 'Annulé', expiree: 'Expiré', erreur: 'Erreur' }[t.statut]}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold">Historique des activités</h3>
              <ol className="flex flex-col gap-3 border-l pl-4">
                {[
                  { id: 'last', texte: 'Dernière connexion', date: selected.derniereConnexion },
                  ...activites.map((e) => ({ id: e.id, texte: `${e.action} · ${e.detail}`, date: e.date })),
                  { id: 'signup', texte: 'Inscription sur Sila', date: selected.inscritLe },
                ].map((a) => (
                  <li key={a.id} className="relative text-sm">
                    <span className="absolute -left-[21px] top-1.5 size-2 rounded-full bg-primary" aria-hidden />
                    <p>{a.texte}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(a.date)}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}
      </Drawer>
    </>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  )
}
