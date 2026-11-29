// Types et barème partagés de l'espace admin (utilisables côté client).
// Les lectures PostgreSQL vivent dans lib/server/admin-data.ts.

export type OffreId = 'standard' | 'ultime' | 'pro' | 'data'

export const OFFRE_LABEL: Record<OffreId, string> = {
  standard: 'Standard',
  ultime: 'Ultime',
  pro: 'Flotte Pro',
  data: 'Sila Data',
}

export const OFFRE_PRIX_GNF: Record<OffreId, number> = {
  standard: 0,
  ultime: 50_000,
  pro: 1_000_000,
  data: 0,
}

export type Utilisateur = {
  id: string
  nom: string
  telephone: string
  commune: string
  offre: OffreId
  inscritLe: string
  derniereConnexion: string
  actif: boolean
}

export type Connexion = {
  id: string
  utilisateur: string
  telephone: string
  appareil: string
  date: string
  statut: 'reussie' | 'code-invalide'
}

export type Evenement = {
  id: string
  utilisateur: string
  action: string
  detail: string
  date: string
}

export type AdminStats = {
  inscrits: number
  actifsAujourdhui: number
  connexions24h: number
  abonnesPayants: number
  revenuMensuelGnf: number
  parOffre: { offre: OffreId; total: number }[]
  inscriptions7j: { jour: string; total: number }[]
}

export type StatutAbonnement = 'actif' | 'en-attente' | 'refuse'

export type Abonnement = {
  id: string
  utilisateur: string
  telephone: string
  offre: OffreId
  montantGnf: number
  statut: StatutAbonnement
  date: string
}
