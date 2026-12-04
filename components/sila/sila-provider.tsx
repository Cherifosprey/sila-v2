'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { ThemeProvider } from 'next-themes'
import type { PlanId, Vehicule } from '@/lib/sila-data'
import {
  DEMO_DEMANDES_TRANSPORT,
  DEMO_TRANSPORTEURS,
  MOI,
  type DemandeStatut,
  type DemandeTransport,
  type Transporteur,
} from '@/lib/sila-flotte'

export const MON_TRANSPORTEUR_ID = 't-moi'

type NouvelleDemande = Omit<
  DemandeTransport,
  'id' | 'clientId' | 'statut' | 'messages' | 'nonLusPro' | 'nonLusClient' | 'createdAt' | 'tarif'
>

function nouveauTransporteur(nom: string, profil: Profil): Transporteur {
  return {
    id: MON_TRANSPORTEUR_ID,
    nom,
    description: 'Présentez vos services de transport aux clients Sila.',
    marchandises: ['Colis et divers'],
    zones: ['Grand Conakry'],
    telephone: profil.telephone,
    email: '',
    ville: `${profil.ville}`,
    vehicules: '',
  }
}

export type Profil = {
  prenom: string
  nom: string
  telephone: string
  pays: string
  ville: string
}

export type Role = 'utilisateur' | 'admin'

type JeBouge = { active: boolean; since?: string }

type ReponseCompte = {
  connecte: true
  onboarded: boolean
  utilisateur: {
    id: string
    nom: string
    telephone: string
    pays: string
    ville: string
    offre: 'standard' | 'ultime' | 'pro' | 'data'
    role: Role
  }
  vehicules: {
    id: string
    categorie: string
    marque: string
    modele: string
    annee: number | null
    usage: string | null
    couleur: string | null
    immatriculation: string | null
  }[]
  entreprise: string | null
}

type Session = {
  onboarded: boolean
  profil: Profil
  plan: PlanId
  vehicules: Vehicule[]
  activeVehiculeId: string
  entreprise: string | null
  monTransporteur: Transporteur | null
  demandesTransport: DemandeTransport[]
}

type SilaState = {
  ready: boolean
  connecte: boolean
  role: Role
  entreprise: string | null
  activerPro: (nom: string) => Promise<void>
  rafraichir: () => Promise<void>
  transporteurs: Transporteur[]
  monTransporteur: Transporteur | null
  modifierMonTransporteur: (patch: Partial<Omit<Transporteur, 'id'>>) => void
  demandesTransport: DemandeTransport[]
  envoyerDemandeTransport: (d: NouvelleDemande) => string
  envoyerMessage: (demandeId: string, auteur: 'client' | 'transporteur', texte: string) => void
  changerStatut: (demandeId: string, statut: DemandeStatut, tarif?: number) => void
  marquerLu: (demandeId: string, cote: 'client' | 'transporteur') => void
  onboarded: boolean
  profil: Profil
  prenom: string
  plan: PlanId
  setPlan: (p: PlanId) => void
  vehicules: Vehicule[]
  setVehicules: (v: Vehicule[]) => void
  activeVehiculeId: string
  setActiveVehiculeId: (id: string) => void
  jeBouge: JeBouge
  setJeBouge: (j: JeBouge) => void
  demanderCode: (
    telephone: string,
    mode: 'connexion' | 'inscription',
  ) => Promise<{ ok: boolean; erreur?: string; codeSimule?: string }>
  seConnecter: (
    telephone: string,
    code: string,
    mode?: 'connexion' | 'inscription',
    motDePasse?: string,
  ) => Promise<{ ok: boolean; erreur?: string; motDePasseRequis?: boolean; demo?: boolean }>
  completeOnboarding: (data: {
    profil: Profil
    plan: PlanId
    vehicules: Vehicule[]
    entreprise?: string | null
  }) => Promise<boolean>
  resetOnboarding: () => void
}

const PROFIL_VIDE: Profil = { prenom: '', nom: '', telephone: '', pays: 'Guinée', ville: 'Conakry' }

const DEFAULT_SESSION: Session = {
  onboarded: false,
  profil: PROFIL_VIDE,
  plan: 'standard',
  vehicules: [],
  activeVehiculeId: '',
  entreprise: null,
  monTransporteur: null,
  demandesTransport: DEMO_DEMANDES_TRANSPORT,
}

const telephoneNational = (telephone: string) => {
  const chiffres = telephone.replace(/\D/g, '').replace(/^224/, '')
  if (chiffres.length !== 9) return chiffres
  return `${chiffres.slice(0, 3)} ${chiffres.slice(3, 5)} ${chiffres.slice(5, 7)} ${chiffres.slice(7, 9)}`
}

