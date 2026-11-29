'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { Pencil, Plus, Trash2, Truck } from 'lucide-react'
import { PageHeader, PrimaryButton, SecondaryButton } from '@/components/sila/primitives'
import { Chargement, Field, inputClass } from '@/components/sila/flotte/flotte-parts'
import { ChoixMultiples, Erreur } from '@/components/sila/flotte/flotte-ui'
import type { Espace } from '@/components/sila/flotte/pro/pro-dashboard'
import { appel, fetcher } from '@/lib/flotte-fetch'
import { CATEGORIES_MARCHANDISE, ZONES_FLOTTE, type Catalogue, type Entreprise, type Vehicule } from '@/lib/flotte-types'
import { cn } from '@/lib/utils'

export function ProProfil() {
  const { data, mutate } = useSWR<Espace>('/api/flotte/pro', fetcher)
  const { data: catalogue } = useSWR<Catalogue>('/api/flotte/catalogue', fetcher)

  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader title="Mon entreprise" subtitle="Profil et véhicules" back="/flotte/pro" />
      {!data || !catalogue ? (
        <Chargement />
      ) : (
        <div className="rise flex flex-col gap-4 px-4">
          <FormEntreprise key={data.entreprise?.id ?? 'nouvelle'} entreprise={data.entreprise} catalogue={catalogue} onSaved={() => mutate()} />
          {data.entreprise && <Flotte vehicules={data.vehicules} catalogue={catalogue} onChange={() => mutate()} />}
        </div>
      )}
    </main>
  )
}

function FormEntreprise({ entreprise, catalogue, onSaved }: { entreprise: Entreprise | null; catalogue: Catalogue; onSaved: () => void }) {
  const router = useRouter()
  const [f, setF] = useState({
    nom: entreprise?.nom ?? '',
    telephone: entreprise?.telephone ?? '',
    email: entreprise?.email ?? '',
    ville: entreprise?.ville ?? '',
    description: entreprise?.description ?? '',
  })
  const [zones, setZones] = useState(entreprise?.zones ?? [])
  const [marchandises, setMarchandises] = useState(entreprise?.marchandises ?? [])
  const [categories, setCategories] = useState(entreprise?.categories ?? [])
  const [erreur, setErreur] = useState('')
  const [ok, setOk] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const maj = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }))

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setOk(false)
    setEnvoi(true)
    try {
      await appel('/api/flotte/pro', 'PUT', { ...f, zones, marchandises, categories })
      setOk(true)
      onSaved()
      if (!entreprise) router.push('/flotte/pro')
    } catch (err) {
      setErreur((err as Error).message)
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <form onSubmit={enregistrer} className="flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft">
      <h2 className="font-bold">Entreprise</h2>
      <Field label="Nom de l’entreprise" htmlFor="e-nom">
        <input id="e-nom" required value={f.nom} onChange={maj('nom')} className={inputClass} />
      </Field>
      <Field label="Téléphone" htmlFor="e-tel">
        <input id="e-tel" required type="tel" inputMode="tel" value={f.telephone} onChange={maj('telephone')} placeholder="+224 6XX XX XX XX" className={inputClass} />
      </Field>
      <Field label="E-mail" htmlFor="e-email" hint="facultatif">
        <input id="e-email" type="email" value={f.email} onChange={maj('email')} className={inputClass} />
      </Field>
      <Field label="Ville" htmlFor="e-ville">
        <input id="e-ville" value={f.ville} onChange={maj('ville')} placeholder="Conakry" className={inputClass} />
      </Field>
      <Field label="Présentation" htmlFor="e-desc" hint="facultatif">
        <textarea id="e-desc" rows={3} value={f.description} onChange={maj('description')} className={cn(inputClass, 'py-3 leading-6')} />
      </Field>
      <ChoixMultiples legende="Zones desservies" options={ZONES_FLOTTE} valeurs={zones} onChange={setZones} />
      <ChoixMultiples legende="Marchandises acceptées" options={CATEGORIES_MARCHANDISE} valeurs={marchandises} onChange={setMarchandises} />
      <ChoixMultiples legende="Types de véhicules" options={catalogue.categories.map((c) => c.nom)} valeurs={categories} onChange={setCategories} />
      <p className="text-xs leading-relaxed text-muted-foreground">Vous recevez les demandes qui correspondent à vos zones, marchandises et types de véhicules.</p>
      <Erreur message={erreur} />
      {ok && (
        <p role="status" className="text-sm font-semibold text-primary">
          Profil enregistré.
        </p>
      )}
      <PrimaryButton type="submit" disabled={envoi}>
        {envoi ? 'Enregistrement…' : entreprise ? 'Enregistrer' : 'Créer mon entreprise'}
      </PrimaryButton>
    </form>
  )
}

