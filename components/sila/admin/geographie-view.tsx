'use client'

import { useState } from 'react'
import { Globe, MapPinned, Plus, Users } from 'lucide-react'
import type { StatutVille, Ville, Zone } from '@/lib/admin-extra'
import { formatCompact, formatNombre } from '@/lib/admin-format'
import { Badge, Btn, Card, Drawer, Field, inputClass, Kpi, PageHeader, SectionTitle, SelectField, Switch, useToast } from './ui'

const STATUT: Record<StatutVille, { label: string; tone: 'green' | 'blue' | 'neutral' }> = {
  actif: { label: 'Actif', tone: 'green' },
  pilote: { label: 'Pilote', tone: 'blue' },
  preparation: { label: 'En préparation', tone: 'neutral' },
}

export function GeographieView({ villes: initialVilles, zones: initialZones }: { villes: Ville[]; zones: Zone[] }) {
  const toast = useToast()
  const [villes, setVilles] = useState(initialVilles)
  const [zones, setZones] = useState(initialZones)
  const [open, setOpen] = useState(false)
  const [nom, setNom] = useState('')
  const [pays, setPays] = useState('')

  const pays_ = new Set(villes.filter((v) => v.statut !== 'preparation').map((v) => v.pays)).size
  const ouvertes = villes.filter((v) => v.statut !== 'preparation').length

  const ajouter = () => {
    if (nom.trim().length < 2 || pays.trim().length < 2) {
      toast('Renseignez la ville et le pays')
      return
    }
    setVilles((l) => [...l, { id: nom.trim().toLowerCase(), nom: nom.trim(), pays: pays.trim(), statut: 'preparation', utilisateurs: 0, trajets: 0, axes: 0, revenus: 0 }])
    toast(`${nom.trim()} ajoutée en préparation`)
    setNom('')
    setPays('')
    setOpen(false)
  }

  return (
    <>
      <PageHeader
        title="Géographie"
        description="Pays, villes et zones où Sila est ouvert. Activez une zone pour la rendre disponible dans l’app."
        actions={
          <Btn variant="primary" onClick={() => setOpen(true)}>
            <Plus className="size-4" /> Ajouter une ville
          </Btn>
        }
      />

      <section className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-3" aria-label="Indicateurs">
        <Kpi label="Pays couverts" value={formatNombre(pays_)} icon={Globe} spark={[1, 1, 1, 2, 2, 3, pays_]} />
        <Kpi label="Villes ouvertes" value={formatNombre(ouvertes)} icon={MapPinned} spark={[1, 1, 1, 1, 2, 3, ouvertes]} delay={40} />
        <Kpi label="Zones actives" value={formatNombre(zones.filter((z) => z.actif).length)} icon={Users} spark={[3, 4, 5, 6, 6, 7, zones.filter((z) => z.actif).length]} delay={80} className="col-span-2 xl:col-span-1" />
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4" aria-label="Villes">
        {villes.map((v) => (
          <Card key={v.id} className="flex flex-col gap-4 p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">{v.nom}</h2>
                <p className="text-sm text-muted-foreground">{v.pays}</p>
              </div>
              <Badge tone={STATUT[v.statut].tone}>{STATUT[v.statut].label}</Badge>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Utilisateurs</dt>
                <dd className="font-semibold tabular-nums">{formatNombre(v.utilisateurs)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Axes</dt>
                <dd className="font-semibold tabular-nums">{formatNombre(v.axes)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Trajets</dt>
                <dd className="font-semibold tabular-nums">{formatCompact(v.trajets)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Revenus</dt>
                <dd className="font-semibold tabular-nums">{formatCompact(v.revenus)} GNF</dd>
              </div>
            </dl>
            <SelectField
              label={`Statut de ${v.nom}`}
              value={v.statut}
              onChange={(s) => {
                setVilles((l) => l.map((x) => (x.id === v.id ? { ...x, statut: s as StatutVille } : x)))
                toast(`${v.nom} : ${STATUT[s as StatutVille].label.toLowerCase()}`)
              }}
              options={[{ value: 'actif', label: 'Actif' }, { value: 'pilote', label: 'Pilote' }, { value: 'preparation', label: 'En préparation' }]}
            />
          </Card>
        ))}
      </section>

      <Card className="mt-6">
        <SectionTitle title="Zones" hint="Activez ou désactivez les communes et quartiers" />
        <ul className="mt-2 divide-y px-5 pb-2">
          {zones.map((z) => (
            <li key={z.id} className="flex items-center justify-between gap-3 py-3.5">
              <div>
                <p className="text-sm font-medium">{z.nom}</p>
                <p className="text-xs text-muted-foreground">
                  {z.ville} · {z.axes} axes
                </p>
              </div>
              <Switch
                checked={z.actif}
                label={`Zone ${z.nom}`}
                onChange={(v) => {
                  setZones((l) => l.map((x) => (x.id === z.id ? { ...x, actif: v } : x)))
                  toast(v ? `Zone ${z.nom} activée` : `Zone ${z.nom} désactivée`)
                }}
              />
            </li>
          ))}
        </ul>
      </Card>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Ajouter une ville"
        subtitle="Elle sera créée en préparation, sans impact pour les utilisateurs."
        footer={
          <>
            <Btn variant="ghost" onClick={() => setOpen(false)}>
              Annuler
            </Btn>
            <Btn variant="primary" onClick={ajouter}>
              Ajouter
            </Btn>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <Field label="Ville">
            <input className={inputClass} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. Freetown" />
          </Field>
          <Field label="Pays">
            <input className={inputClass} value={pays} onChange={(e) => setPays(e.target.value)} placeholder="Ex. Sierra Leone" />
          </Field>
        </div>
      </Drawer>
    </>
  )
}