function versVehicule(v: ReponseCompte['vehicules'][number]): Vehicule {
  return {
    id: v.id,
    categorie: v.categorie,
    marque: v.marque,
    modele: v.modele,
    annee: v.annee ?? new Date().getFullYear(),
    usage: v.usage ?? 'Personnelle',
    couleur: v.couleur ?? undefined,
    immatriculation: v.immatriculation ?? undefined,
    image: v.categorie === 'Automobile' ? '/images/vehicule-corolla.webp' : undefined,
  }
}

const SilaContext = createContext<SilaState | null>(null)

export function SilaProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false)
  const [connecte, setConnecte] = useState(false)
  const [role, setRole] = useState<Role>('utilisateur')
  const [session, setSession] = useState<Session>(DEFAULT_SESSION)
  const [jeBouge, setJeBouge] = useState<JeBouge>({ active: false })

  const update = useCallback((patch: Partial<Session>) => setSession((s) => ({ ...s, ...patch })), [])

  const appliquer = useCallback((compte: ReponseCompte | { connecte: false }) => {
    if (!('connecte' in compte) || !compte.connecte) {
      setConnecte(false)
      setRole('utilisateur')
      setSession(DEFAULT_SESSION)
      return
    }
    const u = compte.utilisateur
    const [prenom, ...reste] = (u.nom ?? '').trim().split(/\s+/)
    const profil: Profil = {
      prenom: prenom ?? '',
      nom: reste.join(' '),
      telephone: telephoneNational(u.telephone),
      pays: u.pays,
      ville: u.ville,
    }
    const liste = compte.vehicules.map(versVehicule)
    setConnecte(true)
    setRole(u.role)
    setSession((s) => ({
      ...s,
      onboarded: compte.onboarded,
      profil,
      plan: u.offre === 'standard' ? 'standard' : 'ultime',
      vehicules: liste,
      activeVehiculeId: liste.some((v) => v.id === s.activeVehiculeId) ? s.activeVehiculeId : liste[0]?.id ?? '',
      entreprise: compte.entreprise,
      monTransporteur:
        compte.entreprise && !s.monTransporteur ? nouveauTransporteur(compte.entreprise, profil) : s.monTransporteur,
    }))
  }, [])

  useEffect(() => {
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => appliquer(d))
      .catch(() => appliquer({ connecte: false }))
      .finally(() => setReady(true))
  }, [appliquer])

  const rafraichir = useCallback(async () => {
    try {
      const r = await fetch('/api/auth/session', { cache: 'no-store' })
      appliquer(await r.json())
    } catch {}
  }, [appliquer])

  const demanderCode = useCallback(async (telephone: string, mode: 'connexion' | 'inscription') => {
    try {
      const r = await fetch('/api/auth/code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telephone, mode }),
      })
      const d = await r.json()
      return r.ok
        ? { ok: true as const, codeSimule: d.codeSimule as string }
        : { ok: false as const, erreur: d.erreur as string }
    } catch {
      return { ok: false as const, erreur: 'Connexion impossible. Vérifiez votre réseau.' }
    }
  }, [])

  const seConnecter = useCallback(
    async (
      telephone: string,
      code: string,
      mode: 'connexion' | 'inscription' = 'connexion',
      motDePasse?: string,
    ) => {
      try {
        const r = await fetch('/api/auth/verifier', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ telephone, code, mode, motDePasse }),
        })
        const d = await r.json()
        if (!r.ok) return { ok: false as const, erreur: d.erreur as string }
        if (d.motDePasseRequis) return { ok: true as const, motDePasseRequis: true }
        if (d.compte) appliquer(d.compte)
        return { ok: true as const, demo: Boolean(d.demo) }
      } catch {
        return { ok: false as const, erreur: 'Connexion impossible. Vérifiez votre réseau.' }
      }
    },
    [appliquer],
  )

  const setPlan = useCallback((p: PlanId) => {
    setSession((s) => ({ ...s, plan: p }))
    fetch('/api/auth/abonnement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ offre: p }),
    }).catch(() => {})
  }, [])

  const setVehicules = useCallback((liste: Vehicule[]) => {
    setSession((s) => ({ ...s, vehicules: liste, activeVehiculeId: liste.some((v) => v.id === s.activeVehiculeId) ? s.activeVehiculeId : liste[0]?.id ?? '' }))
    fetch('/api/auth/vehicules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vehicules: liste }),
    }).catch(() => {})
  }, [])

  const setActiveVehiculeId = useCallback((activeVehiculeId: string) => update({ activeVehiculeId }), [update])

  const activerPro = useCallback(
    async (nom: string) => {
      const entrepriseNom = nom.trim() || 'Mon entreprise'
      setSession((s) => ({
        ...s,
        entreprise: entrepriseNom,
        monTransporteur: s.monTransporteur
          ? { ...s.monTransporteur, nom: entrepriseNom }
          : nouveauTransporteur(entrepriseNom, s.profil),
      }))
      try {
        await fetch('/api/flotte/pro', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nom: entrepriseNom,
            telephone: `+224${session.profil.telephone.replace(/\D/g, '')}`,
            ville: session.profil.ville,
            description: '',
            zones: ['Grand Conakry'],
            marchandises: ['Colis et divers'],
            categories: [],
          }),
        })
        // L'offre Pro n'est activée qu'après confirmation du paiement Chap Chap Pay.
      } catch {}
    },
    [session.profil.telephone, session.profil.ville],
  )

  const completeOnboarding = useCallback<SilaState['completeOnboarding']>(
    async ({ profil: p, plan: offre, vehicules: liste, entreprise: nom }) => {
      const premier = liste[0]
      try {
        const r = await fetch('/api/auth/profil', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            profil: p,
            plan: offre,
            vehicule: premier
              ? {
                  categorie: premier.categorie,
                  marque: premier.marque,
                  modele: premier.modele,
                  annee: premier.annee,
                  usage: premier.usage,
                }
              : undefined,
          }),
        })
        const d = await r.json()
        if (!r.ok) return false
        appliquer(d.compte)
        if (nom) await activerPro(nom)
        return true
      } catch {
        return false
      }
    },
    [appliquer, activerPro],
  )

  const resetOnboarding = useCallback(() => {
    setJeBouge({ active: false })
    setConnecte(false)
    setRole('utilisateur')
    setSession(DEFAULT_SESSION)
    fetch('/api/auth/deconnexion', { method: 'POST' }).catch(() => {})
  }, [])

  const value = useMemo<SilaState>(
    () => ({
      ready,
      connecte,
      role,
      onboarded: session.onboarded,
      profil: session.profil,
      prenom: session.profil.prenom || 'Vous',
      plan: session.plan,
      setPlan,
      vehicules: session.vehicules,
      setVehicules,
      activeVehiculeId: session.activeVehiculeId,
      setActiveVehiculeId,
      jeBouge,
      setJeBouge,
      entreprise: session.entreprise,
      activerPro,
      rafraichir,
      transporteurs: session.monTransporteur ? [session.monTransporteur, ...DEMO_TRANSPORTEURS] : DEMO_TRANSPORTEURS,
      monTransporteur: session.monTransporteur,
      modifierMonTransporteur: (patch) =>
        setSession((s) => (s.monTransporteur ? { ...s, monTransporteur: { ...s.monTransporteur, ...patch } } : s)),
      demandesTransport: session.demandesTransport,
      envoyerDemandeTransport: (d) => {
        const id = `dt-${Date.now()}`
        const demande: DemandeTransport = {
          ...d,
          id,
          clientId: MOI,
          statut: 'nouvelle',
          messages: [],
          nonLusPro: 1,
          nonLusClient: 0,
          createdAt: new Date().toISOString(),
        }
        setSession((s) => ({ ...s, demandesTransport: [demande, ...s.demandesTransport] }))
        return id
      },
      envoyerMessage: (demandeId, auteur, texte) =>
        setSession((s) => ({
          ...s,
          demandesTransport: s.demandesTransport.map((d) =>
            d.id === demandeId
              ? {
                  ...d,
                  messages: [...d.messages, { id: `m-${Date.now()}`, auteur, texte, date: new Date().toISOString() }],
                  nonLusPro: auteur === 'client' ? d.nonLusPro + 1 : d.nonLusPro,
                  nonLusClient: auteur === 'transporteur' ? d.nonLusClient + 1 : d.nonLusClient,
                }
              : d,
          ),
        })),
      changerStatut: (demandeId, statut, tarif) =>
        setSession((s) => ({
          ...s,
          demandesTransport: s.demandesTransport.map((d) =>
            d.id === demandeId ? { ...d, statut, tarif: tarif ?? d.tarif } : d,
          ),
        })),
      marquerLu: (demandeId, cote) =>
        setSession((s) => {
          const cible = s.demandesTransport.find((d) => d.id === demandeId)
          if (!cible || (cote === 'transporteur' ? cible.nonLusPro === 0 : cible.nonLusClient === 0)) return s
          return {
            ...s,
            demandesTransport: s.demandesTransport.map((d) =>
              d.id === demandeId ? (cote === 'transporteur' ? { ...d, nonLusPro: 0 } : { ...d, nonLusClient: 0 }) : d,
            ),
          }
        }),
      demanderCode,
      seConnecter,
      completeOnboarding,
      resetOnboarding,
    }),
    [
      ready,
      connecte,
      role,
      session,
      jeBouge,
      setPlan,
      setVehicules,
      setActiveVehiculeId,
      activerPro,
      rafraichir,
      demanderCode,
      seConnecter,
      completeOnboarding,
      resetOnboarding,
    ],
  )

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <SilaContext.Provider value={value}>{children}</SilaContext.Provider>
    </ThemeProvider>
  )
}

export function useSila() {
  const ctx = useContext(SilaContext)
  if (!ctx) throw new Error('useSila must be used inside SilaProvider')
  return ctx
}