function Flotte({ vehicules, catalogue, onChange }: { vehicules: Vehicule[]; catalogue: Catalogue; onChange: () => void }) {
  const [edition, setEdition] = useState<Vehicule | 'nouveau' | null>(null)
  const [erreur, setErreur] = useState('')

  const supprimer = async (v: Vehicule) => {
    if (!window.confirm(`Supprimer ${v.marque} ${v.modele} (${v.immatriculation}) ?`)) return
    setErreur('')
    try {
      await appel(`/api/flotte/pro/vehicules/${v.id}`, 'DELETE')
      onChange()
    } catch (e) {
      setErreur((e as Error).message)
    }
  }

  return (
    <section id="vehicules" aria-labelledby="vehicules-titre" className="flex scroll-mt-24 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="vehicules-titre" className="font-bold">
          Mes véhicules ({vehicules.length})
        </h2>
        {edition === null && (
          <button type="button" onClick={() => setEdition('nouveau')} className="flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">
            <Plus className="size-4" aria-hidden /> Ajouter
          </button>
        )}
      </div>
      <Erreur message={erreur} />
      {edition !== null && (
        <FormVehicule
          vehicule={edition === 'nouveau' ? null : edition}
          catalogue={catalogue}
          onFin={(enregistre) => {
            setEdition(null)
            if (enregistre) onChange()
          }}
        />
      )}
      {vehicules.length === 0 && edition === null && <p className="rounded-3xl bg-card p-4 text-sm text-muted-foreground shadow-soft">Ajoutez votre premier véhicule.</p>}
      {vehicules.map((v) => (
        <article key={v.id} className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary">
            <Truck className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-bold">
              {v.marque} {v.modele}
              {v.annee && <span className="font-normal text-muted-foreground"> · {v.annee}</span>}
            </h3>
            <p className="truncate text-sm text-muted-foreground">
              {v.immatriculation} · {v.categorie}
              {v.capaciteKg !== null && ` · ${v.capaciteKg} kg`}
            </p>
            <p className={cn('text-xs font-semibold', v.disponible ? 'text-fluide' : 'text-muted-foreground')}>{v.disponible ? 'Disponible' : 'Indisponible'}</p>
          </div>
          <button type="button" onClick={() => setEdition(v)} aria-label={`Modifier ${v.immatriculation}`} className="flex size-11 items-center justify-center rounded-full bg-muted">
            <Pencil className="size-4" aria-hidden />
          </button>
          <button type="button" onClick={() => supprimer(v)} aria-label={`Supprimer ${v.immatriculation}`} className="flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Trash2 className="size-4" aria-hidden />
          </button>
        </article>
      ))}
    </section>
  )
}

