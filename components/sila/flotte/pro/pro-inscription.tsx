'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { ArrowLeft, Building2, Check, CreditCard, FileText, ShieldCheck, Truck } from 'lucide-react'
import { PageHeader, PrimaryButton } from '@/components/sila/primitives'
import { Field, inputClass } from '@/components/sila/flotte/flotte-parts'
import { PaiementSheet, type PaiementOuvert } from '@/components/sila/abonnement/paiement-sheet'
import { appel, fetcher } from '@/lib/flotte-fetch'
import { PRO_OFFERS } from '@/lib/sila-data'
import { CATEGORIES_MARCHANDISE, STATUTS_VERIFICATION, ZONES_FLOTTE, type Entreprise, type StatutVerification } from '@/lib/flotte-types'
import { cn } from '@/lib/utils'
import type { Espace } from '@/components/sila/flotte/pro/pro-dashboard'

const ETAPES = ['responsable', 'entreprise', 'administratif', 'activite', 'offre', 'statut'] as const
type Etape = (typeof ETAPES)[number]

const TITRES: Record<Etape, { titre: string; texte: string }> = {
  responsable: { titre: 'Le responsable', texte: 'La personne qui suit le dossier pour l’entreprise.' },
  entreprise: { titre: 'Votre entreprise', texte: 'Les informations visibles par les clients de Sila.' },
  administratif: { titre: 'Informations administratives', texte: 'Elles servent uniquement à la vérification par l’administration Sila.' },
  activite: { titre: 'Votre activité de transport', texte: 'Ce que vous transportez, où et avec quels véhicules.' },
  offre: { titre: 'Offre Flotte Pro', texte: 'Le règlement se fait auprès de Chap Chap Pay, en mode test tant que la production n’est pas autorisée.' },
  statut: { titre: 'Votre dossier', texte: 'Le paiement ne vaut pas validation : l’administration Sila vérifie chaque entreprise.' },
}

type Formulaire = {
  nom: string
  nomCommercial: string
  telephone: string
  email: string
  ville: string
  description: string
  secteur: string
  adresse: string
  pays: string
  lat: string
  lng: string
  whatsapp: string
  siteWeb: string
  responsableNom: string
  responsableFonction: string
  responsableEmail: string
  rccm: string
  nif: string
  formeJuridique: string
  capacite: string
  nombreVehicules: string
  disponibilites: string
  zones: string[]
  marchandises: string[]
  categories: string[]
}

const VIDE: Formulaire = {
  nom: '', nomCommercial: '', telephone: '', email: '', ville: 'Conakry', description: '', secteur: '',
  adresse: '', pays: 'Guinée', lat: '', lng: '', whatsapp: '', siteWeb: '', responsableNom: '',
  responsableFonction: '', responsableEmail: '', rccm: '', nif: '', formeJuridique: '', capacite: '',
  nombreVehicules: '', disponibilites: '', zones: [], marchandises: [], categories: [],
}

function depuisEntreprise(e: Entreprise | null): Formulaire {
  if (!e) return VIDE
  return {
    ...VIDE,
    nom: e.nom ?? '',
    nomCommercial: e.nomCommercial ?? '',
    telephone: e.telephone ?? '',
    email: e.email ?? '',
    ville: e.ville ?? 'Conakry',
    description: e.description ?? '',
    secteur: e.secteur ?? '',
    adresse: e.adresse ?? '',
    pays: e.pays ?? 'Guinée',
    lat: e.lat != null ? String(e.lat) : '',
    lng: e.lng != null ? String(e.lng) : '',
    whatsapp: e.whatsapp ?? '',
    siteWeb: e.siteWeb ?? '',
    responsableNom: e.responsableNom ?? '',
    responsableFonction: e.responsableFonction ?? '',
    responsableEmail: e.responsableEmail ?? '',
    rccm: e.rccm ?? '',
    nif: e.nif ?? '',
    formeJuridique: e.formeJuridique ?? '',
    capacite: e.capacite ?? '',
    nombreVehicules: e.nombreVehicules != null ? String(e.nombreVehicules) : '',
    disponibilites: e.disponibilites ?? '',
    zones: e.zones ?? [],
    marchandises: e.marchandises ?? [],
    categories: e.categories ?? [],
  }
}

