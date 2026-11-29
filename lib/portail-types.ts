export type Role = 'super_admin' | 'total_admin' | 'agent'
export type StatutCompte = 'invite' | 'actif' | 'suspendu'
export type Espace = 'sila' | 'total' | 'agent'

export const ROLE_PAR_ESPACE: Record<Espace, Role> = {
  sila: 'super_admin',
  total: 'total_admin',
  agent: 'agent',
}

export const ACCUEIL_PAR_ROLE: Record<Role, string> = {
  super_admin: '/admin',
  total_admin: '/total',
  agent: '/agent',
}

export type Compte = {
  id: string
  identifiant: string
  role: Role
  prenom: string
  nom: string
  telephone: string
  email: string
  statut: StatutCompte
  stationId: string | null
  creeLe: string
  derniereConnexion: string | null
  codeExpire: string | null
}

export type Station = {
  id: string
  nom: string
  quartier: string
  adresse: string
  osmId: string | null
  active: boolean
  essence: boolean
  gasoil: boolean
  majLe: string | null
  majPar: string | null
}

export type StatutCommande = 'nouvelle' | 'en_preparation' | 'prete' | 'remise' | 'annulee'

export const LIBELLE_COMMANDE: Record<StatutCommande, string> = {
  nouvelle: 'Nouvelle',
  en_preparation: 'En préparation',
  prete: 'Prête',
  remise: 'Remise au client',
  annulee: 'Annulée',
}

export const SUITE_COMMANDE: Record<StatutCommande, StatutCommande[]> = {
  nouvelle: ['en_preparation', 'annulee'],
  en_preparation: ['prete', 'annulee'],
  prete: ['remise', 'annulee'],
  remise: [],
  annulee: [],
}

export type Commande = {
  id: string
  stationId: string
  reference: string
  client: string
  articles: string
  montantGnf: number
  statut: StatutCommande
  creeLe: string
  majLe: string
}

export type JournalEntree = {
  id: string
  acteur: string
  role: Role | 'systeme'
  action: string
  cible: string
  stationId: string | null
  creeLe: string
}

export type CodeRemis = { identifiant: string; code: string; expireLe: string }

export type Disponibilite = { essence: boolean; gasoil: boolean; majLe: string }