function FormVehicule({ vehicule, catalogue, onFin }: { vehicule: Vehicule | null; catalogue: Catalogue; onFin: (enregistre: boolean) => void }) {
  const [marqueId, setMarqueId] = useState(vehicule ? String(vehicule.marqueId) : '')
  const [modeleId, setModeleId] = useState(vehicule ? String(vehicule.modeleId) : '')
  const [rechercheModele, setRechercheModele] = useState('')
  const [f, setF] = useState({
    annee: vehicule?.annee ? String(vehicule.annee) : '',
    categorie: vehicule?.categorie ?? '',
    immatriculation: vehicule?.immatriculation ?? '',
    capaciteKg: vehicule?.capaciteKg !== null && vehicule?.capaciteKg !== undefined ? String(vehicule.capaciteKg) : '',
    places: vehicule?.places !== null && vehicule?.places !== undefined ? String(vehicule.places) : '',
    infos: vehicule?.infos ?? '',
  })
  const [disponible, setDisponible] = useState(vehicule?.disponible ?? true)
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const maj = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }))

  const marque = catalogue.marques.find((m) => String(m.id) === marqueId)
  const modeles = useMemo(() => {
    const q = rechercheModele.trim().toLowerCase()
    return (marque?.modeles ?? []).filter((m) => !q || m.nom.toLowerCase().includes(q))
  }, [marque, rechercheModele])
  const prioritaires = catalogue.marques.filter((m) => m.prioritaire)
  const autres = catalogue.marques.filter((m) => !m.prioritaire)

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setEnvoi(true)
    const corps = { ...f, marqueId: Number(marqueId), modeleId: Number(modeleId), disponible, photoUrl: null }
    try {
      if (vehicule) await appel(`/api/flotte/pro/vehicules/${vehicule.id}`, 'PUT', corps)
      else await appel('/api/flotte/pro/vehicules', 'POST', corps)
      onFin(true)
    } catch (err) {
      setErreur((err as Error).message)
      setEnvoi(false)
    }
  }

  const annee = new Date().getFullYear()

  return (
    <form onSubmit={enregistrer} className="flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft ring-2 ring-primary">
      <h3 className="font-bold">{vehicule ? 'Modifier le véhicule' : 'Nouveau véhicule'}</h3>
      <Field label="Marque" htmlFor="v-marque">
        <select
          id="v-marque"
          required
          value={marqueId}
          onChange={(e) => {
            setMarqueId(e.target.value)
            setModeleId('')
            setRechercheModele('')
          }}
          className={inputClass}
        >
          <option value="">Choisir une marque…</option>
          <optgroup label="Les plus courantes">
            {prioritaires.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nom}
              </option>
            ))}
          </optgroup>
          <optgroup label="Toutes les marques">
            {autres.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nom}
              </option>
            ))}
          </optgroup>
        </select>
      </Field>
      {marque && marque.modeles.length > 12 && (
        <Field label="Filtrer les modèles" htmlFor="v-recherche">
          <input id="v-recherche" type="search" value={rechercheModele} onChange={(e) => setRechercheModele(e.target.value)} placeholder="Ex. Hilux" className={inputClass} />
        </Field>
      )}
      <Field label="Modèle" htmlFor="v-modele">
        <select id="v-modele" required disabled={!marque} value={modeleId} onChange={(e) => setModeleId(e.target.value)} className={inputClass}>
          <option value="">{marque ? `Choisir parmi ${modeles.length} modèle${modeles.length > 1 ? 's' : ''}…` : 'Choisissez d’abord la marque'}</option>
          {modeles.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nom}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Type de véhicule" htmlFor="v-cat">
        <select id="v-cat" required value={f.categorie} onChange={maj('categorie')} className={inputClass}>
          <option value="">Choisir…</option>
          {catalogue.categories.map((c) => (
            <option key={c.id}>{c.nom}</option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Immatriculation" htmlFor="v-immat">
          <input id="v-immat" required value={f.immatriculation} onChange={maj('immatriculation')} placeholder="RC 1234 A" className={cn(inputClass, 'uppercase')} />
        </Field>
        <Field label="Année" htmlFor="v-annee">
          <input id="v-annee" type="number" inputMode="numeric" min={1950} max={annee + 1} value={f.annee} onChange={maj('annee')} placeholder={String(annee - 8)} className={inputClass} />
        </Field>
        <Field label="Capacité (kg)" htmlFor="v-cap">
          <input id="v-cap" type="number" inputMode="numeric" min={0} value={f.capaciteKg} onChange={maj('capaciteKg')} className={inputClass} />
        </Field>
        <Field label="Places" htmlFor="v-places">
          <input id="v-places" type="number" inputMode="numeric" min={0} value={f.places} onChange={maj('places')} className={inputClass} />
        </Field>
      </div>
      <Field label="Remarques" htmlFor="v-infos" hint="facultatif">
        <textarea id="v-infos" rows={2} value={f.infos} onChange={maj('infos')} className={cn(inputClass, 'py-3 leading-6')} />
      </Field>
      <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
        <input type="checkbox" checked={disponible} onChange={(e) => setDisponible(e.target.checked)} className="size-5 accent-primary" />
        Disponible pour des transports
      </label>
      <Erreur message={erreur} />
      <PrimaryButton type="submit" disabled={envoi}>
        {envoi ? 'Enregistrement…' : 'Enregistrer le véhicule'}
      </PrimaryButton>
      <SecondaryButton type="button" onClick={() => onFin(false)}>
        Annuler
      </SecondaryButton>
    </form>
  )
}
