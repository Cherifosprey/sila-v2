'use client'

import { useState } from 'react'
import { LogOut, ShieldCheck, ShieldAlert } from 'lucide-react'
import { MODULES_PERMISSIONS, ROLES, type AdminAccount, type ConnexionAdmin, type JournalLigne, type Role, type SessionAdmin } from '@/lib/admin-extra'
import { formatRelative } from '@/lib/admin-format'
import { Badge, Btn, Card, Kpi, PageHeader, Segmented, SelectField, Switch, TableWrap, Td, Th, useToast } from './ui'

type Props = { acces: Record<Role, string[]>; comptes: AdminAccount[]; sessions: SessionAdmin[]; journal: JournalLigne[]; connexions: ConnexionAdmin[] }
type Onglet = 'comptes' | 'roles' | 'sessions' | 'journal'

export function SecuriteView({ acces: initialAcces, comptes: initialComptes, sessions: initialSessions, journal, connexions }: Props) {
  const toast = useToast()
  const [onglet, setOnglet] = useState<Onglet>('comptes')
  const [acces, setAcces] = useState(initialAcces)
  const [comptes, setComptes] = useState(initialComptes)
  const [sessions, setSessions] = useState(initialSessions)

  const sans2fa = comptes.filter((c) => c.actif && !c.deuxFacteurs).length
  const echecs = connexions.filter((c) => !c.ok).length

  const togglePermission = (role: Role, module: string, v: boolean) => {
    if (role === 'Super Admin') {
      toast('Le Super Admin garde tous les accès')
      return
    }
    setAcces((a) => ({ ...a, [role]: v ? [...a[role], module] : a[role].filter((m) => m !== module) }))
  }

  return (
    <>
      <PageHeader title="Sécurité" description="Comptes administrateurs, rôles, sessions et journal d’activité." />

      <section className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-3" aria-label="Indicateurs">
        <Kpi label="Comptes admin actifs" value={String(comptes.filter((c) => c.actif).length)} icon={ShieldCheck} />
        <Kpi label="Sans double authentification" value={String(sans2fa)} icon={ShieldAlert} delay={40} inverse delta={sans2fa ? 1 : 0} />
        <Kpi label="Connexions échouées" value={String(echecs)} icon={ShieldAlert} delay={80} className="col-span-2 xl:col-span-1" />
      </section>

      <div className="mt-6 overflow-x-auto pb-1">
        <Segmented
          label="Sections de sécurité"
          value={onglet}
          onChange={setOnglet}
          options={[{ value: 'comptes', label: 'Comptes' }, { value: 'roles', label: 'Rôles' }, { value: 'sessions', label: 'Sessions' }, { value: 'journal', label: 'Journal' }]}
        />
      </div>

      {onglet === 'comptes' && (
        <Card className="mt-4">
          <TableWrap>
            <table className="w-full">
              <thead className="bg-muted/40">
                <tr>
                  <Th>Administrateur</Th>
                  <Th>Rôle</Th>
                  <Th className="hidden md:table-cell">2FA</Th>
                  <Th className="text-right">Actif</Th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {comptes.map((c) => (
                  <tr key={c.id}>
                    <Td>
                      <span className="block font-medium">{c.nom}</span>
                      <span className="block text-xs text-muted-foreground">
                        {c.email} · {formatRelative(c.derniereConnexion)}
                      </span>
                    </Td>
                    <Td>
                      <SelectField
                        label={`Rôle de ${c.nom}`}
                        value={c.role}
                        className="w-44"
                        onChange={(r) => {
                          setComptes((l) => l.map((x) => (x.id === c.id ? { ...x, role: r as Role } : x)))
                          toast(`${c.nom} : ${r}`)
                        }}
                        options={ROLES.map((r) => ({ value: r, label: r }))}
                      />
                    </Td>
                    <Td className="hidden md:table-cell">
                      <Badge tone={c.deuxFacteurs ? 'green' : 'amber'}>{c.deuxFacteurs ? 'Activée' : 'Désactivée'}</Badge>
                    </Td>
                    <Td className="text-right">
                      <Switch
                        checked={c.actif}
                        label={`Compte de ${c.nom} actif`}
                        onChange={(v) => {
                          setComptes((l) => l.map((x) => (x.id === c.id ? { ...x, actif: v } : x)))
                          toast(v ? `Compte de ${c.nom} réactivé` : `Compte de ${c.nom} désactivé`)
                        }}
                      />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </Card>
      )}

      {onglet === 'roles' && (
        <Card className="mt-4">
          <TableWrap>
            <table className="w-full">
              <thead className="bg-muted/40">
                <tr>
                  <Th>Module</Th>
                  {ROLES.map((r) => (
                    <Th key={r} className="text-center">
                      {r.replace('Admin ', '')}
                    </Th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {MODULES_PERMISSIONS.map((m) => (
                  <tr key={m}>
                    <Td className="font-medium">{m}</Td>
                    {ROLES.map((r) => (
                      <Td key={r} className="text-center">
                        <input
                          type="checkbox"
                          className="size-5 accent-primary"
                          checked={acces[r].includes(m)}
                          aria-label={`${r} : accès à ${m}`}
                          onChange={(e) => togglePermission(r, m, e.target.checked)}
                        />
                      </Td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </Card>
      )}

      {onglet === 'sessions' && (
        <Card className="mt-4">
          <ul className="divide-y px-5">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {s.appareil} {s.courante && <Badge tone="green" className="ml-1">Cette session</Badge>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {s.lieu} · {s.ip} · {formatRelative(s.date)}
                  </p>
                </div>
                {!s.courante && (
                  <Btn
                    size="sm"
                    onClick={() => {
                      setSessions((l) => l.filter((x) => x.id !== s.id))
                      toast('Session déconnectée')
                    }}
                  >
                    <LogOut className="size-4" /> Déconnecter
                  </Btn>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {onglet === 'journal' && (
        <section className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card>
            <h2 className="px-5 pt-5 text-base font-semibold">Journal d’activité</h2>
            <ul className="mt-2 divide-y px-5 pb-2">
              {journal.map((j) => (
                <li key={j.id} className="py-3.5 text-sm">
                  <p>
                    <span className="font-medium">{j.admin}</span> {j.action.toLowerCase()} <span className="font-medium">{j.cible}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{formatRelative(j.date)}</p>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="px-5 pt-5 text-base font-semibold">Historique des connexions</h2>
            <ul className="mt-2 divide-y px-5 pb-2">
              {connexions.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-3.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{c.admin}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.appareil} · {c.ip} · {formatRelative(c.date)}
                    </p>
                  </div>
                  <Badge tone={c.ok ? 'green' : 'red'}>{c.ok ? 'Réussie' : 'Échec'}</Badge>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
    </>
  )
}
