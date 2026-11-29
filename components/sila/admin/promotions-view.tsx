'use client'

import { useState } from 'react'
import { Plus, Tag } from 'lucide-react'
import { OFFRE_LABEL, type OffreId } from '@/lib/admin-data'
import type { Promo } from '@/lib/admin-extra'
import { formatDate, formatGnf, formatNombre } from '@/lib/admin-format'
import { Badge, Btn, Card, Drawer, Field, inputClass, Kpi, PageHeader, ProgressBar, SelectField, Switch, useToast } from './ui'

const OFFRES_PROMO: OffreId[] = ['ultime', 'pro', 'data']

const vide = (): Promo => ({ id: '', code: '', type: 'pourcentage', valeur: 10, debut: '', fin: '', limite: 100, utilisations: 0, offres: ['ultime'], actif: true })

export function PromotionsView({ promos: initial }: { promos: Promo[] }) {
  const toast = useToast()
  const [promos, setPromos] = useState(initial)
  const [edition, setEdition] = useState<Promo | null>(null)

  const libelleValeur = (p: Promo) => (p.type === 'pourcentage' ? `-${p.valeur} %` : `-${formatGnf(p.valeur)}`)

  const save = () => {
    if (!edition) return
    const code = edition.code.trim().toUpperCase()
    if (code.length < 4 || !edition.debut || !edition.fin || edition.offres.length === 0) {
      toast('Renseignez le code, les dates et au moins un abonnement')
      return
    }
    if (edition.fin < edition.debut) {
      toast('La date de fin doit suivre la date de début')
      return
    }
    if (promos.some((p) => p.code === code && p.id !== edition.id)) {
      toast('Ce code existe déjà')
      return
    }
    setPromos((l) => [{ ...edition, code, id: `p${l.length + 1}` }, ...l])
    toast(`Code ${code} créé`)
    setEdition(null)
  }

  return (
    <>
      <PageHeader
        title="Promotions"
        description="Codes promo, réductions et campagnes limitées dans le temps."
        actions={
          <Btn variant="primary" onClick={() => setEdition(vide())}>
            <Plus className="size-4" /> Créer un code
          </Btn>
        }
      />

      <section className="grid grid-cols-2 gap-3 md:gap-4" aria-label="Indicateurs">
        <Kpi label="Codes actifs" value={formatNombre(promos.filter((p) => p.actif).length)} icon={Tag} spark={[1, 2, 2, 3, 3, 4, promos.filter((p) => p.actif).length]} />
        <Kpi label="Utilisations" value={formatNombre(promos.reduce((s, p) => s + p.utilisations, 0))} icon={Tag} spark={[10, 30, 60, 90, 140, 180, promos.reduce((s, p) => s + p.utilisations, 0)]} delay={40} />
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Codes promo">
        {promos.map((p) => {
          const epuise = p.utilisations >= p.limite
          return (
            <Card key={p.id} className="flex flex-col gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-lg font-semibold tracking-wide">{p.code}</p>
                  <p className="text-2xl font-semibold text-primary tabular-nums">{libelleValeur(p)}</p>
                </div>
                <Switch
                  checked={p.actif}
                  label={`Code ${p.code} actif`}
                  onChange={(v) => {
                    setPromos((l) => l.map((x) => (x.id === p.id ? { ...x, actif: v } : x)))
                    toast(v ? `Code ${p.code} activé` : `Code ${p.code} désactivé`)
                  }}
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {p.offres.map((o) => (
                  <Badge key={o} tone="blue">
                    {OFFRE_LABEL[o]}
                  </Badge>
                ))}
                {epuise && <Badge tone="amber">Épuisé</Badge>}
              </div>
              <div>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="text-muted-foreground">Utilisations</span>
                  <span className="tabular-nums">
                    {p.utilisations} / {p.limite}
                  </span>
                </div>
                <ProgressBar value={(p.utilisations / p.limite) * 100} />
              </div>
              <p className="text-xs text-muted-foreground">
                Du {formatDate(p.debut)} au {formatDate(p.fin)}
              </p>
            </Card>
          )
        })}
      </section>

      <Drawer
        open={!!edition}
        onClose={() => setEdition(null)}
        title="Nouveau code promo"
        footer={
          <>
            <Btn variant="ghost" onClick={() => setEdition(null)}>
              Annuler
            </Btn>
            <Btn variant="primary" onClick={save}>
              Créer
            </Btn>
          </>
        }
      >
        {edition && (
          <div className="flex flex-col gap-5">
            <Field label="Code">
              <input className={`${inputClass} font-mono uppercase`} value={edition.code} onChange={(e) => setEdition({ ...edition, code: e.target.value })} placeholder="BIENVENUE20" />
            </Field>
            <SelectField
              label="Type de réduction"
              value={edition.type}
              onChange={(v) => setEdition({ ...edition, type: v as Promo['type'], valeur: v === 'pourcentage' ? 10 : 10000 })}
              options={[{ value: 'pourcentage', label: 'Pourcentage' }, { value: 'montant', label: 'Montant en GNF' }]}
            />
            <Field label={edition.type === 'pourcentage' ? 'Réduction (%)' : 'Réduction (GNF)'}>
              <input className={inputClass} type="number" inputMode="numeric" min={1} max={edition.type === 'pourcentage' ? 100 : undefined} value={edition.valeur} onChange={(e) => setEdition({ ...edition, valeur: Math.max(1, Number(e.target.value) || 1) })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Début">
                <input className={inputClass} type="date" value={edition.debut} onChange={(e) => setEdition({ ...edition, debut: e.target.value })} />
              </Field>
              <Field label="Fin">
                <input className={inputClass} type="date" value={edition.fin} onChange={(e) => setEdition({ ...edition, fin: e.target.value })} />
              </Field>
            </div>
            <Field label="Nombre d’utilisations maximum">
              <input className={inputClass} type="number" inputMode="numeric" min={1} value={edition.limite} onChange={(e) => setEdition({ ...edition, limite: Math.max(1, Number(e.target.value) || 1) })} />
            </Field>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Abonnements concernés</legend>
              <ul className="divide-y rounded-xl border">
                {OFFRES_PROMO.map((o) => (
                  <li key={o} className="flex items-center justify-between px-4 py-3 text-sm">
                    {OFFRE_LABEL[o]}
                    <Switch
                      checked={edition.offres.includes(o)}
                      label={OFFRE_LABEL[o]}
                      onChange={(v) => setEdition({ ...edition, offres: v ? [...edition.offres, o] : edition.offres.filter((x) => x !== o) })}
                    />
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
