import 'server-only'
import { randomUUID } from 'node:crypto'
import { OSM_STATIONS_TOTAL } from '@/lib/sila-osm'
import type { Commande, Compte, JournalEntree, Role, Station, StatutCommande, StatutCompte } from '@/lib/portail-types'
import { ErreurPortail } from './regles'

export type CompteInterne = Compte & {
  version: number
  motDePasseHash: string | null
  codeHash: string | null
}

export type Contexte = { compteId: string; role: Role | 'systeme'; stationId: string | null }

export type NouveauCompte = {
  role: Exclude<Role, 'super_admin'>
  prenom: string
  nom: string
  telephone: string
  email: string
  stationId: string | null
  codeHash: string
  codeExpire: string
}

export type MajCompte = Partial<{
  statut: StatutCompte
  stationId: string | null
  codeHash: string | null
  codeExpire: string | null
  motDePasseHash: string | null
  invaliderSessions: boolean
}>

export type NouvelleEntree = Omit<JournalEntree, 'id' | 'creeLe'> & { acteurId: string }
type EntreeInterne = JournalEntree & { acteurId: string }

export interface PortailStore {
  mode: 'postgres' | 'memoire'
  compteParIdentifiant(ctx: Contexte, identifiant: string): Promise<CompteInterne | null>
  compte(ctx: Contexte, id: string): Promise<CompteInterne | null>
  comptes(ctx: Contexte, role: Exclude<Role, 'super_admin'>): Promise<CompteInterne[]>
  creerCompte(ctx: Contexte, c: NouveauCompte): Promise<CompteInterne>
  majCompte(ctx: Contexte, id: string, m: MajCompte): Promise<CompteInterne>
  noterConnexion(ctx: Contexte, id: string): Promise<void>
  stations(ctx: Contexte): Promise<Station[]>
  station(ctx: Contexte, id: string): Promise<Station | null>
  creerStation(ctx: Contexte, s: Pick<Station, 'nom' | 'quartier' | 'adresse'>): Promise<Station>
  majStation(ctx: Contexte, id: string, m: Partial<Pick<Station, 'nom' | 'quartier' | 'adresse' | 'active'>>): Promise<Station>
  majCarburant(ctx: Contexte, id: string, carburant: 'essence' | 'gasoil', disponible: boolean, par: string): Promise<Station>
  commandes(ctx: Contexte, stationId: string | null): Promise<Commande[]>
  majCommande(ctx: Contexte, id: string, stationId: string, statut: StatutCommande): Promise<Commande>
  journaliser(ctx: Contexte, e: NouvelleEntree): Promise<void>
  journal(ctx: Contexte, filtre: { acteurId?: string; espaceTotal?: boolean; limite?: number }): Promise<JournalEntree[]>
  disponibilites(): Promise<Station[]>
}

// ------------------------------------------------------------------ Mémoire
// Utilisée tant que DATABASE_URL n'est pas défini (preview, développement). Les données
// vivent le temps du processus serveur et suivent les mêmes règles que PostgreSQL.

type Memoire = {
  comptes: CompteInterne[]
  stations: Station[]
  commandes: Commande[]
  journal: EntreeInterne[]
  seq: { total: number; agent: number; station: number }
}

export const formatId = (prefixe: string, n: number) => `${prefixe}-${String(n).padStart(4, '0')}`
export const PREFIXE: Record<Exclude<Role, 'super_admin'>, string> = { total_admin: 'TA', agent: 'AGT' }

export const STATIONS_INITIALES = OSM_STATIONS_TOTAL.map((s, i) => ({
  id: formatId('ST', i + 1),
  nom: s.name,
  quartier: s.quartier,
  adresse: s.adresse,
  osmId: s.id,
}))

const g = globalThis as unknown as { __silaPortail?: Memoire }

function memoire(): Memoire {
  if (g.__silaPortail) return g.__silaPortail
  g.__silaPortail = {
    comptes: [],
    stations: STATIONS_INITIALES.map((s) => ({
      ...s,
      active: true,
      essence: true,
      gasoil: true,
      majLe: null,
      majPar: null,
    })),
    commandes: [],
    journal: [],
    seq: { total: 0, agent: 0, station: STATIONS_INITIALES.length },
  }
  return g.__silaPortail
}

const copie = <T>(x: T): T => structuredClone(x)

function compteOuErreur(m: Memoire, id: string) {
  const c = m.comptes.find((x) => x.id === id)
  if (!c) throw new ErreurPortail('Compte introuvable.', 404)
  return c
}

function stationOuErreur(m: Memoire, id: string) {
  const s = m.stations.find((x) => x.id === id)
  if (!s) throw new ErreurPortail('Station introuvable.', 404)
  return s
}

