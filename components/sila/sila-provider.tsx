'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { ThemeProvider } from 'next-themes'
import { DEMO_VEHICULES, type PlanId, type Vehicule } from '@/lib/sila-data'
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

type JeBouge = { active: boolean; since?: string }

export type Profil = {
  prenom: string
  nom: string
  telephone: string
  pays: string
  ville: string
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
  entreprise: string | null
  activerPro: (nom: string) => void
  transporteurs: Transporteur[]
  monTransporteur: Transporteur | null
  modifierMonTransporteur: (patch: Partial<Omit<Transporteur, 'id'>>) => void
  demandesTransport: DemandeTransport[]
  envoyerDemandeTransport: (d: NouvelleDemande) => string
  envoyerMessage: (demandeId: string, auteur: 'client' | 'transporteur', texte: string) => void
  changerStatut: (demandeId: string, statut: DemandeStatut, tarif?: number) => void
  marquerLu: (demandeId: string, cote: 'client' | 'transporteur') => void
  ready: boolean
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
  completeOnboarding: (data: { profil: Profil; plan: PlanId; vehicules: Vehicule[]; entreprise?: string | null }) => void
  resetOnboarding: () => void
  compteExiste: (telephone: string) => boolean
  seConnecter: (telephone: string) => boolean
}

const STORAGE_KEY = 'sila-session'

const DEFAULT_SESSION: Session = {
  onboarded: false,
  profil: { prenom: 'Mohamed', nom: 'Camara', telephone: '6XX XX XX XX', pays: 'Guinée', ville: 'Conakry' },
  plan: 'ultime',
  vehicules: DEMO_VEHICULES,
  activeVehiculeId: DEMO_VEHICULES[0].id,
  entreprise: null,
  monTransporteur: null,
  demandesTransport: DEMO_DEMANDES_TRANSPORT,
}

const STORAGE_VERSION = 2

// L'offre « ultime-plus » a été retirée : les comptes déjà enregistrés passent sur Ultime.
function normaliserPlan(plan: unknown): PlanId {
  return plan === 'standard' ? 'standard' : 'ultime'
}

const COMPTES_KEY = 'sila-comptes'

export const chiffresTelephone = (telephone: string) => telephone.replace(/\D/g, '')

type Compte = Omit<Session, 'onboarded'>

function lireComptes(): Record<string, Compte> {
  try {
    return JSON.parse(localStorage.getItem(COMPTES_KEY) ?? '{}')
  } catch {
    return {}
  }
}

function enregistrerCompte(session: Session) {
  const cle = chiffresTelephone(session.profil.telephone)
  if (!session.onboarded || !cle) return
  try {
    const { onboarded: _o, ...compte } = session
    localStorage.setItem(COMPTES_KEY, JSON.stringify({ ...lireComptes(), [cle]: compte }))
  } catch {}
}

const SilaContext = createContext<SilaState | null>(null)

export function SilaProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false)
  const [session, setSession] = useState<Session>(DEFAULT_SESSION)
  const [jeBouge, setJeBouge] = useState<JeBouge>({ active: false })

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY)
      if (saved) {
        const { version, camions: _c, demandes: _d, ...parsed } = JSON.parse(saved)
        const migrated = { ...DEFAULT_SESSION, ...parsed, plan: normaliserPlan(parsed.plan) }
        if (version !== STORAGE_VERSION && parsed.entreprise && !parsed.monTransporteur) {
          migrated.monTransporteur = nouveauTransporteur(parsed.entreprise, migrated.profil)
        }
        setSession(migrated)
      }
    } catch {}
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...session, version: STORAGE_VERSION }))
    } catch {}
    enregistrerCompte(session)
  }, [ready, session])

  const update = useCallback((patch: Partial<Session>) => setSession((s) => ({ ...s, ...patch })), [])

  const value = useMemo<SilaState>(
    () => ({
      ready,
      onboarded: session.onboarded,
      profil: session.profil,
      prenom: session.profil.prenom || 'Vous',
      plan: session.plan,
      setPlan: (plan) => update({ plan }),
      vehicules: session.vehicules,
      setVehicules: (vehicules) => update({ vehicules }),
      activeVehiculeId: session.activeVehiculeId,
      setActiveVehiculeId: (activeVehiculeId) => update({ activeVehiculeId }),
      jeBouge,
      setJeBouge,
      completeOnboarding: ({ profil, plan, vehicules, entreprise = null }) =>
        update({
          onboarded: true,
          profil,
          plan,
          vehicules,
          activeVehiculeId: vehicules[0]?.id ?? '',
          entreprise,
          monTransporteur: entreprise ? nouveauTransporteur(entreprise, profil) : null,
        }),
      entreprise: session.entreprise,
      activerPro: (nom) =>
        setSession((s) => {
          const entreprise = nom.trim() || 'Mon entreprise'
          return {
            ...s,
            entreprise,
            monTransporteur: s.monTransporteur ? { ...s.monTransporteur, nom: entreprise } : nouveauTransporteur(entreprise, s.profil),
          }
        }),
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
      resetOnboarding: () => {
        setJeBouge({ active: false })
        setSession(DEFAULT_SESSION)
      },
      compteExiste: (telephone) => Boolean(lireComptes()[chiffresTelephone(telephone)]),
      seConnecter: (telephone) => {
        const compte = lireComptes()[chiffresTelephone(telephone)]
        if (!compte) return false
        setJeBouge({ active: false })
        setSession({ ...DEFAULT_SESSION, ...compte, plan: normaliserPlan(compte.plan), onboarded: true })
        return true
      },
    }),
    [ready, session, jeBouge, update],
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
