'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Bike, Car, Check, Plus, Trash2, Truck } from 'lucide-react'
import { PageHeader, PrimaryButton, SecondaryButton } from '@/components/sila/primitives'
import { useSila } from '@/components/sila/sila-provider'
import { type Vehicule } from '@/lib/sila-data'
import { marquesPour } from '@/lib/sila-marques'
import { cn } from '@/lib/utils'

const CATEGORIES = [
  { id: 'Automobile', icon: Car },
  { id: 'Moto', icon: Bike },
  { id: 'Camion', icon: Truck },
]

const field = 'min-h-12 w-full rounded-2xl border border-border bg-card px-4 text-base outline-none focus:ring-2 focus:ring-primary'

export function VehiculesView() {
  const { vehicules, setVehicules, activeVehiculeId, setActiveVehiculeId } = useSila()
  const [adding, setAdding] = useState(false)

  function remove(id: string) {
    const next = vehicules.filter((v) => v.id !== id)
    setVehicules(next)
    if (id === activeVehiculeId && next[0]) setActiveVehiculeId(next[0].id)
  }

  return (
    <main className="flex flex-col gap-5 pb-32">
      <PageHeader title="Mes véhicules" subtitle="Le véhicule actif est utilisé pour vos trajets" back="/profil" />

      <ul className="flex flex-col gap-3 px-4">
        {vehicules.map((v) => {
          const active = v.id === activeVehiculeId
          const Icon = CATEGORIES.find((c) => c.id === v.categorie)?.icon ?? Car
          return (
            <li key={v.id} className={cn('flex items-center gap-3 rounded-3xl bg-card p-3 shadow-soft', active && 'ring-2 ring-primary')}>
              <span className="relative flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-accent text-primary">
                {v.image ? <Image src={v.image} alt="" fill sizes="96px" className="object-cover" /> : <Icon className="size-7" aria-hidden />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{v.marque} {v.modele} {v.annee}</p>
                <p className="truncate text-sm text-muted-foreground">{[v.categorie, v.couleur, v.immatriculation].filter(Boolean).join(' · ')}</p>
                {active ? (
                  <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary"><Check className="size-3.5" aria-hidden /> Véhicule actif</span>
                ) : (
                  <button type="button" onClick={() => setActiveVehiculeId(v.id)} className="mt-1 min-h-8 text-xs font-semibold text-primary">Définir comme actif</button>
                )}
              </div>
              <button type="button" onClick={() => remove(v.id)} aria-label={`Supprimer ${v.marque} ${v.modele}`} className="flex size-11 items-center justify-center rounded-full text-muted-foreground transition active:bg-muted">
                <Trash2 className="size-5" aria-hidden />
              </button>
            </li>
          )
        })}
      </ul>

      <div className="px-4">
        {adding ? (
          <AddVehicule
            onCancel={() => setAdding(false)}
            onAdd={(v) => {
              setVehicules([...vehicules, v])
              setAdding(false)
            }}
          />
        ) : (
          <SecondaryButton type="button" onClick={() => setAdding(true)}>
            <Plus className="size-5" aria-hidden /> Ajouter un véhicule
          </SecondaryButton>
        )}
      </div>
    </main>
  )
}

function AddVehicule({ onAdd, onCancel }: { onAdd: (v: Vehicule) => void; onCancel: () => void }) {
  const [categorie, setCategorie] = useState('Automobile')
  const [marque, setMarque] = useState('Toyota')
  const [modele, setModele] = useState(marquesPour('Automobile').Toyota[0])
  const marques = marquesPour(categorie)
  const [annee, setAnnee] = useState('2020')
  const [immat, setImmat] = useState('')

  return (
    <form
      className="flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft"
      onSubmit={(e) => {
        e.preventDefault()
        onAdd({ id: `v-${Date.now()}`, categorie, marque, modele, annee: Number(annee), immatriculation: immat || undefined, usage: 'Personnelle' })
      }}
    >
      <h2 className="text-lg font-bold">Nouveau véhicule</h2>
      <fieldset className="flex gap-2">
        <legend className="sr-only">Catégorie</legend>
        {CATEGORIES.map(({ id, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={categorie === id}
            onClick={() => {
              const first = Object.keys(marquesPour(id))[0]
              setCategorie(id)
              setMarque(first)
              setModele(marquesPour(id)[first][0])
            }}
            className={cn('flex min-h-16 flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-sm font-semibold transition', categorie === id ? 'bg-primary text-primary-foreground' : 'bg-muted')}
          >
            <Icon className="size-5" aria-hidden /> {id}
          </button>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        Marque
        <select
          className={field}
          value={marque}
          onChange={(e) => {
            setMarque(e.target.value)
            setModele(marques[e.target.value][0])
          }}
        >
          {Object.keys(marques).map((m) => <option key={m}>{m}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        Modèle
        <select className={field} value={modele} onChange={(e) => setModele(e.target.value)}>
          {(marques[marque] ?? []).map((m) => <option key={m}>{m}</option>)}
        </select>
      </label>
      <div className="flex gap-3">
        <label className="flex flex-1 flex-col gap-1.5 text-sm font-semibold">
          Année
          <input className={field} inputMode="numeric" value={annee} onChange={(e) => setAnnee(e.target.value.replace(/\D/g, '').slice(0, 4))} required />
        </label>
        <label className="flex flex-1 flex-col gap-1.5 text-sm font-semibold">
          Immatriculation
          <input className={field} value={immat} onChange={(e) => setImmat(e.target.value.toUpperCase())} placeholder="Optionnel" />
        </label>
      </div>
      <div className="flex gap-2">
        <SecondaryButton type="button" onClick={onCancel}>Annuler</SecondaryButton>
        <PrimaryButton type="submit" disabled={annee.length !== 4}>Enregistrer</PrimaryButton>
      </div>
    </form>
  )
}