export const memoireStore: PortailStore = {
  mode: 'memoire',

  async compteParIdentifiant(_ctx, identifiant) {
    const c = memoire().comptes.find((x) => x.identifiant === identifiant.trim().toUpperCase())
    return c ? copie(c) : null
  },

  async compte(_ctx, id) {
    const c = memoire().comptes.find((x) => x.id === id)
    return c ? copie(c) : null
  },

  async comptes(_ctx, role) {
    return copie(memoire().comptes.filter((c) => c.role === role)).sort((a, z) => a.identifiant.localeCompare(z.identifiant))
  },

  async creerCompte(_ctx, n) {
    const m = memoire()
    const cle = n.role === 'agent' ? 'agent' : 'total'
    m.seq[cle] += 1
    const c: CompteInterne = {
      id: randomUUID(),
      identifiant: formatId(PREFIXE[n.role], m.seq[cle]),
      role: n.role,
      prenom: n.prenom,
      nom: n.nom,
      telephone: n.telephone,
      email: n.email,
      statut: 'invite',
      stationId: n.stationId,
      creeLe: new Date().toISOString(),
      derniereConnexion: null,
      codeExpire: n.codeExpire,
      version: 1,
      motDePasseHash: null,
      codeHash: n.codeHash,
    }
    m.comptes.push(c)
    return copie(c)
  },

  async majCompte(_ctx, id, maj) {
    const c = compteOuErreur(memoire(), id)
    if (maj.statut !== undefined) c.statut = maj.statut
    if (maj.stationId !== undefined) c.stationId = maj.stationId
    if (maj.codeHash !== undefined) c.codeHash = maj.codeHash
    if (maj.codeExpire !== undefined) c.codeExpire = maj.codeExpire
    if (maj.motDePasseHash !== undefined) c.motDePasseHash = maj.motDePasseHash
    if (maj.invaliderSessions) c.version += 1
    return copie(c)
  },

  async noterConnexion(_ctx, id) {
    compteOuErreur(memoire(), id).derniereConnexion = new Date().toISOString()
  },

  async stations() {
    return copie(memoire().stations)
  },

  async station(_ctx, id) {
    const s = memoire().stations.find((x) => x.id === id)
    return s ? copie(s) : null
  },

  async creerStation(_ctx, s) {
    const m = memoire()
    m.seq.station += 1
    const st: Station = {
      id: formatId('ST', m.seq.station),
      ...s,
      osmId: null,
      active: true,
      essence: false,
      gasoil: false,
      majLe: null,
      majPar: null,
    }
    m.stations.push(st)
    return copie(st)
  },

  async majStation(_ctx, id, maj) {
    const s = stationOuErreur(memoire(), id)
    Object.assign(s, maj)
    return copie(s)
  },

  async majCarburant(_ctx, id, carburant, disponible, par) {
    const s = stationOuErreur(memoire(), id)
    s[carburant] = disponible
    s.majLe = new Date().toISOString()
    s.majPar = par
    return copie(s)
  },

  async commandes(_ctx, stationId) {
    return copie(memoire().commandes.filter((c) => !stationId || c.stationId === stationId)).sort((a, z) =>
      z.creeLe.localeCompare(a.creeLe),
    )
  },

  async majCommande(_ctx, id, stationId, statut) {
    const c = memoire().commandes.find((x) => x.id === id && x.stationId === stationId)
    if (!c) throw new ErreurPortail('Commande introuvable.', 404)
    c.statut = statut
    c.majLe = new Date().toISOString()
    return copie(c)
  },

  async journaliser(_ctx, e) {
    const m = memoire()
    m.journal.unshift({ ...e, id: randomUUID(), creeLe: new Date().toISOString() })
    if (m.journal.length > 2000) m.journal.length = 2000
  },

  async journal(_ctx, f) {
    return copie(
      memoire()
        .journal.filter((e) => (!f.acteurId || e.acteurId === f.acteurId) && (!f.espaceTotal || e.role === 'total_admin' || e.role === 'agent'))
        .slice(0, f.limite ?? 200)
        .map(({ acteurId: _a, ...e }) => e),
    )
  },

  async disponibilites() {
    return copie(memoire().stations.filter((s) => s.active && s.majLe))
  },
}

// ------------------------------------------------------------------ Sélection
let store: PortailStore | null = null

export async function portailStore(): Promise<PortailStore> {
  if (store) return store
  if (process.env.DATABASE_URL) {
    const { postgresPortail } = await import('./store-pg')
    store = postgresPortail
  } else {
    if (process.env.NODE_ENV === 'production' && process.env.FLOTTE_AUTORISER_MEMOIRE !== '1')
      throw new Error('DATABASE_URL manquant : le portail a besoin de PostgreSQL en production.')
    store = memoireStore
  }
  return store
}