export function ProInscription() {
  const { data, mutate } = useSWR<Espace>('/api/flotte/pro', fetcher)
  const [etape, setEtape] = useState<Etape>('responsable')
  const [form, setForm] = useState<Formulaire>(VIDE)
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [paiement, setPaiement] = useState<PaiementOuvert | null>(null)
  const [initialise, setInitialise] = useState(false)

  useEffect(() => {
    if (data && !initialise) {
      setForm(depuisEntreprise(data.entreprise))
      setInitialise(true)
      if (data.entreprise?.statutVerification && data.entreprise.statutVerification !== 'inscription-incomplete') setEtape('statut')
    }
  }, [data, initialise])

  const maj = (k: keyof Formulaire, v: string | string[]) => setForm((f) => ({ ...f, [k]: v }))
  const basculer = (k: 'zones' | 'marchandises' | 'categories', valeur: string) =>
    setForm((f) => ({ ...f, [k]: f[k].includes(valeur) ? f[k].filter((x) => x !== valeur) : [...f[k], valeur] }))

  const enregistrer = async (): Promise<boolean> => {
    setErreur('')
    setEnvoi(true)
    try {
      await appel('/api/flotte/pro', 'PUT', form)
      await mutate()
      return true
    } catch (e) {
      setErreur((e as Error).message)
      return false
    } finally {
      setEnvoi(false)
    }
  }

  const suivant = async () => {
    const ok = await enregistrer()
    if (!ok) return
    const i = ETAPES.indexOf(etape)
    setEtape(ETAPES[Math.min(i + 1, ETAPES.length - 1)])
  }

  const payer = async () => {
    setErreur('')
    setEnvoi(true)
    try {
      if (!(await enregistrer())) return
      setEnvoi(true)
      const r = await fetch('/api/paiements/initier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offre: 'pro' }),
      })
      const d = (await r.json().catch(() => ({}))) as { erreur?: string; montant?: number; url?: string; moyens?: string[] }
      if (!r.ok || !d.url || !d.montant) {
        setErreur(d.erreur ?? 'Le paiement est momentanément indisponible.')
        return
      }
      setPaiement({ offre: 'pro', montant: d.montant, url: d.url, moyens: d.moyens ?? [] })
    } catch {
      setErreur('Connexion impossible. Vérifiez votre réseau.')
    } finally {
      setEnvoi(false)
    }
  }

  const statut = (data?.entreprise?.statutVerification ?? 'inscription-incomplete') as StatutVerification
  const info = STATUTS_VERIFICATION[statut]
  const offre = PRO_OFFERS.find((o) => o.id === 'pro')!

  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader title="Inscription professionnelle" subtitle="Flotte Pro" back="/flotte/pro" icon={<Building2 className="size-5" aria-hidden />} />

      <div className="mx-4 flex items-center gap-2">
        {ETAPES.map((e, i) => (
          <span key={e} className={cn('h-1.5 flex-1 rounded-full', i <= ETAPES.indexOf(etape) ? 'bg-primary' : 'bg-muted')} aria-hidden />
        ))}
      </div>

      <section className="mx-4 flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft">
        <div className="flex flex-col gap-1">
          <h1 className="text-lg font-extrabold leading-tight">{TITRES[etape].titre}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{TITRES[etape].texte}</p>
        </div>

        {etape === 'responsable' && (
          <div className="flex flex-col gap-3">
            <Field label="Nom et prénom" htmlFor="responsableNom">
              <input id="responsableNom" className={inputClass} value={form.responsableNom} onChange={(e) => maj('responsableNom', e.target.value)} autoComplete="name" />
            </Field>
            <Field label="Fonction" htmlFor="responsableFonction">
              <input id="responsableFonction" className={inputClass} value={form.responsableFonction} onChange={(e) => maj('responsableFonction', e.target.value)} placeholder="Gérant, directeur…" />
            </Field>
            <Field label="Téléphone professionnel" htmlFor="telephone">
              <input id="telephone" className={inputClass} inputMode="tel" value={form.telephone} onChange={(e) => maj('telephone', e.target.value)} placeholder="+224 6XX XX XX XX" />
            </Field>
            <Field label="Adresse électronique" htmlFor="responsableEmail">
              <input id="responsableEmail" className={inputClass} inputMode="email" value={form.responsableEmail} onChange={(e) => maj('responsableEmail', e.target.value)} />
            </Field>
          </div>
        )}

        {etape === 'entreprise' && (
          <div className="flex flex-col gap-3">
            <Field label="Raison sociale" htmlFor="nom">
              <input id="nom" className={inputClass} value={form.nom} onChange={(e) => maj('nom', e.target.value)} />
            </Field>
            <Field label="Nom commercial" htmlFor="nomCommercial" hint="facultatif">
              <input id="nomCommercial" className={inputClass} value={form.nomCommercial} onChange={(e) => maj('nomCommercial', e.target.value)} />
            </Field>
            <Field label="Secteur d’activité" htmlFor="secteur">
              <input id="secteur" className={inputClass} value={form.secteur} onChange={(e) => maj('secteur', e.target.value)} placeholder="Transport de marchandises" />
            </Field>
            <Field label="Description" htmlFor="description" hint="visible par les clients">
              <textarea id="description" className={cn(inputClass, 'min-h-24 py-3')} value={form.description} onChange={(e) => maj('description', e.target.value)} />
            </Field>
            <Field label="Adresse du siège" htmlFor="adresse">
              <input id="adresse" className={inputClass} value={form.adresse} onChange={(e) => maj('adresse', e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Ville" htmlFor="ville">
                <input id="ville" className={inputClass} value={form.ville} onChange={(e) => maj('ville', e.target.value)} />
              </Field>
              <Field label="Pays" htmlFor="pays">
                <input id="pays" className={inputClass} value={form.pays} onChange={(e) => maj('pays', e.target.value)} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Latitude GPS" htmlFor="lat" hint="facultatif">
                <input id="lat" className={inputClass} inputMode="decimal" value={form.lat} onChange={(e) => maj('lat', e.target.value)} placeholder="9.509" />
              </Field>
              <Field label="Longitude GPS" htmlFor="lng" hint="facultatif">
                <input id="lng" className={inputClass} inputMode="decimal" value={form.lng} onChange={(e) => maj('lng', e.target.value)} placeholder="-13.712" />
              </Field>
            </div>
            <Field label="WhatsApp" htmlFor="whatsapp" hint="facultatif">
              <input id="whatsapp" className={inputClass} inputMode="tel" value={form.whatsapp} onChange={(e) => maj('whatsapp', e.target.value)} />
            </Field>
            <Field label="Site web" htmlFor="siteWeb" hint="facultatif">
              <input id="siteWeb" className={inputClass} inputMode="url" value={form.siteWeb} onChange={(e) => maj('siteWeb', e.target.value)} placeholder="https://" />
            </Field>
            <Field label="E-mail de l’entreprise" htmlFor="email" hint="facultatif">
              <input id="email" className={inputClass} inputMode="email" value={form.email} onChange={(e) => maj('email', e.target.value)} />
            </Field>
          </div>
        )}

        {etape === 'administratif' && (
          <div className="flex flex-col gap-3">
            <Field label="Numéro RCCM" htmlFor="rccm">
              <input id="rccm" className={inputClass} value={form.rccm} onChange={(e) => maj('rccm', e.target.value)} />
            </Field>
            <Field label="Numéro d’identification fiscale (NIF)" htmlFor="nif">
              <input id="nif" className={inputClass} value={form.nif} onChange={(e) => maj('nif', e.target.value)} />
            </Field>
            <Field label="Forme juridique" htmlFor="formeJuridique">
              <input id="formeJuridique" className={inputClass} value={form.formeJuridique} onChange={(e) => maj('formeJuridique', e.target.value)} placeholder="SARL, SA, entreprise individuelle…" />
            </Field>
            <p className="flex items-start gap-2 rounded-2xl bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">
              <FileText className="mt-0.5 size-4 shrink-0" aria-hidden />
              Les scans du RCCM et du justificatif fiscal sont demandés par l’administration après examen du dossier. Aucun document n’est inventé ni publié : ils restent réservés aux personnes autorisées.
            </p>
          </div>
        )}

        {etape === 'activite' && (
          <div className="flex flex-col gap-4">
            <Groupe titre="Zones desservies" valeurs={ZONES_FLOTTE} choisies={form.zones} onToggle={(v) => basculer('zones', v)} />
            <Groupe titre="Marchandises acceptées" valeurs={CATEGORIES_MARCHANDISE} choisies={form.marchandises} onToggle={(v) => basculer('marchandises', v)} />
            <Groupe titre="Types de véhicules" valeurs={['Automobile', 'Camion', 'Moto']} choisies={form.categories} onToggle={(v) => basculer('categories', v)} />
            <Field label="Capacité de transport" htmlFor="capacite">
              <input id="capacite" className={inputClass} value={form.capacite} onChange={(e) => maj('capacite', e.target.value)} placeholder="10 à 30 tonnes" />
            </Field>
            <Field label="Nombre de véhicules" htmlFor="nombreVehicules">
              <input id="nombreVehicules" className={inputClass} inputMode="numeric" value={form.nombreVehicules} onChange={(e) => maj('nombreVehicules', e.target.value.replace(/\D/g, ''))} />
            </Field>
            <Field label="Disponibilités" htmlFor="disponibilites" hint="facultatif">
              <input id="disponibilites" className={inputClass} value={form.disponibilites} onChange={(e) => maj('disponibilites', e.target.value)} placeholder="Du lundi au samedi, 7 h – 19 h" />
            </Field>
          </div>
        )}

        {etape === 'offre' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2 rounded-3xl bg-deep p-5 text-deep-foreground">
              <p className="flex items-center gap-2 text-sm text-deep-foreground/70">
                <Truck className="size-4" aria-hidden /> {offre.name}
              </p>
              <p className="font-display text-3xl font-bold">
                {offre.price} <span className="text-sm font-semibold">/ mois</span>
              </p>
              <p className="text-sm text-deep-foreground/80">{offre.detail}</p>
              <ul className="flex flex-col gap-1.5 text-sm">
                {offre.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden /> {f}
                  </li>
                ))}
              </ul>
            </div>
            {data?.abonnement?.actif ? (
              <p className="rounded-2xl bg-fluide/15 p-4 text-sm font-medium text-fluide">
                Abonnement actif jusqu’au {new Date(data.abonnement.fin).toLocaleDateString('fr-FR')}.
              </p>
            ) : (
              <PrimaryButton type="button" onClick={payer} disabled={envoi}>
                <CreditCard className="mr-2 size-5" aria-hidden /> {envoi ? 'Ouverture du paiement…' : 'Payer avec Chap Chap Pay'}
              </PrimaryButton>
            )}
            <p className="text-xs leading-relaxed text-muted-foreground">
              Le montant est calculé côté serveur et réglé sur le véritable bac à sable Chap Chap Pay. Aucune réussite n’est simulée localement : l’abonnement est confirmé après vérification du paiement.
            </p>
          </div>
        )}

        {etape === 'statut' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1 rounded-2xl bg-muted p-4">
              <p className="flex items-center gap-2 font-bold">
                <ShieldCheck className="size-4" aria-hidden /> {info.label}
              </p>
              <p className="text-sm text-muted-foreground">{info.aide}</p>
              {data?.entreprise?.motifStatut && <p className="text-sm text-muted-foreground">Motif : {data.entreprise.motifStatut}</p>}
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Une entreprise non validée accède à un espace limité : elle complète son dossier et suit son statut, mais ne reçoit pas de demandes commerciales.
            </p>
            <Link href="/flotte/pro" className="flex min-h-12 items-center justify-center rounded-2xl bg-primary px-4 font-semibold text-primary-foreground">
              Retour au tableau de bord
            </Link>
          </div>
        )}

        {erreur && (
          <p className="rounded-2xl bg-destructive/10 p-3 text-sm font-medium text-destructive" role="alert">
            {erreur}
          </p>
        )}
      </section>

      {etape !== 'statut' && (
        <div className="mx-4 flex gap-2">
          {etape !== 'responsable' && (
            <button
              type="button"
              onClick={() => setEtape(ETAPES[ETAPES.indexOf(etape) - 1])}
              className="flex min-h-12 items-center gap-2 rounded-2xl bg-muted px-4 font-semibold"
            >
              <ArrowLeft className="size-4" aria-hidden /> Retour
            </button>
          )}
          {etape !== 'offre' && (
            <PrimaryButton type="button" onClick={suivant} disabled={envoi} className="flex-1">
              {envoi ? 'Enregistrement…' : 'Enregistrer et continuer'}
            </PrimaryButton>
          )}
          {etape === 'offre' && (
            <button type="button" onClick={() => setEtape('statut')} className="flex min-h-12 flex-1 items-center justify-center rounded-2xl bg-muted px-4 font-semibold">
              Voir mon statut
            </button>
          )}
        </div>
      )}

      {paiement && <PaiementSheet paiement={paiement} onFermer={() => setPaiement(null)} />}
    </main>
  )
}

function Groupe({ titre, valeurs, choisies, onToggle }: { titre: string; valeurs: string[]; choisies: string[]; onToggle: (v: string) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-semibold">{titre}</legend>
      <div className="flex flex-wrap gap-2">
        {valeurs.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={choisies.includes(v)}
            onClick={() => onToggle(v)}
            className={cn(
              'min-h-10 rounded-full border px-3 text-sm font-medium transition',
              choisies.includes(v) ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card',
            )}
          >
            {v}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
