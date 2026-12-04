// Types et constantes partagés des modules admin (importables côté client).
// Les lectures PostgreSQL vivent dans lib/server/admin-extra.ts.

import type { OffreId, Utilisateur } from './admin-data'

export type StatutCompte = 'actif' | 'suspendu' | 'banni'

export type UserAdmin = Utilisateur & {
  pays: string
  ville: string
  statut: StatutCompte
  motif?: string
  trajets: number
  km: number
}

export type Plage = 'jour' | 'semaine' | 'mois' | 'annee'

export type PointCroissance = {
  label: string
  utilisateurs: number
  nouveaux: number
  revenus: number
  trajets: number
  actifs: number
}

export type KpiData = { id: string; label: string; value: number; format: 'nombre' | 'gnf' | 'km'; delta: number; spark: number[]; icon: string }

export type ServiceStatus = { id: string; nom: string; statut: 'ok' | 'degrade' | 'panne'; latenceMs: number; uptime: number }

export type Formule = {
  id: OffreId
  nom: string
  prixGnf: number
  actif: boolean
  abonnes: number
  actifs: number
  expires: number
  renouvellements: number
  resiliations: number
  revenus: number
  fonctions: Record<string, boolean>
}

export const FONCTIONS = [
  'Trafic en direct',
  'Axes et itinéraires',
  'Statistiques et analyses',
  'Analyse carburant en GNF',
  'Rapport WhatsApp, SMS, e-mail',
  'Multi-véhicules',
  'Tableau de bord entreprise',
  'Export des données',
]

export type StatutTransaction = 'reussie' | 'echouee' | 'en-attente' | 'annulee' | 'expiree' | 'erreur'

export type ModePaiement =
  | 'Orange Money'
  | 'MTN MoMo'
  | 'PayCard'
  | 'Carte bancaire'
  | 'Kulu'
  | 'Soutra Money'
  | 'Akiba'
  | 'Non précisé'

export type Transaction = {
  id: string
  referenceCcp?: string
  utilisateur: string
  offre: OffreId
  montant: number
  mode: ModePaiement
  statut: StatutTransaction
  date: string
}

export type AxeAdmin = {
  code: string
  nom: string
  groupe: string
  etat: 'fluide' | 'modere' | 'dense'
  distance: number
  contributeurs: number
  kmCollectes: number
  derniereCollecte: string
  calibration: number
  instrumente: boolean
}

export type Anomalie = { id: string; axe: string; type: string; gravite: 'faible' | 'moyenne' | 'elevee'; detail: string; date: string; traitee: boolean }

export type StatutVille = 'actif' | 'pilote' | 'preparation'
export type Ville = { id: string; nom: string; pays: string; statut: StatutVille; utilisateurs: number; trajets: number; axes: number; revenus: number }
export type Zone = { id: string; nom: string; ville: string; actif: boolean; axes: number }

export type Entreprise = {
  id: string
  nom: string
  contact: string
  telephone: string
  ville: string
  vehicules: number
  abonnement: 'actif' | 'expire'
  statut: 'active' | 'suspendue'
  inscritLe: string
  demandes: number
  traitees: number
  statutVerification: string
  motif: string | null
  rccm: string | null
  nif: string | null
  responsable: string | null
  whatsapp: string | null
}

export type DemandeTransport = { id: string; entreprise: string; trajet: string; date: string; statut: 'traitee' | 'en-cours' | 'non-traitee' }

export type NotificationEnvoyee = {
  id: string
  titre: string
  message: string
  cible: string
  envoyes: number
  ouverts: number
  statut: 'envoyee' | 'programmee'
  date: string
}

export type TicketType = 'Assistance' | 'Réclamation' | 'Signalement' | 'Paiement'
export type StatutTicket = 'ouvert' | 'en-cours' | 'resolu'
export type Message = { de: 'client' | 'agent'; texte: string; date: string }
export type Ticket = {
  id: string
  sujet: string
  type: TicketType
  utilisateur: string
  priorite: 'basse' | 'normale' | 'haute'
  statut: StatutTicket
  agent: string | null
  date: string
  messages: Message[]
}

export const AGENTS: string[] = []

export type Promo = {
  id: string
  code: string
  type: 'pourcentage' | 'montant'
  valeur: number
  debut: string
  fin: string
  limite: number
  utilisations: number
  offres: OffreId[]
  actif: boolean
}

export const ROLES = ['Super Admin', 'Admin financier', 'Admin utilisateurs', 'Admin technique', 'Admin support', 'Admin commercial'] as const
export type Role = (typeof ROLES)[number]

export const MODULES_PERMISSIONS = ['Tableau de bord', 'Utilisateurs', 'Abonnements', 'Finances', 'Trafic et données', 'Géographie', 'Flottes', 'Notifications', 'Support', 'Promotions', 'Monitoring', 'Sécurité']

export type AdminAccount = { id: string; nom: string; email: string; role: Role; deuxFacteurs: boolean; derniereConnexion: string; actif: boolean }
export type SessionAdmin = { id: string; appareil: string; lieu: string; ip: string; date: string; courante: boolean }
export type JournalLigne = { id: string; admin: string; action: string; cible: string; date: string }
export type ConnexionAdmin = { id: string; admin: string; appareil: string; ip: string; date: string; ok: boolean }
