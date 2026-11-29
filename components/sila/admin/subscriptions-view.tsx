'use client'

import { useState } from 'react'
import { Check, Pencil, Plus } from 'lucide-react'
import { FONCTIONS, type Formule } from '@/lib/admin-extra'
import { formatCompact, formatGnf, formatNombre } from '@/lib/admin-format'
import { Badge, Btn, Card, Drawer, Field, inputClass, PageHeader, Switch, useToast } from './ui'

type FormuleLocal = Omit<Formule, 'id'> & { id: string }

const vide = (): FormuleLocal => ({
  id: '',
  nom: '',
  prixGnf: 0,
  actif: true,
  abonnes: 0,
  actifs: 0,
  expires: 0,
  renouvellements: 0,
  resiliations: 0,
  revenus: 0,
  fonctions: Object.fromEntries(FONCTIONS.map((f) => [f, false])),
})

export function SubscriptionsView({ formules: initial }: { formules: Formule[] }) {
  const toast = useToast()
  const [formules, setFormules] = useState<FormuleLocal[]>(initial)
  const [edition, setEdition] = useState<FormuleLocal | null>(null)
  const [creation, setCreation] = useState(false)

  const totalAbonnes = formules.reduce((s, f) => s + (f.prixGnf > 0 ? f.abonnes : 0), 0)
  const totalRevenus = formules.reduce((s, f) => s + f.revenus, 0)
  const totalExpires = formules.reduce((s, f) => s + f.expires, 0)
  const totalResiliations = formules.reduce((s, f) => s + f.resiliations, 0)

  const save = () => {
    if (!edition) return
    if (edition.nom.trim().length < 3) {
      toast('Donnez un nom à la formule')
      return
    }
    if (creation) {
      setFormules((l) => [...l, { ...edition, id: `custom-${l.length + 1}`, nom: edition.nom.trim() }])
      toast(`Formule « ${edition.nom.trim()} » créée`)
    } else {
      setFormules((l) => l.map((f) => (f.id === edition.id ? edition : f)))
      toast(`Formule « ${edition.nom} » mise à jour`)
    }
    setEdition(null)
    setCreation(false)
  }

  const toggle = (id: string, actif: boolean) => {
    setFormules((l) => l.map((f) => (f.id === id ? { ...f, actif } : f)))
    toast(actif ? 'Formule activée' : 'Formule désactivée : elle n’est plus proposée aux nouveaux clients')
  }

  return (
    <>
      <PageHeader
        title="Abonnements"
        description="Gérez les formules Sila : tarifs, fonctionnalités incluses et état de chaque offre."
        actions={
          <Btn
            variant="primary"
            onClick={() => {
              setCreation(true)
              setEdition(vide())
            }}
          >
            <Plus className="size-4" /> Créer une formule
          </Btn>
        }
      />

      <section className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4" aria-label="Résumé">
        <Summary label="Abonnés payants" value={formatNombre(totalAbonnes)} />
        <Summary label="Revenus mensuels" value={`${formatCompact(totalRevenus)} GNF`} />
        <Summary label="Abonnements expirés" value={formatNombre(totalExpires)} />
        <Summary label="Résiliations" value={formatNombre(totalResiliations)} />
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Formules">
        {formules.map((f) => (
          <Card key={f.id} className={`flex flex-col p-5 ${f.actif ? '' : 'opacity-70'}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold">{f.nom}</h2>
                <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
                  {f.prixGnf === 0 ? 'Gratuit' : formatGnf(f.prixGnf)}
                  {f.prixGnf > 0 && <span className="ml-1 text-sm font-normal text-muted-foreground">/ mois</span>}
                </p>
              </div>
              <Switch checked={f.actif} onChange={(v) => toggle(f.id, v)} label={`Formule ${f.nom} active`} />
            </div>

            <dl className="mt-5 grid grid-cols-3 gap-3 text-sm">
              <Stat label="Abonnés" value={formatNombre(f.abonnes)} />
              <Stat label="Actifs" value={formatNombre(f.actifs)} />
              <Stat label="Expirés" value={formatNombre(f.expires)} />
              <Stat label="Renouv." value={formatNombre(f.renouvellements)} />
              <Stat label="Résiliés" value={formatNombre(f.resiliations)} />
              <Stat label="Revenus" value={formatCompact(f.revenus)} />
            </dl>

            <ul className="mt-5 flex flex-1 flex-col gap-2 border-t pt-4 text-sm">
              {FONCTIONS.filter((fn) => f.fonctions[fn]).map((fn) => (
                <li key={fn} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  {fn}
                </li>
              ))}
              {FONCTIONS.every((fn) => !f.fonctions[fn]) && <li className="text-muted-foreground">Aucune fonctionnalité sélectionnée</li>}
            </ul>

            <div className="mt-5 flex items-center justify-between">
              <Badge tone={f.actif ? 'green' : 'neutral'}>{f.actif ? 'Active' : 'Désactivée'}</Badge>
              <Btn
                size="sm"
                onClick={() => {
                  setCreation(false)
                  setEdition(f)
                }}
              >
                <Pencil className="size-4" /> Modifier
              </Btn>
            </div>
          </Card>
        ))}
      </section>

      <Drawer
        open={!!edition}
        onClose={() => {
          setEdition(null)
          setCreation(false)
        }}
        title={creation ? 'Nouvelle formule' : `Modifier ${edition?.nom ?? ''}`}
        subtitle="Tarif et fonctionnalités accessibles"
        footer={
          <>
            <Btn variant="ghost" onClick={() => { setEdition(null); setCreation(false) }}>
              Annuler
            </Btn>
            <Btn variant="primary" onClick={save}>
              Enregistrer
            </Btn>
          </>
        }
      >
        {edition && (
          <div className="flex flex-col gap-5">
            <Field label="Nom de la formule">
              <input className={inputClass} value={edition.nom} onChange={(e) => setEdition({ ...edition, nom: e.target.value })} placeholder="Ex. Sila Ultime Plus" />
            </Field>
            <Field label="Prix mensuel (GNF)" hint="0 pour une formule gratuite">
              <input
                className={inputClass}
                type="number"
                inputMode="numeric"
                min={0}
                step={1000}
                value={edition.prixGnf}
                onChange={(e) => setEdition({ ...edition, prixGnf: Math.max(0, Number(e.target.value) || 0) })}
              />
            </Field>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Fonctionnalités incluses</legend>
              <ul className="divide-y rounded-xl border">
                {FONCTIONS.map((fn) => (
                  <li key={fn} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    {fn}
                    <Switch checked={!!edition.fonctions[fn]} onChange={(v) => setEdition({ ...edition, fonctions: { ...edition.fonctions, [fn]: v } })} label={fn} />
                  </li>
                ))}
              </ul>
            </fieldset>
          </div>
        )}
      </Drawer>
    </>
  )
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-xl font-semibold tracking-tight tabular-nums md:text-2xl">{value}</p>
    </Card>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-semibold tabular-nums">{value}</dd>
    </div>
  )
}
